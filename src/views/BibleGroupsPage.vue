<template>
  <ion-page :dir="ar ? 'rtl' : 'ltr'" :lang="ar ? 'ar' : 'en'">
    <ion-header><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button default-href="/tabs/home" /></ion-buttons>
      <ion-title>{{ t('مسابقات الكتاب', 'Bible competitions') }}</ion-title>
    </ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <main class="social-page competition-page">
        <p v-if="!accountsEnabled">{{ t('المسابقات غير متاحة على هذه النسخة.', 'Competitions are unavailable on this build.') }}</p>
        <section v-else-if="!verifiedAccount(accountUser)" class="social-card">
          <p>{{ t('يلزم تسجيل الدخول للانضمام إلى مسابقات الأصدقاء.', 'Sign in to compete with friends.') }}</p>
          <ion-button @click="openAccount">{{ t('حسابي', 'My account') }}</ion-button>
        </section>
        <template v-else>
          <section v-if="incomingInvite && !group" class="social-card">
            <h1>{{ t('دعوة لمجموعة', 'Group invitation') }}</h1>
            <ion-button :disabled="busy" @click="joinGroup">{{ t('انضمام', 'Join group') }}</ion-button>
          </section>
          <section v-if="!group" class="social-card">
            <div class="social-banner competition-banner">
              <div class="social-banner-icon"><IonIcon :icon="trophyOutline" aria-hidden="true" /></div>
              <h1>{{ t('مجموعاتي', 'My groups') }}</h1>
            </div>
            <div v-if="groups.length" class="group-links">
              <button v-for="item in groups" :key="item.id" class="group-link" type="button" @click="selectGroup(item.id)">
                <IonIcon :icon="peopleOutline" aria-hidden="true" />
                <span>{{ item.title }}</span>
                <IonIcon :icon="ar ? chevronBackOutline : chevronForwardOutline" aria-hidden="true" />
              </button>
            </div>
            <form class="group-create" @submit.prevent="createGroup">
              <label>{{ t('اسم المجموعة', 'Group name') }}<input v-model="title" maxlength="80" required /></label>
              <ion-button type="submit" class="comp-primary" :disabled="busy || !title.trim()">
                <IonIcon slot="start" :icon="addOutline" aria-hidden="true" />
                {{ t('إنشاء مجموعة', 'Create group') }}
              </ion-button>
            </form>
          </section>
          <template v-else>
            <section class="social-banner competition-banner group-banner">
              <div class="social-head">
                <div class="group-heading">
                  <div class="social-banner-icon"><IonIcon :icon="trophyOutline" aria-hidden="true" /></div>
                  <div>
                    <h1>{{ group.title }}</h1>
                    <p>{{ t('عدد المشاركين', 'Players') }} · {{ Object.keys(group.members).length }}</p>
                  </div>
                </div>
                <ion-button class="banner-back" size="small" fill="clear" @click="selectGroup('')">{{ t('مجموعاتي', 'My groups') }}</ion-button>
              </div>
              <div v-if="host" class="group-invite-actions">
                <ion-button class="banner-invite" size="small" :disabled="busy" @click="shareInvite(false)">
                  <IonIcon slot="start" :icon="personAddOutline" aria-hidden="true" />
                  {{ t('دعوة الأصدقاء', 'Invite friends') }}
                </ion-button>
                <ion-button class="banner-back" size="small" :disabled="busy" fill="clear" @click="shareInvite(true)">
                  {{ t('استبدال رابط الدعوة', 'Replace invite link') }}
                </ion-button>
              </div>
            </section>

            <section class="social-card leaderboard-card">
              <div class="comp-heading"><IonIcon :icon="podiumOutline" aria-hidden="true" />
                <h2>{{ t('لوحة ترتيب المجموعة', 'Group leaderboard') }}</h2>
              </div>
              <CompetitionStandings :entries="memberEntries(group.members)" :arabic="ar" :viewer="uid" />
            </section>

            <section v-if="activity.length" class="social-card activity-card">
              <h2>{{ t('نشاط المجموعة', 'Group activity') }}</h2>
              <div v-for="item in activity" :key="item.id" class="social-head">
                <span>{{ item.name }} · {{ t('أنهى الأسئلة', 'finished the questions') }}</span>
                <ion-button size="small" fill="clear" @click="chooseRound(item.roundId)">
                  {{ bookName(item.book) }} {{ item.chapter }}
                </ion-button>
              </div>
            </section>

            <details v-if="host" class="social-card create-competition">
              <summary><IonIcon :icon="addCircleOutline" aria-hidden="true" />{{ t('إنشاء مسابقة', 'Create competition') }}</summary>
              <form @submit.prevent="createCompetition">
                <label>{{ t('النطاق', 'Scope') }}
                  <select v-model="scope"><option value="chapter">{{ t('إصحاح واحد', 'One chapter') }}</option>
                    <option value="book">{{ t('سفر كامل · إصحاح كل يوم', 'Whole book · one chapter a day') }}</option></select>
                </label>
                <label>{{ t('السفر', 'Book') }}
                  <select v-model="bookSlug"><option v-for="book in BOOKS" :key="book.slug" :value="book.slug">
                    {{ ar ? book.nameAr : englishBookName(book.key) }}
                  </option></select>
                </label>
                <label v-if="scope === 'chapter'">{{ t('رقم الإصحاح', 'Chapter number') }}
                  <input v-model.number="chapter" type="number" min="1" :max="maxChapters" required />
                </label>
                <label>{{ t('لغة الأسئلة', 'Question language') }}
                  <select v-model="language"><option value="ar">العربية</option><option value="en">English</option></select>
                </label>
                <label>{{ t('طريقة اللعب', 'Play mode') }}
                  <select v-model="mode"><option value="turn">{{ t('كل شخص في وقته', 'Turn-based') }}</option>
                    <option value="live">{{ t('مباشر · في نفس الوقت', 'Live · play together') }}</option></select>
                </label>
                <ion-button class="comp-primary" type="submit" :disabled="busy">{{ t('إنشاء المسابقة', 'Create competition') }}</ion-button>
              </form>
            </details>

            <section v-if="series.length" class="social-card series-card">
              <div class="comp-heading"><IonIcon :icon="bookOutline" aria-hidden="true" />
                <h2>{{ t('مسابقات الأسفار', 'Book competitions') }}</h2>
              </div>
              <div v-for="item in series" :key="item.id" class="book-series">
                <div class="social-head">
                  <div class="comp-tagged-title">
                    <strong>{{ bookName(item.book) }}</strong>
                    <span class="competition-mode" :class="item.mode">{{ modeLabel(item.mode) }}</span>
                  </div>
                  <ion-button size="small" fill="outline" :disabled="busy" @click="openDaily(item.id)">
                    {{ t('إصحاح اليوم', 'Today’s chapter') }}
                  </ion-button>
                </div>
                <CompetitionStandings v-if="Object.keys(item.scores).length"
                  :entries="memberEntries(item.scores)" :arabic="ar" :viewer="uid" />
              </div>
            </section>

            <section v-if="rounds.length" class="social-card rounds-card">
              <div class="comp-heading"><IonIcon :icon="bookmarksOutline" aria-hidden="true" />
                <h2>{{ t('جولات الإصحاحات', 'Chapter rounds') }}</h2>
              </div>
              <div class="round-links">
                <button v-for="item in rounds" :key="item.id" class="round-link" type="button"
                  :aria-pressed="selected === item.id" @click="chooseRound(item.id)">
                  <strong>{{ bookName(item.book) }} <bdi>{{ item.chapter }}</bdi></strong>
                  <span class="competition-mode" :class="item.mode">{{ modeLabel(item.mode) }}</span>
                </button>
              </div>
            </section>

            <section v-if="round" ref="roundSection" class="social-card round-card">
              <div class="comp-round-heading">
                <h2>{{ bookName(round.book) }} <bdi>{{ round.chapter }}</bdi></h2>
                <span class="competition-mode" :class="round.mode">{{ modeLabel(round.mode) }}</span>
              </div>
              <p v-if="round.mode === 'live' && !round.startsAt" class="round-status">{{ t('عدد المشاركين المستعدين', 'Players ready') }} · {{ round.ready.length }}</p>
              <ion-button v-if="round.mode === 'live' && !round.startsAt" fill="outline" :disabled="busy || round.ready.includes(uid)" @click="roundAction('ready')">
                {{ round.ready.includes(uid) ? t('تم تأكيد الاستعداد', 'Ready') : t('تأكيد الاستعداد', 'I’m ready') }}
              </ion-button>
              <ion-button v-if="host && round.mode === 'live' && !round.startsAt" class="comp-primary" :disabled="busy || round.ready.length < 2" @click="roundAction('start-live')">
                {{ t('ابدأ الجولة المباشرة', 'Start live round') }}
              </ion-button>
              <p v-if="round.startsAt && now < round.startsAt" class="round-status" role="status">{{ t('تبدأ خلال', 'Starts in') }} {{ Math.ceil((round.startsAt - now) / 1000) }} {{ t('ث', 's') }}</p>
              <div v-if="round.startsAt && now >= round.startsAt && now < round.closesAt && round.mode === 'live' && !myResult" class="round-timer">
                <div><IonIcon :icon="timeOutline" aria-hidden="true" />{{ t('الوقت المتبقي', 'Time left') }}<b>{{ Math.ceil((round.closesAt - now) / 1000) }} {{ t('ث', 's') }}</b></div>
                <progress :value="round.closesAt - now" :max="round.closesAt - round.startsAt"
                  :aria-label="t('الوقت المتبقي للجولة', 'Time remaining in the round')" />
              </div>
              <p v-if="now >= round.closesAt">{{ t('انتهت الجولة.', 'Round closed.') }}</p>
              <p v-if="myResult" class="round-result">{{ t('نتيجتك', 'Your score') }} <bdi>{{ myResult.score }} / {{ myResult.total }}</bdi></p>
              <form v-else-if="canAnswer && questions.length" @submit.prevent="submitRound">
                <fieldset v-for="(item, index) in questions" :key="index" class="competition-question">
                  <legend>{{ index + 1 }}. {{ item.prompt }}</legend>
                  <label v-for="(option, optionIndex) in item.options" :key="optionIndex" class="answer-option"
                    :class="{ 'answer-selected': choices[index] === optionIndex }">
                    <input v-model="choices[index]" type="radio" :name="'question-' + index" :value="optionIndex" />
                    {{ option }}
                  </label>
                </fieldset>
                <ion-button type="submit" class="comp-primary" :disabled="busy || !choices.some(choice => choice !== null)">{{ t('إرسال الإجابات', 'Submit answers') }}</ion-button>
              </form>
              <ion-button v-else-if="canAnswer" fill="outline" :disabled="busy" @click="loadQuestions">
                {{ t('عرض الأسئلة', 'Show questions') }}
              </ion-button>
              <div v-if="roundScores.length" class="round-standings">
                <h3>{{ t('ترتيب الجولة', 'Round leaderboard') }}</h3>
                <CompetitionStandings :entries="roundScores" :arabic="ar" :viewer="uid" />
              </div>
            </section>
          </template>
        </template>
        <p v-if="message" role="status">{{ message }}</p>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useAppLanguage } from '@/composables/useAppLanguage'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue'
