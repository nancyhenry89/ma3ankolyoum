import { demoContent } from '@/config/demoContent'
import Papa from 'papaparse'
import { bibleRowLanguage, bibleSheet } from '@/config/bibleSources'
import type { ContentLanguage } from '@/config/dailySources'
import { readTafsirCache, writeTafsirCache } from '@/utils/chapterCache'

export type TafsirRow = {
  bookKey: string
  chapter: number
  fromVerse: number
  toVerse: number
  tafsir: string
  verse_num?: number
  vid?: string
  type?: string
  image?: string
}

type SheetTafsir = TafsirRow & { language: string }
const requests = new Map<string, Promise<SheetTafsir[]>>()

async function fetchRows(url: string, defaultLanguage: string) {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Commentary sheet HTTP ${response.status}`)
  const { data, meta } = Papa.parse<Record<string, string>>(await response.text(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: header => header.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, '_'),
  })
  const headers = ['bookkey', 'chapter', 'fromverse', 'toverse', 'tafsir']
  if (!headers.every(header => meta.fields?.includes(header))) {
    throw new Error('Commentary sheet is missing required columns')
  }

  return data.map(row => ({
    bookKey: (row.bookkey ?? '').trim().toLowerCase(),
    chapter: Number(row.chapter),
    fromVerse: row.fromverse?.trim() ? Number(row.fromverse) : NaN,
    toVerse: row.toverse?.trim() ? Number(row.toverse) : NaN,
    tafsir: (row.tafsir ?? '').trim(),
    language: bibleRowLanguage(row.language ?? row.lang, defaultLanguage),
    verse_num: row.verse_num?.trim() ? Number(row.verse_num) : undefined,
    vid: row.vid?.trim(),
    type: row.type?.trim().toLowerCase(),
    image: row.image?.trim(),
  })).filter(row => row.bookKey && Number.isInteger(row.chapter) && row.chapter > 0
    && Number.isInteger(row.fromVerse) && row.fromVerse >= 0
    && Number.isInteger(row.toVerse) && row.toVerse >= row.fromVerse)
}

export async function getChapterTafsir(bookKey: string, chapter: number, language: ContentLanguage = 'ar') {
  const book = bookKey.trim().toLowerCase()
  const localeBook = language === 'en' ? `en:${book}` : book
  const cacheKey = demoContent('') ? `demo:${localeBook}` : localeBook
  const { url, defaultLanguage } = bibleSheet('tafsir', language)
  const sourceKey = `${defaultLanguage}:${url}`
  try {
    let request = requests.get(sourceKey)
    if (!request) {
      request = fetchRows(url, defaultLanguage).catch(error => {
        requests.delete(sourceKey)
        throw error
      })
      requests.set(sourceKey, request)
    }
    const rows = (await request).filter(row => row.language === language
      && row.bookKey === book && row.chapter === chapter)
    writeTafsirCache(cacheKey, chapter, rows)
    return rows as TafsirRow[]
  } catch (error) {
    const cached = readTafsirCache(cacheKey, chapter)
      ?? (language === 'ar' ? readTafsirCache(bookKey, chapter) : null)
    if (Array.isArray(cached)) return cached as TafsirRow[]
    throw error
  }
}

export async function getVerseTafsir(book: string, chapter: number, verse: number, language: ContentLanguage = 'ar') {
  const rows = await getChapterTafsir(book, chapter, language)
  return rows.find(row => verse >= row.fromVerse && verse <= row.toVerse && row.tafsir)?.tafsir ?? null
}
