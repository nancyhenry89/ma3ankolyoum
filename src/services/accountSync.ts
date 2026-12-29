import { Preferences } from '@capacitor/preferences'
import { collection, doc, getDocsFromServer, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore'
import { ref } from 'vue'
import { db } from '@/lib/firebase'
import { safeErrorCode } from '@/services/accountDiagnostics'

type Store = Record<string, string | null>
type Profile = { values: Store; base: Store }
type ImportVersion = { id: string; key: string; value: string | null }
type SyncStatus = 'idle' | 'syncing' | 'synced' | 'pending'
const ownerKey = 'mk_account_local_owner_v1'
const profileKey = (uid: string | null) => `mk_account_profile_v1:${uid ?? 'guest'}`

const localSettings = new Set([
  'mk_lang', 'mk_theme', 'mk_fontScale', 'mk_reminder_enabled', 'mk_reminder_time',
  'mk_bible_testament', 'mk_chapter_settings_v2', 'mk_book_reader_settings_v1',
  'mk_daily_prayer_settings_v1', 'mk_sfx_muted', 'mk_saved_verses_v1',
  'mk_show_reading_circle', 'mk_show_tracking_circle', 'mk_streak_meta_v1', 'mk_streak_meta_v2',
  'mk_anon_id',
])
const localPrefixes = ['mk_ta2amol_', 'mk_quiz_attempt_', 'book_progress:', 'mk_conference_note_', 'mk_conference_quote_note_']
const preferenceSettings = new Set([
  'mk_notes_custom_habits_v1', 'mk_daily_read_fab_v1', 'mk_daily_read_fab_pos_v1',
  'mk_read_days_v1', 'mk_read_days_v2', 'mk_streak_profile_v2', 'mk_read_days_backup_v1',
  'reminder_enabled', 'reminder_hour', 'reminder_minute', 'reminder_lang', 'reminder_miss_warn_enabled',
])
const preferencePrefixes = ['mk_notes_habit_', 'mk_notes_note_']

export const syncStatus = ref<SyncStatus>('idle')
export const syncErrorCode = ref<string | null>(null)
export const lastSyncAt = ref<number | null>(null)
let owner: string | null = localStorage.getItem(ownerKey)
let baseline: Store = readProfile(owner)?.base ?? {}
let busy: Promise<boolean> | null = null
let paused = false
let fetchedAt = 0

export function hasLocalAccountProfile() {
  return owner !== null
}

function knownKey(qualified: string) {
  const prefix = qualified.slice(0, 2)
  const key = qualified.slice(2)
  if (prefix === 'l:') return localSettings.has(key) || localPrefixes.some(p => key.startsWith(p))
  if (prefix === 'p:') return preferenceSettings.has(key) || preferencePrefixes.some(p => key.startsWith(p))
  return false
}

async function readValues(): Promise<Store> {
  const values: Store = {}
  for (const key of Object.keys(localStorage)) {
    if (knownKey('l:' + key)) values['l:' + key] = localStorage.getItem(key)
  }
  const { keys } = await Preferences.keys()
  await Promise.all(keys.filter(key => knownKey('p:' + key)).map(async key => {
    const { value } = await Preferences.get({ key })
    if (value !== null) values['p:' + key] = value
  }))
  return values
}

async function writeValue(qualified: string, value: string | null) {
  if (!knownKey(qualified)) return
  const key = qualified.slice(2)
  if (qualified.startsWith('l:')) {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } else if (value === null) {
    await Preferences.remove({ key })
  } else {
    await Preferences.set({ key, value })
  }
}

function readProfile(uid: string | null): Profile | null {
  try {
    return JSON.parse(localStorage.getItem(profileKey(uid)) ?? 'null') as Profile | null
  } catch {
    return null
  }
}

function saveProfile(uid: string | null, values: Store, base: Store) {
  localStorage.setItem(profileKey(uid), JSON.stringify({ values, base }))
}

export async function activateProfile(uid: string | null) {
  await busy
  if (uid === owner) return

  const current = await readValues()
  const previousOwner = owner
  const profile = readProfile(uid)
  const adoptingGuest = previousOwner === null && !!uid
  const savedGuestSettings = Object.fromEntries(
    ['l:mk_lang', 'l:mk_theme', 'l:mk_fontScale'].filter(key => key in current).map(key => [key, current[key]]),
  )
  const values = adoptingGuest
    ? { ...current, ...profile?.values }
    : profile?.values ?? {}
  if (adoptingGuest && uid && profile) {
    const pending = Object.entries(current)
      .filter(([key, value]) => typeof value === 'string' && key in profile.values && value !== profile.values[key])
      .map(([key, value]) => ({ id: doc(collection(db, 'accounts', uid, 'revisions')).id, key, value }))
    const importsKey = `mk_account_import_versions:${uid}`
    if (pending.length) {
      const prior = JSON.parse(localStorage.getItem(importsKey) ?? '[]') as ImportVersion[]
      localStorage.setItem(importsKey, JSON.stringify([...prior, ...pending]))
    }
  }
  // The guest notebook has moved into this account. Signing out exposes a clean guest notebook.
  saveProfile(previousOwner, adoptingGuest ? savedGuestSettings : current, baseline)
  if (uid) saveProfile(uid, values, profile?.base ?? {})
  for (const key of new Set([...Object.keys(current), ...Object.keys(values)])) {
    if (current[key] !== values[key]) await writeValue(key, values[key] ?? null)
  }
  owner = uid
  baseline = profile?.base ?? {}
  fetchedAt = 0
  if (uid) localStorage.setItem(ownerKey, uid)
  else localStorage.removeItem(ownerKey)
  lastSyncAt.value = null
  syncErrorCode.value = null
  syncStatus.value = uid ? 'pending' : 'idle'
}

function parseArray(value: string | null | undefined) {
  try {
    const parsed: unknown = JSON.parse(value ?? 'null')
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function itemKey(item: any) {
  if (typeof item === 'string') return item
  if (typeof item?.key === 'string') return item.key
  if (typeof item?.bookKey === 'string') return `${item.bookKey.toLowerCase()}:${item.chapter}:${item.verse}`
  return JSON.stringify(item)
}

function mergeValue(base: string | null | undefined, local: string | null, remote: string | null) {
  if (local === remote || base === remote) return { value: local, revision: null }
  if (local === base) return { value: remote, revision: null }
  if (base === undefined && remote === null) return { value: local, revision: null }

  const localItems = parseArray(local)
  const remoteItems = parseArray(remote)
  if (localItems && remoteItems && (base == null || parseArray(base))) {
    const old = new Map((parseArray(base) ?? []).map(item => [itemKey(item), item]))
    const left = new Map(localItems.map(item => [itemKey(item), item]))
    const right = new Map(remoteItems.map(item => [itemKey(item), item]))
    const merged = new Map(right)
    let conflict = false
    for (const key of new Set([...old.keys(), ...left.keys(), ...right.keys()])) {
      const was = JSON.stringify(old.get(key))
      const incoming = JSON.stringify(left.get(key))
      const existing = JSON.stringify(right.get(key))
      if (incoming === was) continue
      if (existing !== was && incoming !== existing) conflict = true
      if (!left.has(key)) merged.delete(key)
      else merged.set(key, left.get(key))
    }
    return { value: JSON.stringify([...merged.values()]), revision: conflict ? remote : null }
  }
  return { value: local, revision: remote !== local ? remote : null }
}

function rows(uid: string) {
  return collection(db, 'accounts', uid, 'values')
}

async function reconcile(uid: string, key: string, base: string | null | undefined, submitted: string | null) {
  const ref = doc(rows(uid), encodeURIComponent(key))
  const revisionRef = doc(collection(db, 'accounts', uid, 'revisions'))
  return runTransaction(db, async tx => {
    const snapshot = await tx.get(ref)
    const remote = (snapshot.data()?.value ?? null) as string | null
    const { value, revision } = mergeValue(base, submitted, remote)
    if (value !== remote) tx.set(ref, { key, value, updatedAt: serverTimestamp() })
    if (revision !== null) tx.set(revisionRef, { key, value: revision, updatedAt: serverTimestamp() })
    return value
  })
}

async function sync(uid: string, force: boolean) {
  const observed = await readValues()
  const shouldPull = force || Date.now() - fetchedAt > 30000
  const changes = [...new Set([...Object.keys(observed), ...Object.keys(baseline)])].filter(key =>
    key in observed ? observed[key] !== baseline[key] : baseline[key] !== null,
  )
  const importsKey = `mk_account_import_versions:${uid}`
  const imports = JSON.parse(localStorage.getItem(importsKey) ?? '[]') as ImportVersion[]
  if (!shouldPull && !changes.length && !imports.length) return true
  syncStatus.value = 'syncing'
  try {
    const remote: Store = {}
    if (shouldPull) {
      const docs = await getDocsFromServer(rows(uid))
      for (const record of docs.docs) {
        const { key, value } = record.data()
        if (typeof key === 'string' && knownKey(key) && (value === null || typeof value === 'string')) remote[key] = value
      }
    }
    const accepted: Store = {}
    for (let i = 0; i < changes.length; i += 12) {
      const keys = changes.slice(i, i + 12)
      const batch = await Promise.all(keys.map(async key => [
        key, await reconcile(uid, key, baseline[key], observed[key] ?? null),
      ] as const))
      Object.assign(accepted, Object.fromEntries(batch))
    }
    for (let i = 0; i < imports.length; i += 200) {
      const batch = writeBatch(db)
      // Stable document IDs make a failed or repeated migration safe.
      imports.slice(i, i + 200).forEach(({ id, key, value }) => {
        const entry = doc(collection(db, 'accounts', uid, 'revisions'), id)
        batch.set(entry, { key, value, updatedAt: serverTimestamp() })
      })
      await batch.commit()
    }
    if (imports.length) localStorage.removeItem(importsKey)
    const incoming = { ...remote, ...accepted }
    const latest = await readValues()
    let restored = false
    for (const [key, value] of Object.entries(incoming)) {
      if ((latest[key] ?? null) === (observed[key] ?? null) && (latest[key] ?? null) !== value) {
        await writeValue(key, value)
        restored = true
      }
    }
    baseline = { ...baseline, ...incoming }
    // Preserve an offline write if it happens while a download is in flight.
    saveProfile(uid, await readValues(), baseline)
    if (shouldPull) fetchedAt = Date.now()
    lastSyncAt.value = Date.now()
    syncStatus.value = 'synced'
    syncErrorCode.value = null
    if (restored) window.dispatchEvent(new Event('mk:account-restored'))
    return true
  } catch (error) {
    syncErrorCode.value = safeErrorCode(error) ?? 'sync/unavailable'
    console.warn('Account sync paused', syncErrorCode.value)
    syncStatus.value = 'pending'
    fetchedAt = Date.now()
    return false
  }
}

export function syncAccount(force = true) {
  if (busy) return busy
  if (paused || !owner) return Promise.resolve(false)
  busy = sync(owner, force).catch(error => {
    syncErrorCode.value = safeErrorCode(error) ?? 'sync/local-profile'
    console.warn('Unable to read profile', syncErrorCode.value)
    syncStatus.value = 'pending'
    return false
  }).finally(() => { busy = null })
  return busy
}

export async function setSyncPaused(value: boolean) {
  paused = value
  if (value) await busy
}

export function startAccountSync() {
  const run = () => { if (document.visibilityState === 'visible') void syncAccount(false) }
  window.setInterval(run, 5000)
  window.addEventListener('online', () => void syncAccount())
  document.addEventListener('visibilitychange', run)
}

export async function downloadAccountBackup(uid: string) {
  const revisions = await getDocsFromServer(collection(db, 'accounts', uid, 'revisions'))
  const data = {
    exportedAt: new Date().toISOString(),
    values: await readValues(),
    previousVersions: revisions.docs.map(item => item.data()),
  }
  return JSON.stringify(data, null, 2)
}