import { accountUser, accountsEnabled, verifiedAccount } from '@/services/accountAuth'
import { addCircleOutline, addOutline, bookOutline, bookmarksOutline, chevronBackOutline, chevronForwardOutline,
  peopleOutline, personAddOutline, podiumOutline, timeOutline, trophyOutline } from 'ionicons/icons'
import CompetitionStandings from '@/components/CompetitionStandings.vue'
import { listenGroupGames, listenMyGroups, playCompetition, shareGroupLink, type BibleGroup,
  type BibleRound, type BibleSeries, type GameMode, type GroupActivity, type Member, type Question } from '@/services/bibleGroups'
import { BOOKS } from '@/data/bibleBooks'
import { englishBookName } from '@/services/englishBible'
import '@/theme/account-social.css'

const route = useRoute()
const router = useRouter()
const language = ref<'ar' | 'en'>(localStorage.getItem('mk_lang') === 'en' ? 'en' : 'ar')
const { language: appLanguage } = useAppLanguage()
const ar = computed(() => appLanguage.value === 'ar')
const t = (arabic: string, english: string) => ar.value ? arabic : english
const uid = computed(() => accountUser.value?.uid ?? '')
const groups = ref<BibleGroup[]>([])
const series = ref<BibleSeries[]>([])
const rounds = ref<BibleRound[]>([])
const activity = ref<GroupActivity[]>([])
const title = ref('')
const message = ref('')
const busy = ref(false)
const incomingInvite = computed(() => typeof route.query.invite === 'string' ? route.query.invite : '')
const groupId = computed(() => typeof route.query.group === 'string' ? route.query.group : '')
const group = computed(() => groups.value.find(item => item.id === groupId.value))
const host = computed(() => group.value?.owner === uid.value)
const scope = ref<'chapter' | 'book'>('chapter')
const mode = ref<GameMode>('turn')
const bookSlug = ref('mark')
const chapter = ref(1)
const maxChapters = computed(() => BOOKS.find(item => item.slug === bookSlug.value)?.maxChapters ?? 1)
const selected = ref(typeof route.query.round === 'string' ? route.query.round : '')
const round = computed(() => rounds.value.find(item => item.id === selected.value))
const myResult = computed(() => round.value?.results[uid.value])
const now = ref(Date.now())
const timer = window.setInterval(() => { now.value = Date.now() }, 500)
onBeforeUnmount(() => window.clearInterval(timer))
const canAnswer = computed(() => !!round.value?.startsAt && !!round.value && now.value >= round.value.startsAt
  && now.value < round.value.closesAt && (round.value.mode === 'turn' || round.value.ready.includes(uid.value)))
