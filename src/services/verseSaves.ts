export type SavedVerse = {
  bookKey: string
  bookName: string
  chapter: number
  verse: number
  text: string
  note?: string
  language?: 'ar' | 'en'
  bookmarked?: boolean
  savedAt: number
}

type VerseEntry = Omit<SavedVerse, 'savedAt'>
const LS_KEY = 'mk_saved_verses_v1'

function readAll(): SavedVerse[] {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(LS_KEY) ?? '[]')
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

function writeAll(list: SavedVerse[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list))
}

function matches(entry: SavedVerse, bookKey: string, chapter: number, verse: number) {
  return entry.bookKey.toLowerCase() === bookKey.toLowerCase()
    && Number(entry.chapter) === chapter && Number(entry.verse) === verse
}

export function listSavedVerses(): SavedVerse[] {
  return readAll().sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
}

export function isVerseSaved(bookKey: string, chapter: number, verse: number): boolean {
  return readAll().some(item => matches(item, bookKey, chapter, verse) && item.bookmarked !== false)
}

export function setVerseSaved(entry: VerseEntry, bookmarked: boolean) {
  const list = readAll()
  const index = list.findIndex(item => matches(item, entry.bookKey, entry.chapter, entry.verse))
  const existing = list[index]
  const note = entry.note ?? existing?.note

  if (bookmarked || note?.trim()) {
    const updated = { ...existing, ...entry, bookmarked, note, savedAt: existing?.savedAt ?? Date.now() }
    if (existing) list[index] = updated
    else list.unshift(updated)
  } else if (existing) {
    list.splice(index, 1)
  }
  writeAll(list)
}

export function upsertVerseNote(entry: VerseEntry) {
  const bookmarked = isVerseSaved(entry.bookKey, entry.chapter, entry.verse)
  setVerseSaved(entry, bookmarked)
}
