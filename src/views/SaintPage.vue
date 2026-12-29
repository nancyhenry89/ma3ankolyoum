<template>
    <ion-page :class="['saintPage', themeClass]" :dir="arabic ? 'rtl' : 'ltr'" :lang="language">
      <ion-header :translucent="true">
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-back-button default-href="/"></ion-back-button>
          </ion-buttons>
          <ion-title>{{ saintName || (arabic ? 'السنكسار' : 'Synaxarium') }}</ion-title>
        </ion-toolbar>
      </ion-header>
  
      <ion-content :fullscreen="true" class="content">
        <div class="bg"></div>
  
        <div class="wrap">
  <div class="pageTitle">{{ saintName }}</div>

  <!-- Loading -->
  <div class="card bigCard" v-if="isLoading">
    <div class="skeleton-line"></div>
    <div class="skeleton-line"></div>
    <div class="skeleton-line short"></div>
  </div>

  <!-- Story -->
  <div class="card bigCard" v-else-if="saintStoryHtml">
    <div class="text alignRight" v-html="saintStoryHtml"></div>
  </div>

  <!-- Error or No data -->
  <div class="hint" v-else>
    {{ errorMsg || (arabic ? 'لا توجد قصة متاحة لهذا اليوم.' : 'No saint story for this day.') }}
  </div>

  <div class="space"></div>
