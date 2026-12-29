import { demoContent } from '@/config/demoContent'
import type { ContentLanguage } from '@/config/dailySources'

const TAFSIR = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQUoB2kNCIAvyniIzgd0mm8gmkTJRMTOu_KqELNFCuOexpimx4C12-J4zyenmRmjmXm50T1O1t-fGw2/pub?gid=0&single=true&output=csv'
const ENGLISH_TAFSIR = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQUoB2kNCIAvyniIzgd0mm8gmkTJRMTOu_KqELNFCuOexpimx4C12-J4zyenmRmjmXm50T1O1t-fGw2/pub?gid=742972377&single=true&output=csv'
const QUIZ = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRfqSbb9J3DUYpOVRPXj8QjyLN603lzrsmp3tQsnUH4-vAnqKH6ijNDayAcjV9YIrrbvBTf4VPh6ip5/pub?gid=0&single=true&output=csv'
const REFS = demoContent('references.csv') ?? 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQjzkvPhVlUkLK8r6Wgw__Xsz_axf1a5KNfLEYKylE5nAg5Totczxl_2Z-rTRKpjsLCiu2n2C15G2--/pub?gid=0&single=true&output=csv'

export { REFS }

export function bibleSheet(kind: 'tafsir' | 'quiz', language: ContentLanguage) {
  const demo = demoContent(`${kind}.csv`)
  if (demo) return { url: demo, defaultLanguage: 'ar' }
  const separateEnglish = kind === 'tafsir'
    ? import.meta.env.VITE_BIBLE_TAFSIR_EN_CSV || ENGLISH_TAFSIR
    : import.meta.env.VITE_BIBLE_QUIZ_EN_CSV
  const dedicated = language === 'en' && !!separateEnglish
  return {
    url: dedicated ? separateEnglish as string : kind === 'tafsir' ? TAFSIR : QUIZ,
    defaultLanguage: dedicated ? 'en' : 'ar',
  }
}

export function bibleRowLanguage(value: unknown, fallback: string) {
  return String(value ?? '').trim().toLowerCase() || fallback
}
