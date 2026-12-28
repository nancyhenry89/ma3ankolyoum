import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { collection, doc, onSnapshot, limit, orderBy, query, where } from 'firebase/firestore'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { db } from '@/lib/firebase'

export type Member = { name: string; points: number; rounds: number }
export type BibleGroup = { id: string; owner: string; title: string; members: Record<string, Member> }
export type GameMode = 'live' | 'turn'
export type BibleSeries = {
  id: string; book: string; language: 'ar' | 'en'; mode: GameMode;
  lastChapter: number; scores: Record<string, Member>; createdAt: number;
}
export type Question = { prompt: string; options: string[] }
export type RoundResult = { score: number; total: number }
export type BibleRound = {
  id: string; book: string; chapter: number; language: 'ar' | 'en'; mode: GameMode;
  startsAt: number; closesAt: number; questionCount: number; createdAt: number;
  ready: string[]; results: Record<string, RoundResult>; seriesId: string | null;
}

export type GroupActivity = { id: string; uid: string; name: string; roundId: string; book: string; chapter: number }
const groups = collection(db, 'bibleGroups')
const functions = getFunctions(db.app, 'europe-west1')
if (import.meta.env.DEV && import.meta.env.VITE_MA3AN_ACCOUNT_EMULATOR === 'true') {
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}
const competition = httpsCallable<Record<string, unknown>, {
  groupId?: string; seriesId?: string; roundId?: string; key?: string; questions?: Question[];
}>(functions, 'bibleCompetition')

export async function playCompetition(action: string, values: Record<string, unknown> = {}) {
  return (await competition({ action, ...values })).data
}

export function listenMyGroups(uid: string, update: (items: BibleGroup[]) => void, error: (error: Error) => void) {
  return onSnapshot(query(groups, where('memberUids', 'array-contains', uid)), snapshot => {
    update(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as BibleGroup)))
  }, error)
}

export function listenGroupGames(group: string, series: (items: BibleSeries[]) => void, rounds: (items: BibleRound[]) => void, activity: (items: GroupActivity[]) => void, error: (error: Error) => void) {
  const root = doc(groups, group)
  const stopSeries = onSnapshot(collection(root, 'series'), snapshot => {
    series(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as BibleSeries)).sort((a, b) => b.createdAt - a.createdAt))
  }, error)
  const stopRounds = onSnapshot(collection(root, 'rounds'), snapshot => {
    rounds(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as BibleRound)).sort((a, b) => b.createdAt - a.createdAt))
  }, error)
  const stopActivity = onSnapshot(query(collection(root, 'activity'), orderBy('createdAt', 'desc'), limit(15)), snapshot => {
    activity(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as GroupActivity)))
  }, error)
  return () => { stopSeries(); stopRounds(); stopActivity() }
}

export async function shareGroupLink(groupId: string, key: string, title: string) {
  const base = Capacitor.isNativePlatform()
    ? (import.meta.env.VITE_ACCOUNT_WEB_URL || 'https://ma3ankolyoum.org/')
    : window.location.href
  const url = new URL(base)
  url.hash = `/tabs/bible-groups?${new URLSearchParams({ group: groupId, invite: key })}`
  if (Capacitor.isNativePlatform()) await Share.share({ title, url: url.href })
  else await navigator.clipboard.writeText(url.href)
}

export function listenCompetitionAlerts(uid: string, onNew: (name: string, route: string) => void) {
  const startedAt = Date.now()
  const alerts = collection(db, 'accounts', uid, 'competitionAlerts')
  return onSnapshot(query(alerts, where('createdAt', '>=', startedAt), orderBy('createdAt'), limit(50)), snapshot => {
    for (const change of snapshot.docChanges()) {
      if (change.type !== 'added') continue
      const { name, route } = change.doc.data()
      if (typeof name === 'string' && typeof route === 'string' && route.startsWith('/tabs/bible-groups?')) {
        onNew(name, route)
      }
    }
  }, error => console.warn('Competition alerts are unavailable', error))
}
