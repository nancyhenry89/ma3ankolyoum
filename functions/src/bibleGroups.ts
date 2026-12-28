import { randomInt, randomUUID } from "node:crypto";
import { getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";

const app = getApps()[0] ?? initializeApp();
const db = getFirestore(app);
const groupDocs = db.collection("bibleGroups");
const secrets = db.collection("bibleGroupSecrets");
const answers = db.collection("bibleRoundAnswers");
const MINUTE = 60000;
const DAY = 24 * 60 * MINUTE;
const MAX_MEMBERS = 64;
const BIBLE_QUIZ_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRfqSbb9J3DUYpOVRPXj8QjyLN603lzrsmp3tQsnUH4-vAnqKH6ijNDayAcjV9YIrrbvBTf4VPh6ip5/pub?gid=0&single=true&output=csv";
const DAILY_SHEET = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRzBoz5JKy5BfRIXlo_rOSIYsce_9oXsLG9R07CvC3-MztLmg3vv7EYoNLFdt9YmL21tv8XYevOxedh/pub";
const OLD_EN_SHEET = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRWXF9eFCtpOgzUaGeiNL4_j7_5naGVewHbW4iwU-l4FqQmv0b_25Snb__igfxess03wAjdJ6A9vThP/pub?gid=0&single=true&output=csv";

type Member = { name: string; points: number; rounds: number };
type Group = { owner: string; title: string; memberUids: string[]; members: Record<string, Member> };
type Result = { score: number; total: number; submittedAt: number };
type Mode = "live" | "turn";
type Edition = "ar" | "en";
type Round = {
  book: string; chapter: number; mode: Mode; language: Edition; startsAt: number; closesAt: number;
  ready: string[]; results: Record<string, Result>; questionCount: number; seriesId: string | null;
};
type Series = {
  book: string; language: Edition; mode: Mode; lastChapter: number;
  scores: Record<string, Member>;
};
type Question = { prompt: string; options: string[] };

function person(request: CallableRequest) {
  const auth = request.auth;
  if (!auth || auth.token.firebase?.sign_in_provider === "anonymous" || auth.token.email_verified !== true) {
    throw new HttpsError("unauthenticated", "Sign in with a verified account.");
  }
  return { uid: auth.uid, name: String(auth.token.name || "Participant").trim().slice(0, 80) };
}

function id(value: unknown) {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(value)) {
    throw new HttpsError("invalid-argument", "Invalid ID.");
  }
  return value;
}

function requireMember(group: Group | undefined, uid: string) {
  if (!group?.memberUids.includes(uid)) throw new HttpsError("permission-denied", "Join the group first.");
  return group;
}

function requireHost(group: Group | undefined, uid: string) {
  const memberGroup = requireMember(group, uid);
  if (memberGroup.owner !== uid) throw new HttpsError("permission-denied", "Only the host can do that.");
  return memberGroup;
}

function roundConfig(data: Record<string, unknown>) {
  const book = typeof data.book === "string" ? data.book.trim().toLowerCase() : "";
  if (!/^[a-z0-9]{2,35}$/.test(book) || (data.mode !== "live" && data.mode !== "turn")
    || (data.language !== "ar" && data.language !== "en")) {
    throw new HttpsError("invalid-argument", "Choose a book, mode, and language.");
  }
  return { book, mode: data.mode as Mode, language: data.language as Edition };
}

function chapterNumber(value: unknown) {
  const chapter = Number(value);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 150) {
    throw new HttpsError("invalid-argument", "Invalid chapter.");
  }
  return chapter;
}

const dayFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit",
});
function cairoDate(now: number) { return dayFormatter.format(now); }
function nextCairoDay(now: number) {
  const today = cairoDate(now);
  let low = now;
  let high = now + DAY + 2 * 60 * MINUTE;
  while (high - low > 1000) {
    const mid = Math.floor((low + high) / 2);
    if (cairoDate(mid) === today) low = mid;
    else high = mid;
  }
  return high;
}

function parseCsv(input: string) {
  const source = input.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"') {
      if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === "," || char === "\n")) {
      row.push(cell.trim());
      cell = "";
      if (char === "\n") { rows.push(row); row = []; }
    } else {
      cell += char;
    }
  }
  if (cell || row.length) rows.push([...row, cell.trim()]);
  const headers = (rows.shift() ?? []).map(header => header.toLowerCase());
  return rows.map(fields => Object.fromEntries(headers.map((column, index) => [column, fields[index] ?? ""])));
}