</div>

      </ion-content>
    </ion-page>
  </template>
  <script setup lang="ts">
    import {
      IonContent,
      IonPage,
      IonHeader,
      IonToolbar,
      IonTitle,
      IonButtons,
      IonBackButton
    } from '@ionic/vue'
    import { onMounted, ref, computed, watch } from 'vue'
    import { useRoute } from 'vue-router'
    import Papa from 'papaparse'
    import DOMPurify from 'dompurify'
    import { getDailySource } from '@/config/dailySources'
    import { readDayCache, writeDayCache } from '@/utils/dayCache'
    
    const route = useRoute()
    const language = computed(() => route.query.lang === 'en' ? 'en' : 'ar')
    const arabic = computed(() => language.value === 'ar')
    const dateISO = computed(() => String(route.params.dateISO ?? '').slice(0, 10))

    
    // ===== Theme + Font scale =====
    type ThemeMode = 'light' | 'dark'
    const theme = ref<ThemeMode>((localStorage.getItem('mk_theme') as ThemeMode) || 'light')
    const fontScale = ref<number>(Number(localStorage.getItem('mk_fontScale') || '1'))
    const themeClass = computed(() => (theme.value === 'dark' ? 'theme-dark' : 'theme-light'))
    
    function applyPrefs() {
      document.documentElement.style.setProperty('--mk-fontScale', String(fontScale.value))
      document.documentElement.setAttribute('data-mk-theme', theme.value)
    }
    
    // ===== state =====
    const saintName = ref('')
    const saintStory = ref('')
    const saintStoryHtml = computed(() => DOMPurify.sanitize(saintStory.value, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote'],
      ALLOWED_ATTR: [],
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
    }).trim())
    const isLoading = ref(true)
    const errorMsg = ref('')
    
    // ===== helpers =====
    function normalizeKeys(row: any) {
      const out: Record<string, any> = {}
      Object.keys(row || {}).forEach(k => {
        const nk = String(k).trim().toLowerCase().replace(/\s+/g, '_')
        out[nk] = row[k]
      })
      return out
    }
    function pick(row: any, ...keys: string[]) {
      for (const k of keys) {
        const kk = k.trim().toLowerCase().replace(/\s+/g, '_')
        if (row[kk] !== undefined && row[kk] !== null && String(row[kk]).trim() !== '') {
          return row[kk]
        }
      }
      return ''
    }
    
    onMounted(applyPrefs)

    watch([dateISO, language], async ([date, lang], _, onCleanup) => {
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      const scope = lang === 'ar' && date.startsWith('2026-') ? undefined : `saint:${lang}`
      const cached = readDayCache(date, `home:${lang}`) ?? readDayCache(date, scope)
      const url = getDailySource(date, lang)
      saintName.value = cached?.saint ?? ''
      saintStory.value = cached?.saintStory ?? ''
      errorMsg.value = ''
      isLoading.value = !!url && !saintName.value && !saintStory.value
      if (!url) return

      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) throw new Error(`Synaxarium unavailable: ${response.status}`)
        const { data } = Papa.parse(await response.text(), { header: true, skipEmptyLines: true })
        if (controller.signal.aborted) return
        const row = data.map(normalizeKeys).find(item => String(item.date_iso ?? '').trim().slice(0, 10) === date)
        if (!row) return
        saintName.value = pick(row, 'saint')
        saintStory.value = pick(row, 'saint_story', 'saintstory', 'synaxarium', 'synaxarion')
        writeDayCache(date, { dateISO: date, saint: saintName.value, saintStory: saintStory.value }, scope)
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error(error)
          errorMsg.value = lang === 'ar'
            ? 'تعذّر تحميل السنكسار. تأكّد من الاتصال بالإنترنت.'
            : 'Unable to load the Synaxarium. Check your internet connection.'
        }
      } finally {
        if (!controller.signal.aborted) isLoading.value = false
      }
    }, { immediate: true })
    </script>
    
  <style scoped>
  /* نفس variables بتاعة Home */
  .saintPage.theme-light{
    --mk-bg1:#f4f7fb; --mk-bg2:#ffffff;
    --mk-text:#0b1f33; --mk-card:#ffffff;
    --mk-accent:#20b2aa; --mk-dark:#182a44; --mk-danger:#d64545;
    --mk-border:rgba(24,42,68,0.10);
    --mk-shadow:0 8px 18px rgba(10,20,30,0.07);
    --mk-shadow-strong:0 14px 28px rgba(10,20,30,0.10);
    --mk-soft:rgba(32,178,170,0.12);
    --mk-soft-border:rgba(32,178,170,0.28);
  }
  .saintPage.theme-dark{
    --mk-bg1:#060b12; --mk-bg2:#0b1220;
    --mk-text:#f5f7fa; --mk-card:rgba(255,255,255,0.08);
    --mk-accent:#28d6cc; --mk-dark:#0f1b2f; --mk-danger:#ff7a7a;
    --mk-border:rgba(255,255,255,0.14);
    --mk-shadow:0 14px 28px rgba(0,0,0,0.45);
    --mk-shadow-strong:0 18px 34px rgba(0,0,0,0.60);
    --mk-soft:rgba(40,214,204,0.20);
    --mk-soft-border:rgba(40,214,204,0.35);
  }
  
  .content { color: var(--mk-text); }
  
  .bg{
    position: fixed; inset:0;
    background:
      radial-gradient(1200px 600px at 20% -10%, rgba(32,178,170,0.22), transparent 60%),
      radial-gradient(900px 500px at 90% 0%, rgba(24,42,68,0.18), transparent 55%),
      linear-gradient(to bottom, var(--mk-bg1), var(--mk-bg2));
    z-index:0;
  }
  
  .wrap{
    position: relative; z-index:1;
    padding: calc(env(safe-area-inset-top) + 22px) 16px 0;
    max-width: 720px; margin: 0 auto;
    transform: scale(var(--mk-fontScale, 1));
    transform-origin: top center;
  }
  
  .pageTitle{
    text-align:center;
    font-family:var(--mk-ui-font);
    font-size: 15px;
    font-weight: 900;
    margin: 10px 0 14px;
    color: var(--mk-text);
  }
  
  .card{
    background: var(--mk-card);
    border-radius: 18px;
    border: 1px solid var(--mk-border);
    box-shadow: var(--mk-shadow);
    padding: 20px 18px;
  }
  
  .saintPage.theme-dark .card{ background: rgba(255,255,255,0.06); }
  
  .bigCard{ margin: 12px 0;}
  
  .text{
    font-family:var(--mk-ui-font);
    font-size: 21px;
    line-height: 2;
    color: var(--mk-text);
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .text :deep(p) { margin: 0 0 .7em; }
  .text :deep(:last-child) { margin-block-end: 0; }
  .text :deep(h2), .text :deep(h3) { margin-block: .5em .25em; font-weight: 750; }
  .text :deep(blockquote) { margin-inline: 0; padding-inline-start: .75em; border-inline-start: 2px solid var(--mk-accent); }
  .alignRight{ text-align:start; }
  
  .hint{
    margin-top: 12px;
    font-size: 14px;
    opacity: 0.8;
    text-align: center;
  }
  .space{ height: 24px; }
  .skeleton-line{
  height: 14px;
  border-radius: 10px;
  margin: 10px 0;
  animation: sk 1.2s infinite;
  background: linear-gradient(90deg, rgba(255,255,255,0.08), rgba(255,255,255,0.22), rgba(255,255,255,0.08));
}
.saintPage.theme-light .skeleton-line{
  background: linear-gradient(90deg, rgba(0,0,0,0.06), rgba(0,0,0,0.10), rgba(0,0,0,0.06));
}
.skeleton-line.short{ width: 60%; }

@keyframes sk{
  0%{ filter: brightness(1); }
  50%{ filter: brightness(1.25); }
  100%{ filter: brightness(1); }
}

  </style>
