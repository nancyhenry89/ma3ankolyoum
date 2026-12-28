<template>
    <ion-page :dir="language === 'en' ? 'ltr' : 'rtl'" :lang="language">
      <ion-header :translucent="true">
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-back-button default-href="/"></ion-back-button>
          </ion-buttons>
          <ion-title>{{ language === 'en' ? 'Agpeya audio' : 'صوت الأجبية' }}</ion-title>
        </ion-toolbar>
      </ion-header>
  
      <ion-content class="ion-padding">
        <div class="card">
          <div class="date">{{ dateISO }}</div>
  
          <div v-if="loading" class="hint">{{ language === 'en' ? 'Loading…' : 'جاري تحميل البيانات...' }}</div>
          <div v-else-if="!rowFound" class="hint">{{ language === 'en' ? 'No audio for this day.' : 'لا يوجد بيانات لهذا اليوم.' }}</div>
  
          <div v-else class="list">
            <div v-for="p in prayers" :key="p.key" class="item" :class="{ off: !p.src }">
              <div class="title">{{ p.title }}</div>
  
              <div v-if="p.src" class="playerWrap">
                <audio
  controls
  preload="none"
  :src="p.src"
  style="width:100%"
  @play="onAudioPlay"
/>

                <div class="file" v-if="p.fileName">{{ p.fileName }}</div>
              </div>
  
              <div v-else class="unavailable">{{ language === 'en' ? 'Unavailable' : 'غير متاح' }}</div>
            </div>
          </div>
        </div>
      </ion-content>
    </ion-page>
  </template>
  
  <script setup lang="ts">
  import {
    IonPage, IonHeader, IonToolbar, IonTitle,
    IonButtons, IonBackButton, IonContent
  } from '@ionic/vue'
  import { computed, ref, watch } from 'vue'
  import { useRoute } from 'vue-router'
  import Papa from 'papaparse'
  import { getDailySource } from '@/config/dailySources'
  
  const route = useRoute()
  
  const dateISO = computed(() => String(route.params.date || '').substring(0, 10))
  
  const language = computed(() => (route.query.lang ?? localStorage.getItem('mk_lang')) === 'en' ? 'en' : 'ar')

  const loading = ref(true)
  const rowFound = ref(false)
  const dayRow = ref<Record<string, any> | null>(null)
    const audioFiles = import.meta.glob('/src/**/*.mp3', {
  eager: true,
  as: 'url'
}) as Record<string, string>

const audioMap: Record<string, string> = {}
for (const [path, url] of Object.entries(audioFiles)) {
  const name = path.split('/').pop() || ''
  if (name) audioMap[name] = url
}

function toAudioUrl(cell: any): string {
  const v = String(cell ?? '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  return audioMap[v] || ''
}
function onAudioPlay(e: Event) {
  const current = e.target as HTMLAudioElement
  const audios = document.querySelectorAll('audio')

  audios.forEach(a => {
    if (a !== current) {
      a.pause()
    }
  })
}


  function normalizeKeys(row: any) {
    const out: Record<string, any> = {}
    Object.keys(row || {}).forEach(k => {
      const nk = String(k).trim().toLowerCase().replace(/\s+/g, '_')
      out[nk] = row[k]
    })
    return out
  }
  

  
  function fileNameFromUrl(u: string) {
    try {
      const url = new URL(u)
      return decodeURIComponent(url.pathname.split('/').pop() || '')
    } catch {
      return ''
    }
  }
  
  const PRAYERS = [
    { key: 'baker', ar: 'صلاة باكر', en: 'Morning Prayer' },
    { key: 'third', ar: 'صلاة الساعة الثالثة', en: 'Third Hour' },
    { key: 'sixth', ar: 'صلاة الساعة السادسة', en: 'Sixth Hour' },
    { key: 'ninth', ar: 'صلاة الساعة التاسعة', en: 'Ninth Hour' },
    { key: 'sunset', ar: 'صلاة الغروب', en: 'Vespers' },
    { key: 'sleep', ar: 'صلاة النوم', en: 'Compline' },
  ] as const
  
  const prayers = computed(() => {
    const row = dayRow.value
    if (!row) return []
    return PRAYERS.map(p => {
      const src = toAudioUrl(row[p.key] || row[`agbia_${p.key}`])
      return {
        key: p.key,
        title: p[language.value],
        src,
        fileName: src ? fileNameFromUrl(src) : ''
      }
    })
  })
  
  watch([dateISO, language], async ([date, lang], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    rowFound.value = false
    dayRow.value = null

    try {
      const url = getDailySource(date, lang)
      if (!url) return
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) throw new Error(`Agpeya content unavailable: ${response.status}`)
      const csv = await response.text()
      if (controller.signal.aborted) return
      const { data } = Papa.parse(csv, { header: true, skipEmptyLines: true })
      const row = data.map(normalizeKeys).find(item => String(item.date_iso ?? '').trim().slice(0, 10) === date)
      dayRow.value = row ?? null
      rowFound.value = !!row
    } catch (error) {
      if (!controller.signal.aborted) console.error(error)
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, { immediate: true })
  </script>
  
  <style scoped>
    /* ===== Base ===== */
    ion-page {
      font-family: "Noto Naskh Arabic", system-ui, sans-serif;
      background: #f4f7fb;
      color: #0b1f33;
    }
    
    /* Card container */
    .card{
      border-radius: 18px;
      padding: 18px;
      background: #ffffff;
      border: 1px solid rgba(24,42,68,0.10);
      box-shadow: 0 8px 18px rgba(10,20,30,0.07);
      font-family:"Noto Kufi Arabic", system-ui, sans-serif;

    }
    
    /* Date */
    .date{
      font-weight: 900;
      font-size: 18px;
      margin-bottom: 14px;
      text-align: center;
      color: #182a44;
    }
    
    /* Hints */
    .hint{
      margin-top: 12px;
      font-size: 14px;
      text-align: center;
      opacity: 0.8;
    }
    
    /* List */
    .list{
      display: grid;
      gap: 12px;
      margin-top: 12px;
    }
    
    /* Item */
    .item{
      border-radius: 14px;
      padding: 14px;
      background: rgba(32,178,170,0.06); /* قريب من mk-soft */
      border: 1px solid rgba(32,178,170,0.25);
      font-family:"Noto Kufi Arabic", system-ui, sans-serif;

    }
    
    /* Title */
    .title{
      font-weight: 900;
      font-size: 16px;
      margin-bottom: 10px;
      text-align: center;
      color: #182a44;
      font-family:"Noto Kufi Arabic", system-ui, sans-serif;

    }
    
    /* Audio */
    .playerWrap{
      margin-top: 6px;
    }
    
    /* File name */
    .file{
      margin-top: 6px;
      font-size: 12px;
      opacity: 0.7;
      text-align: center;
      display: none;
    }
    
    /* Unavailable */
    .item.off{
      background: rgba(0,0,0,0.03);
      border-color: rgba(0,0,0,0.12);
    }
    .unavailable{
      text-align: center;
      font-size: 13px;
      padding: 10px 0;
    }
    
    /* Audio element */
    audio{
      width: 100%;
    }
    
    /* RTL polish */
    .title,
    .unavailable,
    .file{
      direction: rtl;
    }
    </style>
    