const sheetCache = new Map<string, { expires: number; request: Promise<Record<string, string>[]> }>();
function csv(url: string) {
  const cached = sheetCache.get(url);
  if (cached && cached.expires > Date.now()) return cached.request;
  const request = fetch(url, { signal: AbortSignal.timeout(12000) }).then(async response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseCsv(await response.text());
  }).catch(error => {
    sheetCache.delete(url);
    console.error("Bible sheet unavailable", error);
    throw new HttpsError("unavailable", "The Bible sheet is temporarily unavailable.");
  });
  sheetCache.set(url, { expires: Date.now() + 60 * 1000, request });
  return request;
}

async function todaysChapter(book: string, language: Edition, date: string) {
  const year = date.slice(0, 4);
  const override = language === "ar" ? process.env.BIBLE_DAILY_AR_CSV : process.env.BIBLE_DAILY_EN_CSV;
  const url = override || (year === "2027"
    ? `${DAILY_SHEET}?gid=${language === "ar" ? "2097448620" : "891156468"}&single=true&output=csv`
    : year === "2026" ? (language === "ar" ? `${DAILY_SHEET}?gid=0&single=true&output=csv` : OLD_EN_SHEET) : "");
  if (!url) throw new HttpsError("failed-precondition", "No daily sheet is configured for this year.");
  const row = (await csv(url)).find(item => item.date_iso?.slice(0, 10) === date);
  if ((row?.bible_book || row?.book_key || "").toLowerCase() !== book) {
    throw new HttpsError("failed-precondition", "This book has no chapter in today's reading.");
  }
  return chapterNumber(row?.bible_chapter || row?.chapter);
}

async function questionSet(book: string, chapter: number, language: Edition) {
  const separateEnglish = language === "en" && process.env.BIBLE_QUIZ_EN_CSV;
  const rows = await csv(separateEnglish || process.env.BIBLE_QUIZ_CSV || BIBLE_QUIZ_CSV);
  const candidates = rows.filter(row => (row.language || row.lang || (separateEnglish ? "en" : "ar")).toLowerCase() === language
    && (row.book || "").toLowerCase() === book && Number(row.chapter) === chapter
    && (row.question_type || row.quetion_type || "mcq").toLowerCase() === "mcq")
    .sort((first, second) => Number(first.question_number) - Number(second.question_number));
  const questions: Question[] = [];
  const correct: number[] = [];
  for (const row of candidates) {
    const answer = row["correct answer"] || row.correct_answer || "";
    const options = [...new Set([answer, row.distractor_b, row.distractor_c, row.distractor_d].filter(Boolean))];
    if (!row.question || !answer || options.length < 2 || options.some(value => value.length > 1500)) continue;
    for (let i = options.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [options[i], options[j]] = [options[j], options[i]];
    }
    questions.push({ prompt: row.question.slice(0, 3000), options });
    correct.push(options.indexOf(answer));
    if (questions.length === 6) break;
  }
  if (!questions.length) throw new HttpsError("failed-precondition", "There are no multiple-choice questions for this chapter in the selected language.");
  return { questions, correct };
}

