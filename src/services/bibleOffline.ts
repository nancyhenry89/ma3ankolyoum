import { demoContent } from '@/config/demoContent'
import { Capacitor } from '@capacitor/core'
import type { ContentLanguage } from '@/config/dailySources'
import {
  readChapterCache,
  writeChapterCache,
  readChapterHash,
  writeChapterHash
} from '@/utils/chapterCache'

const CONTENT_BASE = Capacitor.isNativePlatform()
  ? 'https://nancyhenry89.github.io/ma3ankolyoum/content'
  : `${import.meta.env.BASE_URL}content`.replace(/\/$/, '')

function source(language: ContentLanguage) {
  return language === 'en' ? 'bible-en' : 'bible'
}

function cacheBook(book: string, language: ContentLanguage) {
  return language === 'en' ? `${demoContent('') ? 'demo-en' : 'en'}:${book}` : book
}

type BibleManifestItem = {
  key: string
  bookSlug: string
  chapter: number
  path: string
  hash: string
}

type BibleManifest = {
  generatedAt: string
  chapters: BibleManifestItem[]
}

const manifestRequests = new Map<ContentLanguage, Promise<BibleManifest | null>>()
const recentManifests = new Map<ContentLanguage, { manifest: BibleManifest; fetchedAt: number }>()

function normalizeBookKey(bookKey: string) {
  return String(bookKey || '').trim().toLowerCase()
}

function contentBase(language: ContentLanguage) {
  return language === 'en'
    ? demoContent('')?.replace(/\/$/, '') ?? CONTENT_BASE
    : CONTENT_BASE
}

function chapterUrl(item: BibleManifestItem, language: ContentLanguage) {
  return `${contentBase(language)}/${item.path}`
}

function isValidChapter(json: any) {
  return (
    json &&
    Array.isArray(json.verses) &&
    json.verses.length > 0
  )
}

function fetchManifest(language: ContentLanguage) {
  const recent = recentManifests.get(language)
  if (recent && Date.now() - recent.fetchedAt < 30000) return Promise.resolve(recent.manifest)
  const pending = manifestRequests.get(language)
  if (pending) return pending
  const request = loadManifest(language).finally(() => manifestRequests.delete(language))
  manifestRequests.set(language, request)
  return request
}

async function loadManifest(language: ContentLanguage): Promise<BibleManifest | null> {
  const cacheKey = language === 'en'
    ? (demoContent('') ? 'mk_bible_manifest_demo_en_v2' : 'mk_bible_manifest_en_v2')
    : 'mk_bible_manifest_v2'
  try {
    const res = await fetch(
      `${contentBase(language)}/${source(language)}/manifest.json?t=${Date.now()}`,
      { cache: 'no-store' }
    )

    if (!res.ok) throw new Error(`Manifest HTTP ${res.status}`)

    const json = await res.json()

    if (!json || !Array.isArray(json.chapters)) {
      throw new Error('Invalid manifest')
    }

    recentManifests.set(language, { manifest: json, fetchedAt: Date.now() })

    try {
      localStorage.setItem(
        cacheKey,
        JSON.stringify(json)
      )
    } catch {}

    return json
  } catch (e) {
    console.warn('Manifest network load failed', e)

    try {
      const cached =
        localStorage.getItem(cacheKey)

      return cached ? JSON.parse(cached) : null
    } catch {
      return null
    }
  }
}

function findManifestItem(
  manifest: BibleManifest | null,
  bookKey: string,
  chapter: number
) {
  if (!manifest) return null

  const slug = normalizeBookKey(bookKey)

  return (
    manifest.chapters.find(
      item =>
        normalizeBookKey(item.bookSlug) === slug &&
        Number(item.chapter) === Number(chapter)
    ) || null
  )
}

async function downloadChapter(item: BibleManifestItem, language: ContentLanguage) {
  const url = `${chapterUrl(item, language)}?h=${encodeURIComponent(item.hash)}`

  const res = await fetch(url, {
    cache: 'no-store'
  })

  if (!res.ok) {
    throw new Error(`Chapter HTTP ${res.status}`)
  }

  const json = await res.json()

  if (!isValidChapter(json)) {
    throw new Error('Invalid chapter JSON')
  }

  // Only save AFTER we know the JSON is valid
  writeChapterCache(
    cacheBook(item.bookSlug, language),
    item.chapter,
    json
  )

  writeChapterHash(
    cacheBook(item.bookSlug, language),
    item.chapter,
    item.hash
  )

  return json
}

/**
 * FAST / OFFLINE FIRST
 *
 * If chapter exists locally, return immediately.
 * Do NOT wait for network.
 */
export async function getBibleChapter(
  bookKey: string,
  chapter: number,
  language: ContentLanguage = 'ar'
) {
  const cached =
    readChapterCache(cacheBook(bookKey, language), chapter)

  if (cached && isValidChapter(cached)) {
    return cached
  }

  // No local copy -> must try network
  const manifest = await fetchManifest(language)

  const item =
    findManifestItem(
      manifest,
      bookKey,
      chapter
    )

  if (!item) {
    throw new Error('Chapter not available')
  }

  return await downloadChapter(item, language)
}

/**
 * BACKGROUND UPDATE
 *
 * Checks server manifest.
 * Downloads only if chapter changed.
 *
 * Returns:
 * - updated JSON if changed
 * - null if nothing changed / offline
 */
export async function updateBibleChapter(
  bookKey: string,
  chapter: number,
  language: ContentLanguage = 'ar'
) {
  try {
    const manifest = await fetchManifest(language)

    if (!manifest) return null

    const item =
      findManifestItem(
        manifest,
        bookKey,
        chapter
      )

    if (!item) return null

    const cached =
      readChapterCache(cacheBook(bookKey, language), chapter)

    const localHash =
      readChapterHash(cacheBook(bookKey, language), chapter)

    if (
      cached &&
      isValidChapter(cached) &&
      localHash === item.hash
    ) {
      return null
    }

    return await downloadChapter(item, language)
  } catch (e) {
    // Background update failure should NEVER
    // break reading.
    console.warn(
      'Bible background update failed',
      bookKey,
      chapter,
      e
    )

    return null
  }
}

export async function isChapterAvailableOfflineAware(
  bookKey: string,
  chapter: number,
  language: ContentLanguage = 'ar'
) {
  const cached =
    readChapterCache(cacheBook(bookKey, language), chapter)

  if (cached && isValidChapter(cached)) {
    return true
  }

  try {
    const manifest = await fetchManifest(language)

    return !!findManifestItem(
      manifest,
      bookKey,
      chapter
    )
  } catch {
    return false
  }
}
export async function syncBibleOffline(language: ContentLanguage = 'ar') {
  try {
    const manifest = await fetchManifest(language)
    if (!manifest) return

    for (const item of manifest.chapters) {
      const cached = readChapterCache(
        cacheBook(item.bookSlug, language),
        item.chapter
      )

      const localHash = readChapterHash(
        cacheBook(item.bookSlug, language),
        item.chapter
      )

      // Already downloaded and current
      if (
        cached &&
        isValidChapter(cached) &&
        localHash === item.hash
      ) {
        continue
      }

      try {
        await downloadChapter(item, language)
      } catch (e) {
        console.warn(
          'Failed to cache chapter',
          item.key,
          e
        )
      }
    }
  } catch (e) {
    console.warn('Bible offline sync failed', e)
  }
}