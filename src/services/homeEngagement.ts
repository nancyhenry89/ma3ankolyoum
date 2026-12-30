import { collection, doc, setDoc } from 'firebase/firestore'
import { db, ensureAnonAuth } from '@/lib/firebase'

export const homeItems = {
  date: ['التاريخ', 'Date'],
  'bible-plan': ['خطة القراءة', 'Bible plan'],
  fasting: ['الصوم والأعياد', 'Fasting and feasts'],
  liturgy: ['قراءات القداس', 'Liturgy readings'],
  occasion: ['المناسبة', 'Occasion'],
  'daily-audio': ['رسالة اليوم الصوتية', 'Daily audio'],
  announcement: ['الإعلان', 'Announcement'],
  saint: ['القديس', 'Saint'],
  story: ['القصة', 'Story'],
  verse: ['الآية', 'Verse'],
  reflection: ['التأمل', 'Reflection'],
  training: ['خطوة لقدام', 'A step forward'],
  agpeya: ['الأجبية', 'Agpeya'],
  bible: ['الكتاب المقدس', 'Bible chapter'],
  'liturgy-quote': ['قول عن القداس', 'Liturgy quote'],
  coptic: ['لغتنا القبطية', 'Coptic words'],
  notebook: ['النوتة الروحية', 'Spiritual notebook'],
} as const

export type HomeItem = keyof typeof homeItems
export const homeItemKeys = Object.keys(homeItems) as HomeItem[]
export const likedHomeItems = ['story', 'verse', 'reflection', 'training'] as const
export const isHomeItem = (key: string | undefined): key is HomeItem =>
  !!key && Object.prototype.hasOwnProperty.call(homeItems, key)

export function observeHomeEngagement(root: HTMLElement, date: string, lang: 'ar' | 'en') {
  if (typeof IntersectionObserver === 'undefined') return () => {}

  const ref = doc(collection(db, 'homeEngagementVisits'))
  const seen = new Set<HomeItem>()
  const clicks: HomeItem[] = []
  const observed = new Set<Element>()
  let last: HomeItem | null = null
  let deepest = -1
  let revision = 0
  let saved = 0
  let timer: number | undefined
  let owner: string | undefined

  async function save() {
    if (revision === saved || !last) return
    try {
      const user = await ensureAnonAuth()
      if (!user || (owner && user.uid !== owner) || revision === saved || !last) return
      owner = user.uid
      saved = revision
      await setDoc(ref, { owner, date, lang, views: [...seen], clicks: [...clicks], last })
    } catch (error) {
      console.debug('Home engagement save failed', error)
    }
  }

  function flush() {
    window.clearTimeout(timer)
    timer = undefined
    void save()
  }

  function changed() {
    revision++
    timer ??= window.setTimeout(flush, 2500)
  }

  function reach(element: Element, key: HomeItem) {
    const items = Array.from(root.querySelectorAll('[data-engagement]'))
    const index = items.indexOf(element)
    const first = !seen.has(key)
    seen.add(key)
    if (index >= deepest) {
      deepest = index
      if (last !== key) {
        last = key
        changed()
        return
      }
    }
    if (first) changed()
  }

  const observer = new IntersectionObserver(entries => {
    if (document.visibilityState !== 'visible') return
    for (const entry of entries) {
      const key = entry.target.getAttribute('data-engagement') ?? undefined
      if (entry.isIntersecting && isHomeItem(key)) reach(entry.target, key)
    }
  }, { rootMargin: '-12% 0px -12% 0px' })

  const scan = () => {
    for (const element of observed) {
      if (!root.contains(element) || !element.hasAttribute('data-engagement')) {
        observer.unobserve(element)
        observed.delete(element)
      }
    }
    for (const element of Array.from(root.querySelectorAll('[data-engagement]'))) {
      if (observed.has(element)) continue
      observed.add(element)
      observer.observe(element)
    }
  }
  const mutation = new MutationObserver(scan)
  mutation.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-engagement'] })
  scan()

  function click(event: MouseEvent) {
    const target = event.target instanceof Element ? event.target.closest('[data-engagement-click]') : null
    const key = target?.getAttribute('data-engagement-click') ?? undefined
    if (!target || !isHomeItem(key) || clicks.length >= 200) return
    const section = target.closest('[data-engagement]')
    if (section?.getAttribute('data-engagement') === key) reach(section, key)
    else {
      seen.add(key)
      last ??= key
    }
    clicks.push(key)
    changed()
  }

  function visibility() {
    if (document.visibilityState === 'hidden') flush()
  }

  root.addEventListener('click', click, true)
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', visibility)

  return () => {
    observer.disconnect()
    mutation.disconnect()
    root.removeEventListener('click', click, true)
    window.removeEventListener('pagehide', flush)
    document.removeEventListener('visibilitychange', visibility)
    flush()
  }
}
