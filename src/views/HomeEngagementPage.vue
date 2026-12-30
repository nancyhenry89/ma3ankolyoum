<template>
  <ion-page class="engagement" lang="en">
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/tabs/home" /></ion-buttons>
        <ion-title>Homepage stats</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <main class="dashboard">
        <header class="hero">
          <h1>Homepage stats</h1>
          <p>See what readers reach, open, and like for each reading date.</p>
        </header>
        <div v-if="status === 'signed-out'" class="panel">
          <p>Sign in with an approved admin account.</p>
          <router-link class="action" :to="{ name: 'Account', query: { returnTo: route.fullPath } }">Open sign-in</router-link>
        </div>
        <p v-else-if="status === 'denied'" class="panel" role="alert">This account needs admin access to view these stats.</p>
        <template v-else>
          <form class="controls panel" @submit.prevent="changeDate">
            <label>Reading date <input v-model="inputDate" type="date" required /></label>
            <button class="action">View date</button>
          </form>
          <p v-if="status === 'loading'" role="status">Loading stats…</p>
          <div v-else-if="status === 'error'" class="panel" role="alert">
            <p>Stats could not be loaded. Check your connection and try again.</p>
            <button class="action" @click="retry++">Try again</button>
          </div>
          <template v-else>
            <div class="summary">
              <div class="panel"><strong>{{ numbers.total }}</strong><span>Homepage visits</span></div>
              <div class="panel"><strong>{{ numbers.ar }}</strong><span>Arabic readers</span></div>
              <div class="panel"><strong>{{ numbers.en }}</strong><span>English readers</span></div>
            </div>
            <p class="note">Reader totals count distinct signed-in accounts or anonymous browser profiles for this date. A reader who uses both languages appears in both totals.</p>
            <section class="panel">
              <header class="ranking-head">
                <h2>Feature ranking</h2>
                <label>Rank by
                  <select v-model="rankBy">
                    <option value="clicks">Most clicks</option>
                    <option value="least">Least clicked (viewed)</option>
                    <option value="views">Views</option>
                    <option value="rate">Click rate</option>
                    <option value="likes">Likes</option>
                    <option value="last">Furthest reached</option>
                  </select>
                </label>
              </header>
              <p v-if="!numbers.total" class="note">No tracked visits for this date yet. Existing likes may already be available.</p>
              <div class="table-scroll" tabindex="0" role="region" aria-label="Feature ranking">
                <table>
                  <thead><tr><th scope="col">Feature</th><th scope="col">Views</th><th scope="col">Clicks</th><th scope="col">Click rate</th><th scope="col">Likes</th><th scope="col">Furthest reached</th></tr></thead>
                  <tbody>
                    <tr v-for="row in ranking" :key="row.key">
                      <th scope="row">{{ row.label }}</th>
                      <td>{{ row.views }}</td><td>{{ row.clicks }}</td>
                      <td>{{ row.views && row.clickable ? percent.format(row.rate) : '—' }}</td>
                      <td>{{ row.likes ?? '—' }}</td><td>{{ row.last }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p class="note">Views count visits that reached an item. Click rate is the share of those visits that tapped it. Furthest reached counts visits whose deepest recorded section was that item. Abrupt exits can miss the final update.</p>
            </section>
            <section class="panel">
              <h2>Viewed without a click</h2>
              <p v-if="!unused.length">No viewed action has zero clicks for this date.</p>
              <ul v-else><li v-for="row in unused" :key="row.key">{{ row.label }} · {{ row.views }} views</li></ul>
            </section>
          </template>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue'
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { computed, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { auth, db } from '@/lib/firebase'
import { homeItemKeys, homeItems, isHomeItem, likedHomeItems, type HomeItem } from '@/services/homeEngagement'

const route = useRoute()
const router = useRouter()
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo' }).format(new Date())
const date = computed(() => typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date) ? route.query.date : today)
const inputDate = ref(date.value)
function changeDate() {
  void router.replace({ query: { ...route.query, date: inputDate.value } })
}
watch(date, value => { inputDate.value = value })

const authReady = ref(false)
const uid = ref<string | null>(null)
const unsubscribe = onAuthStateChanged(auth, user => {
  uid.value = user && !user.isAnonymous ? user.uid : null
  authReady.value = true
})
onUnmounted(unsubscribe)

const clickable = new Set<HomeItem>(['bible-plan', 'fasting', 'liturgy', 'daily-audio', 'announcement', 'saint', 'story', 'verse', 'reflection', 'training', 'agpeya', 'bible'])
function emptyRows() {
  return homeItemKeys.map(key => ({
    key, label: homeItems[key][1], views: 0, clicks: 0, clickedVisits: 0, last: 0,
    likes: null as number | null, clickable: clickable.has(key),
  }))
}
const status = ref<'loading' | 'signed-out' | 'denied' | 'ready' | 'error'>('loading')
const retry = ref(0)
const rows = ref(emptyRows())
const numbers = ref({ total: 0, ar: 0, en: 0 })
const rankBy = ref<'clicks' | 'views' | 'rate' | 'likes' | 'last' | 'least'>('clicks')
const percent = new Intl.NumberFormat('en', { style: 'percent' })
const items = computed(() => rows.value.map(row => ({
  ...row, rate: row.views ? row.clickedVisits / row.views : 0,
})))
const ranking = computed(() => {
  const metric = rankBy.value
  if (metric === 'least') {
    return items.value.filter(row => row.clickable && row.views > 0)
      .sort((a, b) => a.clicks - b.clicks || b.views - a.views)
  }
  return [...items.value].sort((a, b) => (b[metric] ?? -1) - (a[metric] ?? -1) || b.views - a.views)
})
const unused = computed(() => items.value.filter(row => row.clickable && row.views > 0 && row.clicks === 0)
  .sort((a, b) => b.views - a.views))

watch([authReady, uid, date, retry], async ([ready, admin, selected], _, cleanup) => {
  let active = true
  cleanup(() => { active = false })
  status.value = 'loading'
  if (!ready) return
  if (!admin) {
    status.value = 'signed-out'
    return
  }

  try {
    const grant = await getDocFromServer(doc(db, 'homeEngagementAdmins', admin))
    if (!active) return
    if (!grant.exists() || grant.get('enabled') !== true) {
      status.value = 'denied'
      return
    }

    const next = emptyRows()
    const byKey = new Map(next.map(row => [row.key, row]))
    const readers = { ar: new Set<string>(), en: new Set<string>() }
    let total = 0
    let after: QueryDocumentSnapshot | undefined
    const visits = collection(db, 'homeEngagementVisits')
    do {
      const batch = await getDocsFromServer(query(
        visits, where('date', '==', selected), orderBy(documentId()), ...(after ? [startAfter(after)] : []), limit(500),
      ))
      if (!active) return
      for (const visit of batch.docs) {
        const { owner, lang, views, clicks, last } = visit.data()
        total++
        if (typeof owner === 'string' && (lang === 'ar' || lang === 'en')) (lang === 'ar' ? readers.ar : readers.en).add(owner)
        for (const key of new Set<string>(views)) if (isHomeItem(key)) byKey.get(key)!.views++
        for (const key of clicks) if (isHomeItem(key)) byKey.get(key)!.clicks++
        for (const key of new Set<string>(clicks)) if (isHomeItem(key)) byKey.get(key)!.clickedVisits++
        if (isHomeItem(last)) byKey.get(last)!.last++
      }
      after = batch.size === 500 ? batch.docs.at(-1) : undefined
    } while (after)
    await Promise.all(likedHomeItems.map(async key => {
      const snapshot = await getDocFromServer(doc(db, 'reactions', `${selected}:${key}`))
      byKey.get(key)!.likes = Number(snapshot.get('counts.heart')) || 0
    }))
    if (!active) return
    rows.value = next
    numbers.value = { total, ar: readers.ar.size, en: readers.en.size }
    status.value = 'ready'
  } catch (error) {
    if (!active) return
    status.value = (error as { code?: string }).code === 'permission-denied' ? 'denied' : 'error'
  }
}, { immediate: true })
</script>

<style scoped>
.engagement { font-family: "Inter", system-ui, sans-serif; }
ion-content { --background: var(--ion-color-light); }
.dashboard { max-width: 62rem; margin: auto; padding: 1rem; display: grid; gap: 1rem; }
.hero { padding: 1.4rem; border-radius: 1.15rem; color: white; background: linear-gradient(120deg, #393178, #226970); }
.hero h1 { margin: 0; font-size: clamp(1.5rem, 5vw, 2.2rem); }
.hero p { margin: .5rem 0 0; }
.panel { background: var(--ion-background-color, white); border: 1px solid var(--ion-color-light-shade); border-radius: .9rem; padding: 1rem; }
.controls, .ranking-head { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: .75rem; }
label { display: grid; gap: .3rem; font-weight: 600; }
input, select { min-height: 44px; border-radius: .55rem; border: 1px solid var(--ion-color-medium); background: var(--ion-background-color, white); color: inherit; padding: .45rem; font: inherit; }
.action { display: inline-block; padding: .8rem 1rem; border-radius: .6rem; background: #484089; color: white; font: inherit; text-decoration: none; cursor: pointer; }
.summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .55rem; }
.summary .panel { padding: .7rem; display: grid; gap: .2rem; }
.summary strong { font-size: clamp(1.15rem, 4vw, 1.8rem); }
.summary span, .note { font-size: .88rem; line-height: 1.5; }
.note { margin: .25rem 0; }
.table-scroll { overflow-x: auto; margin-block: .7rem; }
table { width: 100%; min-width: 34rem; border-collapse: collapse; text-align: start; }
th, td { padding: .55rem; border-bottom: 1px solid var(--ion-color-light-shade); text-align: end; }
th:first-child { text-align: start; }
</style>