export const bibleCompetition = onCall({ region: "europe-west1" }, async request => {
  const user = person(request);
  const data = request.data as Record<string, unknown> | null;
  if (!data || typeof data !== "object") throw new HttpsError("invalid-argument", "Missing action.");
  const action = data.action;

  if (action === "create-group") {
    const title = String(data.title ?? "").trim().slice(0, 80);
    if (!title) throw new HttpsError("invalid-argument", "Enter a group name.");
    const group = groupDocs.doc();
    const key = randomUUID();
    const batch = db.batch();
    batch.create(group, { title, owner: user.uid, memberUids: [user.uid], members: {
      [user.uid]: { name: user.name, points: 0, rounds: 0 },
    }, createdAt: Date.now() });
    batch.create(secrets.doc(group.id), { key });
    await batch.commit();
    return { groupId: group.id, key };
  }

  const group = groupDocs.doc(id(data.groupId));
  const groupSecret = secrets.doc(group.id);
  if (action === "join-group") {
    const key = id(data.key);
    await db.runTransaction(async tx => {
      const [groupDoc, secret] = await Promise.all([tx.get(group), tx.get(groupSecret)]);
      const value = groupDoc.data() as Group | undefined;
      if (!value || secret.data()?.key !== key) throw new HttpsError("permission-denied", "This invitation is unavailable.");
      if (value.memberUids.includes(user.uid)) return;
      if (value.memberUids.length >= MAX_MEMBERS) throw new HttpsError("resource-exhausted", "This group is full.");
      tx.update(group, { memberUids: [...value.memberUids, user.uid],
        members: { ...value.members, [user.uid]: { name: user.name, points: 0, rounds: 0 } } });
    });
    return { groupId: group.id };
  }
  if (action === "invite" || action === "rotate-invite") {
    return db.runTransaction(async tx => {
      const doc = await tx.get(group);
      requireHost(doc.data() as Group | undefined, user.uid);
      const key = action === "rotate-invite" ? randomUUID() : (await tx.get(groupSecret)).data()?.key;
      if (action === "rotate-invite") tx.set(groupSecret, { key });
      return { groupId: group.id, key };
    });
  }

  const groupData = (await group.get()).data() as Group | undefined;
  requireMember(groupData, user.uid);
  const series = group.collection("series");
  const rounds = group.collection("rounds");
  if (action === "create-series") {
    requireHost(groupData, user.uid);
    const config = roundConfig(data);
    const item = await series.add({ ...config, lastChapter: chapterNumber(data.lastChapter), scores: {}, createdAt: Date.now() });
    return { seriesId: item.id };
  }

  if (action === "create-round" || action === "open-daily-round") {
    const daily = action === "open-daily-round";
    if (!daily) requireHost(groupData, user.uid);
    const seriesId = daily ? id(data.seriesId) : null;
    const seriesData = seriesId ? (await series.doc(seriesId).get()).data() as Series | undefined : null;
    if (daily && !seriesData) throw new HttpsError("not-found", "Book competition not found.");
    const config = seriesData ? { book: seriesData.book, mode: seriesData.mode, language: seriesData.language } : roundConfig(data);
    const now = Date.now();
    const chapter = daily ? await todaysChapter(config.book, config.language, cairoDate(now)) : chapterNumber(data.chapter);
    if (seriesData && chapter > seriesData.lastChapter) throw new HttpsError("failed-precondition", "This chapter is outside the book.");
    const target = seriesId ? rounds.doc(`${seriesId}-${chapter}`) : rounds.doc();
    if ((await target.get()).exists) return { roundId: target.id };
    const { questions, correct } = await questionSet(config.book, chapter, config.language);
    const deadline = daily ? nextCairoDay(now) : now + 7 * DAY;
    await db.runTransaction(async tx => {
      if ((await tx.get(target)).exists) return;
      tx.create(target, {
        ...config, chapter, questionCount: questions.length, ready: [], results: {}, seriesId, createdAt: now,
        startsAt: config.mode === "turn" ? now : 0, closesAt: deadline, registrationClosesAt: deadline,
      });
      tx.create(answers.doc(`${group.id}_${target.id}`), { correct, questions });
    });
    return { roundId: target.id };
  }

  const roundRef = rounds.doc(id(data.roundId));
  return db.runTransaction(async tx => {
    const [currentGroup, currentRound] = await Promise.all([tx.get(group), tx.get(roundRef)]);
    const members = requireMember(currentGroup.data() as Group | undefined, user.uid);
    const round = currentRound.data() as (Round & { registrationClosesAt: number }) | undefined;
    if (!round) throw new HttpsError("not-found", "Round not found.");
    const now = Date.now();

    if (action === "ready" && round.mode === "live" && !round.startsAt && now < round.registrationClosesAt) {
      tx.update(roundRef, { ready: FieldValue.arrayUnion(user.uid) });
      return { ready: true };
    }
    if (action === "start-live" && round.mode === "live" && !round.startsAt && now + 95000 < round.registrationClosesAt) {
      requireHost(members, user.uid);
      if (round.ready.length < 2) throw new HttpsError("failed-precondition", "At least two players need to be ready.");
      const startsAt = now + 5000;
      tx.update(roundRef, { startsAt, closesAt: startsAt + 90000 });
      return { startsAt };
    }
    if (action !== "submit" && action !== "questions") throw new HttpsError("failed-precondition", "This action is unavailable for the round.");
    if (round.results[user.uid] && action === "submit") return round.results[user.uid];
    if (!round.startsAt || now < round.startsAt || now > round.closesAt
      || (round.mode === "live" && !round.ready.includes(user.uid))) {
      throw new HttpsError("failed-precondition", "This round is closed or you did not join it.");
    }

    const [answerDoc, seriesSnapshot] = await Promise.all([
      tx.get(answers.doc(`${group.id}_${roundRef.id}`)),
      action === "submit" && round.seriesId ? tx.get(series.doc(round.seriesId)) : Promise.resolve(null),
    ]);
    const correct = answerDoc.data()?.correct as number[] | undefined;
    const questions = answerDoc.data()?.questions as Question[] | undefined;
    if (!correct || !questions || correct.length !== round.questionCount) {
      throw new HttpsError("unavailable", "Answer key unavailable.");
    }
    if (action === "questions") return { questions };
    const choices = data.choices;
    if (!Array.isArray(choices) || choices.length !== questions.length
      || choices.some((choice, index) => choice !== null && (!Number.isInteger(choice)
        || choice < 0 || choice >= questions[index].options.length))) {
      throw new HttpsError("invalid-argument", "Invalid answers.");
    }
    const score = choices.reduce((count, choice, i) => count + (choice === correct[i] ? 1 : 0), 0);
    const result = { score, total: correct.length, submittedAt: now };
    const player = members.members[user.uid];
    tx.update(roundRef, { results: { ...round.results, [user.uid]: result } });
    tx.create(group.collection("activity").doc(`${roundRef.id}_${user.uid}`), {
      uid: user.uid, name: player.name, roundId: roundRef.id,
      book: round.book, chapter: round.chapter, createdAt: now,
    });
    tx.update(group, { members: { ...members.members, [user.uid]: { ...player, points: player.points + score, rounds: player.rounds + 1 } } });
    if (seriesSnapshot?.exists) {
      const scores = (seriesSnapshot.data() as Series).scores;
      const previous = scores[user.uid] ?? { name: player.name, points: 0, rounds: 0 };
      tx.update(seriesSnapshot.ref, { scores: { ...scores, [user.uid]: {
        ...previous, points: previous.points + score, rounds: previous.rounds + 1,
      } } });
    }
    return result;
  });
});