const questions = ref<Question[]>([])
const choices = ref<(number | null)[]>([])
const roundSection = ref<HTMLElement | null>(null)
const roundScores = computed(() => Object.entries(round.value?.results ?? {}).map(([uid, result]) => ({
  uid, points: result.score, total: result.total,
  name: group.value?.members[uid]?.name ?? t('مشارك', 'Player'),
})))
const memberEntries = (members: Record<string, Member>) => Object.entries(members).map(([uid, value]) => ({
  uid, name: value.name, points: value.points,
  detail: t(`الجولات: ${value.rounds}`, `Rounds: ${value.rounds}`),
}))

function bookName(slug: string) {
  const book = BOOKS.find(item => item.slug === slug)
  return book ? (ar.value ? book.nameAr : englishBookName(book.key)) : slug
}
function modeLabel(value: GameMode) { return value === 'live' ? t('مباشر', 'Live') : t('كل شخص في وقته', 'Turn-based') }
function showError(error: unknown) {
  console.error(error)
  const details = (error as { message?: string }).message
  const noReading = details?.includes("today's reading")
  const noQuestions = details?.includes('multiple-choice questions')
  const detail = noReading ? t('سفر المسابقة غير موجود في قراءة اليوم.', 'This book has no chapter in today’s reading.')
    : noQuestions ? t('لا توجد أسئلة اختيار من متعدد لهذا الإصحاح باللغة المختارة.', 'There are no quiz questions for this chapter in the selected language.')
      : t('تعذّر إكمال العملية. يُرجى إعادة المحاولة.', 'Unable to complete the action. Try again.')
  message.value = detail
}
watch(accountUser, (user, _, cleanup) => {
  groups.value = []
  if (!accountsEnabled || !verifiedAccount(user) || !user) return
  cleanup(listenMyGroups(user.uid, items => { groups.value = items }, showError))
}, { immediate: true })
watch(() => group.value?.id, (id, _, cleanup) => {
  series.value = [];
  rounds.value = [];
  activity.value = [];
  if (id) cleanup(listenGroupGames(id, items => { series.value = items }, items => { rounds.value = items },
    items => { activity.value = items }, showError))
}, { immediate: true })
watch(() => route.query.round, id => { if (typeof id === 'string') selected.value = id })
watch(selected, () => { questions.value = []; choices.value = [] })
watch([canAnswer, selected], ([active]) => {
  if (active && !questions.value.length && !myResult.value) void loadQuestions()
}, { flush: 'post' })

