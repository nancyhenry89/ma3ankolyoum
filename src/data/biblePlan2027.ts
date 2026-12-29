import { BOOKS } from '@/data/bibleBooks'

export const biblePlanYear = 2027

// The order and chapter counts follow the supplied 2027 reading calendar.
const schedule = [
  ['romans', 'Romans', 16],
  ['1kings', '1 Kings', 22],
  ['ephesians', 'Ephesians', 6],
  ['ruth', 'Ruth', 4],
  ['philippians', 'Philippians', 4],
  ['jonah', 'Jonah', 4],
  ['isaiah', 'Isaiah', 66],
  ['john', 'John', 21],
  ['1john', '1 John', 5],
  ['2john', '2 John', 1],
  ['3john', '3 John', 1],
  ['revelation', 'Revelation', 22],
  ['acts', 'Acts', 28],
  ['genesis', 'Genesis', 50],
  ['1corinthians', '1 Corinthians', 16],
  ['2kings', '2 Kings', 25],
  ['2corinthians', '2 Corinthians', 13],
  ['ezra', 'Ezra', 10],
  ['galatians', 'Galatians', 6],
  ['nehemiah', 'Nehemiah', 13],
  ['colossians', 'Colossians', 4],
  ['tobit', 'Tobit', 14],
  ['jude', 'Jude', 1],
  ['esther', 'Esther', 10],
  ['joel', 'Joel', 3],
] as const

export const biblePlanMonths = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(biblePlanYear, month)),
)

export const biblePlanDays = schedule
  .flatMap(([bookKey, nameEn, length]) => {
    const nameAr = BOOKS.find(book => book.slug === bookKey)?.nameAr ?? nameEn
    return Array.from({ length }, (_, index) => ({
      bookKey, nameAr, nameEn, chapter: index + 1,
    }))
  })
  .map((reading, offset) => {
    const date = new Date(Date.UTC(biblePlanYear, 0, 1 + offset))
    return { ...reading, date, iso: date.toISOString().slice(0, 10) }
  })
