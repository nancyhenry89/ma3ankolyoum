// src/utils/dayCache.ts
const CACHE_VERSION = 'v1'
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 أيام

function cacheKey(dateISO: string, scope?: string) {
  const date = dateISO.substring(0, 10)
  return scope
    ? `mk_day_${CACHE_VERSION}_${scope}_${date}`
    : `mk_day_${CACHE_VERSION}_${date}`
}

export function readDayCache(dateISO: string, scope?: string) {
  try {
    const raw = localStorage.getItem(cacheKey(dateISO, scope))
    if (!raw) return null
    const obj = JSON.parse(raw)
    if (!obj?.ts || !obj?.data) return null
    if (Date.now() - obj.ts > CACHE_TTL_MS) return null
    return obj.data
  } catch {
    return null
  }
}

export function writeDayCache(dateISO: string, data: any, scope?: string) {
  try {
    localStorage.setItem(
      cacheKey(dateISO, scope),
      JSON.stringify({ ts: Date.now(), data })
    )
  } catch {}
}