async function action(work: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try { await work() } catch (error) { showError(error) } finally { busy.value = false }
}
function openAccount() { void router.push({ name: 'Account', query: { returnTo: route.fullPath } }) }
function selectGroup(id: string) {
  selected.value = ''
  return router.replace({ name: 'BibleGroups', query: id ? { group: id } : {} })
}
function createGroup() { return action(async () => {
  const result = await playCompetition('create-group', { title: title.value })
  title.value = ''
  if (result.groupId) await selectGroup(result.groupId)
}) }
function joinGroup() { return action(async () => {
  await playCompetition('join-group', { groupId: groupId.value, key: incomingInvite.value })
  await selectGroup(groupId.value)
}) }
function shareInvite(rotate: boolean) { return action(async () => {
  const result = await playCompetition(rotate ? 'rotate-invite' : 'invite', { groupId: groupId.value })
  if (result.key) await shareGroupLink(groupId.value, result.key, t('دعوة لمسابقة الكتاب', 'Bible competition invitation'))
  message.value = t('رابط الدعوة جاهز للمشاركة.', 'The invitation link is ready to share.')
}) }
async function chooseRound(id: string) {
  selected.value = id
  await nextTick()
  roundSection.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}
function createCompetition() { return action(async () => {
  const options = { groupId: groupId.value, book: bookSlug.value, chapter: chapter.value,
    lastChapter: maxChapters.value, mode: mode.value, language: language.value }
  const result = await playCompetition(scope.value === 'book' ? 'create-series' : 'create-round', options)
  if (result.roundId) await chooseRound(result.roundId)
  if (result.seriesId) message.value = t('تم إنشاء مسابقة السفر.', 'Book competition created.')
}) }
function openDaily(seriesId: string) { return action(async () => {
  const result = await playCompetition('open-daily-round', { groupId: groupId.value, seriesId })
  if (result.roundId) await chooseRound(result.roundId)
}) }
function roundAction(name: 'ready' | 'start-live') { return action(async () => {
  await playCompetition(name, { groupId: groupId.value, roundId: selected.value })
}) }
function loadQuestions() { return action(async () => {
  const id = selected.value
  const result = await playCompetition('questions', { groupId: groupId.value, roundId: id })
  if (id === selected.value && result.questions) {
    questions.value = result.questions
    choices.value = result.questions.map(() => null)
  }
}) }
function submitRound() { return action(async () => {
  await playCompetition('submit', { groupId: groupId.value, roundId: selected.value, choices: choices.value })
}) }
</script>
<style scoped>
.competition-page { --social-accent: #3e539c; }
.competition-page .comp-primary { --background: linear-gradient(115deg, #405293, #644d95); --color: #fff; --border-radius: 10px; }
.competition-banner { --banner-start: #183a66; --banner-end: #593788; }
.group-banner { margin-block: 12px; }
.group-heading, .group-invite-actions, .comp-heading, .comp-tagged-title, .comp-round-heading {
  display: flex; align-items: center; gap: 9px; flex-wrap: wrap;
}
.group-heading { min-width: 0; }
.group-heading h1 { overflow-wrap: anywhere; }
.group-invite-actions { margin-block-start: 10px; }
.banner-back { --color: #f2eaff; --padding-start: 8px; --padding-end: 8px; margin: 0; }
.banner-invite { --background: #d7fbef; --color: #16444b; --border-radius: 9px; font-weight: 750; }
.comp-heading h2, .comp-round-heading h2 { margin: 0; }
.comp-heading { margin-block-end: 10px; }
.comp-heading ion-icon { font-size: 20px; color: var(--social-accent); }
.leaderboard-card { border-top: 3px solid #7b65bd; }
.activity-card { border-top: 3px solid #44a699; }
.create-competition { border-top: 3px solid #db9949; }
.series-card { border-top: 3px solid #5378bd; }
.rounds-card { border-top: 3px solid #6f77a6; }
.round-card { border-top: 3px solid #3ca490; scroll-margin-block-start: 10px; }
.create-competition summary {
  cursor: pointer; font-size: 1.05rem; font-weight: 750;
  padding-block: 4px;
}
.create-competition summary ion-icon { margin-inline: 4px 7px; color: #985a14; vertical-align: middle; }
.group-create, .book-series { padding-block-start: 8px; }
.book-series + .book-series { border-block-start: 1px solid var(--social-border); margin-block-start: 10px; }
.group-links, .round-links { display: grid; gap: 8px; margin-block-start: 12px; }
.group-link, .round-link {
  width: 100%; font: inherit; text-align: start; color: inherit; background: var(--social-row);
  padding: 10px 11px; border: 1px solid var(--social-border); border-radius: 10px;
  min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.group-link span, .round-link strong { flex: 1; overflow-wrap: anywhere; }
.group-link ion-icon { flex: 0 0 auto; color: var(--social-accent); }
.group-link:focus-visible, .round-link:focus-visible, .round-link[aria-pressed='true'] { outline: 2px solid var(--social-accent); outline-offset: 1px; }
.competition-mode {
  display: inline-flex; align-items: center; font-size: .79rem; font-weight: 750; white-space: nowrap;
  border-radius: 999px; padding: 4px 8px;
}
.competition-mode.live { background: #ffe5e1; color: #8a382d; }
.competition-mode.turn { background: #e4f5f0; color: #1b5c53; }
.round-status, .round-result, .round-timer { padding: 9px 10px; border-radius: 9px; margin-block: 10px; }
.round-status, .round-timer { background: var(--social-row); }
.round-result {
  background: #daf5ed; color: #195e54; font-weight: 750;
  display: flex; align-items: center; justify-content: space-between;
}
.round-result bdi { font-size: 1.35rem; }
.round-timer > div { display: flex; align-items: center; gap: 7px; }
.round-timer > div b { margin-inline-start: auto; font-variant-numeric: tabular-nums; }
.round-timer progress { width: 100%; height: 6px; accent-color: #bb6546; }
.competition-question { margin-block: 13px; border: 1px solid var(--social-border); padding: 10px; border-radius: 11px; }
.competition-question legend { padding-inline: 5px; font-weight: 750; }
.competition-question .answer-option {
  display: flex; align-items: center; gap: 8px; margin-block: 7px;
  padding: 8px; border-radius: 8px; border: 1px solid var(--social-border); background: var(--social-row);
}
.competition-question .answer-option.answer-selected { border-color: var(--social-accent); box-shadow: inset 0 0 0 1px var(--social-accent); }
.competition-question input { width: auto; accent-color: var(--social-accent); }
.round-standings h3 { font-size: 1rem; font-weight: 750; margin-block: 12px 4px; }
</style>