export const notifyBibleRoundFinished = onDocumentCreated(
  { document: "bibleGroups/{groupId}/activity/{activityId}", region: "europe-west1" },
  async event => {
    const activity = event.data?.data();
    if (!activity) return;
    const groupId = event.params.groupId;
    const group = groupDocs.doc(groupId);
    const [groupDoc, roundDoc] = await Promise.all([
      group.get(), group.collection("rounds").doc(activity.roundId).get(),
    ]);
    const groupData = groupDoc.data() as Group | undefined;
    const round = roundDoc.data() as Round | undefined;
    if (!groupData || !round || Date.now() >= round.closesAt) return;
    const waiting = groupData.memberUids.filter(uid => uid !== activity.uid && !round.results[uid]
      && (round.mode === "turn" || round.ready.includes(uid)));
    const route = `/tabs/bible-groups?group=${groupId}&round=${activity.roundId}`;
    if (!waiting.length) return;
    const alerts = db.batch();
    for (const uid of waiting) {
      alerts.set(db.collection("accounts").doc(uid).collection("competitionAlerts").doc(`${groupId}_${event.params.activityId}`), {
        name: activity.name, route, createdAt: activity.createdAt,
      });
    }
    await alerts.commit();
    if (process.env.FUNCTIONS_EMULATOR === "true") return;

    const devices = await Promise.all(waiting.map(uid => db.collection("accounts").doc(uid).collection("devices").limit(8).get()));
    const tokens = new Map<string, { language: string; ref: FirebaseFirestore.DocumentReference }>();
    for (const snapshot of devices) {
      for (const device of snapshot.docs) tokens.set(device.data().token, { language: device.data().language, ref: device.ref });
    }
    const items = [...tokens.entries()];
    for (let i = 0; i < items.length; i += 100) {
      const chunk = items.slice(i, i + 100);
      const response = await getMessaging(app).sendEach(chunk.map(([token, device]) => ({
        token,
        notification: {
          title: device.language === "en" ? "Bible competition" : "مسابقة الكتاب",
          body: device.language === "en" ? `${activity.name} finished the questions. Your round is ready.`
            : `${activity.name} خلص الأسئلة. جولتك جاهزة!`,
        },
        data: { type: "bible-competition", route },
      })));
      await Promise.all(response.responses.map((result, index) =>
        result.error?.code === "messaging/registration-token-not-registered"
          ? chunk[index][1].ref.delete()
          : Promise.resolve(),
      ));
    }
  },
);
