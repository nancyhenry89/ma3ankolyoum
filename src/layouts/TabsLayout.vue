<!-- src/layouts/TabsLayout.vue -->
<template>
    <ion-page>
      <ion-tabs>
        <ion-router-outlet />
  
        <ion-tab-bar :class="['mkTabBar', themeClass]" slot="bottom">
          <!-- Home -->
          <ion-tab-button
            tab="home"
            href="/tabs/home"
            class="mkTabBtn"
            :class="{ mkSelected: activeTab === 'home' }"
          >
            <ion-icon :icon="homeOutline" />
            <ion-label>{{ isArabic ? 'الرئيسية' : 'Home' }}</ion-label>
          </ion-tab-button>
  
          <!-- Bible -->
          <ion-tab-button
            tab="bible"
            href="/tabs/bible"
            class="mkTabBtn"
            :class="{ mkSelected: activeTab === 'bible' }"
          >
            <ion-icon :icon="libraryOutline" />
            <ion-label>{{ isArabic ? 'كتاب مقدس' : 'Bible' }}</ion-label>
          </ion-tab-button>
  
          <!-- Intros -->
          <ion-tab-button
            tab="intros"
            href="/tabs/bible-intros"
            class="mkTabBtn"
            :class="{ mkSelected: activeTab === 'intros' }"
          >
            <ion-icon :icon="bookOutline" />
            <ion-label>{{ isArabic ? 'مقدمات' : 'Intros' }}</ion-label>
          </ion-tab-button>
  
          <!-- Stories -->
          <ion-tab-button
            tab="stories"
            href="/tabs/bible-stories"
            class="mkTabBtn"
            :class="{ mkSelected: activeTab === 'stories' }"
          >
            <ion-icon :icon="filmOutline" />
            <ion-label>{{ isArabic ? 'حكايات' : 'Stories' }}</ion-label>
          </ion-tab-button>
  <!-- ✅ Books -->
<ion-tab-button
  tab="books"
  href="/tabs/books"
  class="mkTabBtn"
  :class="{ mkSelected: activeTab === 'books' }"
>
  <ion-icon :icon="albumsOutline" />
  <ion-label>{{ isArabic ? 'كتب' : 'Books' }}</ion-label>
</ion-tab-button>

          <ion-tab-button
            tab="noor-alalam"
            class="mkTabBtn noor-tab"
            href="/tabs/noor-alalam"
            :class="{ mkSelected: activeTab === 'noor' }"
          >
            <ion-icon :icon="tvOutline" />
            <ion-label>{{ isArabic ? 'نور العالم' : 'Noor Al Alam' }}</ion-label>
          </ion-tab-button>
  
          <button
            class="mkTabBtn more-tab"
            type="button"
            aria-haspopup="dialog"
            :aria-expanded="showMore"
            @click="openMoreSheet"
          >
            <ion-icon :icon="ellipsisHorizontalOutline" aria-hidden="true" />
            <ion-label>{{ isArabic ? 'أكتر' : 'More' }}</ion-label>
          </button>
        </ion-tab-bar>
      </ion-tabs>
  
      <ion-action-sheet
        :is-open="showMore"
        :header="isArabic ? 'أكتر' : 'More'"
        :buttons="moreButtons"
        @didDismiss="showMore = false"
      />
    </ion-page>
  </template>
  
  <script setup lang="ts">
  import {
    IonPage,
    IonTabs,
    IonRouterOutlet,
    IonTabBar,
    IonTabButton,
    IonIcon,
    IonLabel,
    IonActionSheet,
  } from '@ionic/vue'
  import {
    homeOutline,
    bookOutline,
    filmOutline,
    tvOutline,
    ellipsisHorizontalOutline,
    chatbubbleEllipsesOutline,
    informationCircleOutline,
    languageOutline,
    libraryOutline,
    albumsOutline,
  } from 'ionicons/icons'
  import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import { useAppLanguage } from '@/composables/useAppLanguage'
  
  const router = useRouter()
  const route = useRoute()
  const { language, selectLanguage } = useAppLanguage()
  const isArabic = computed(() => language.value === 'ar')

  // theme
  const themeClass = ref<'theme-dark' | 'theme-light'>(
    document.body.classList.contains('theme-dark') ? 'theme-dark' : 'theme-light'
  )
  function syncThemeFromBody() {
    themeClass.value = document.body.classList.contains('theme-dark') ? 'theme-dark' : 'theme-light'
  }
  let obs: MutationObserver | null = null
  
  onMounted(() => {
    syncThemeFromBody()
  
  
    obs = new MutationObserver(() => syncThemeFromBody())
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  })
  
  onBeforeUnmount(() => {
    obs?.disconnect()
    obs = null
  })
  
  // More sheet
  const showMore = ref(false)
  function openMoreSheet() {
    showMore.value = true
  }
  
  // ✅ active tab (stable + fixes bible prefix problem)
  const activeTab = computed<'home'|'bible'|'intros'|'stories'|'books'|'noor'|'more'>(() => {
    if (showMore.value) return 'more'

  const p = route.path || ''

  if (p === '/tabs/home' || p.startsWith('/tabs/home/')) return 'home'
  if (p === '/tabs/bible-intros' || p.startsWith('/tabs/bible-intros/')) return 'intros'
  if (p === '/tabs/bible-stories' || p.startsWith('/tabs/bible-stories/')) return 'stories'
  if (p === '/tabs/books' || p.startsWith('/tabs/books/')) return 'books'
  if (p === '/tabs/noor-alalam' || p.startsWith('/tabs/noor-alalam/')) return 'noor'
if (p.startsWith('/book/')) return 'books' // ✅ so reader pages still highlight Books tab

  // ✅ Bible root + chapter pages
  if (p === '/tabs/bible' || p.startsWith('/tabs/chapter/')) return 'bible'

  return 'home'
})

  
  // ActionSheet buttons
  const moreButtons = computed(() => {
    const go = (path: string) => router.push(path)
    const openModal = (modal: 'about') => {
      router.push({ path: route.path, query: { ...route.query, modal } })
    }
  
    return [
      {
        text: isArabic.value ? 'English' : 'العربية',
        icon: languageOutline,
        handler: () => { void selectLanguage(isArabic.value ? 'en' : 'ar') },
      },
      {
        text: isArabic.value ? 'كلمات قبطية' : 'Coptic words',
        icon: chatbubbleEllipsesOutline,
        handler: () => go('/coptic-words'),
      },
      {
        text: isArabic.value ? 'عن التطبيق' : 'About',
        icon: informationCircleOutline,
        handler: () => openModal('about'),
      },
      { text: isArabic.value ? 'إلغاء' : 'Cancel', role: 'cancel' },
    ]
  })
  </script>
  
  <style scoped>
  /* ===== Keep your good look (same tokens) ===== */
  .mkTabBar.theme-light{
    --mk-bg: rgba(255,255,255,0.92);
    --mk-text: #0b1f33;
    --mk-border: rgba(24,42,68,0.10);
    --mk-accent: #20b2aa;
  
    background: var(--mk-bg);
    border-top: 1px solid var(--mk-border);
  }
  .mkTabBar.theme-dark{
    --mk-bg: rgba(0,0,0,0.35);
    --mk-text: #f5f7fa;
    --mk-border: rgba(255,255,255,0.12);
    --mk-accent: #28d6cc;
  
    background: var(--mk-bg);
    border-top: 1px solid var(--mk-border);
  }
  
  .mkTabBar{
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  
    /* ✅ TabBar height ثابت (يمنع قص label) */
    height: calc(58px + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
  
    /* ✅ kill ionic blue */
    --color: color-mix(in srgb, var(--mk-text) 70%, transparent);
    --color-selected: var(--mk-accent);
  }
  
  .more-tab {
    display: flex;
    flex: 1 1 0%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-width: 0;
    max-width: 168px;
    height: 58px;
    padding: 8px 0;
    background: transparent;
    color: var(--color);
    cursor: pointer;
  }

  .more-tab ion-icon {
    font-size: 22px;
  }

  .more-tab ion-label {
    font-size: 11px;
    font-weight: 900;
    line-height: 1.15;
  }

  .more-tab[aria-expanded="true"] { color: var(--mk-accent); }
  .more-tab:focus-visible { outline: 2px solid var(--mk-accent); outline-offset: -3px; }

  /* =========================
     Stop any flash/jump + freeze layout
  ========================= */
  .mkTabBar :deep(ion-tab-button){
    /* base colors */
    --color: color-mix(in srgb, var(--mk-text) 65%, transparent);
    --color-selected: var(--mk-accent);
  
    /* ✅ no activated bg / no ripple */
    --background: transparent !important;
    --background-focused: transparent !important;
    --background-hover: transparent !important;
    --background-activated: transparent !important;
    --ripple-color: transparent !important;
  
    margin: 0 !important;
    padding: 0 !important;
  }
  
  /* ✅ freeze the actual clickable area */
  .mkTabBar :deep(ion-tab-button::part(native)){
    background: transparent !important;
    -webkit-tap-highlight-color: transparent;
  
    min-height: 58px !important;
    height: 58px !important;
  
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
  
    gap: 3px !important;
    padding: 8px 0 !important;
  
    transform: none !important;
    transition: color 140ms ease !important;
  }
  
  /* ✅ icon fixed size */
  .mkTabBar :deep(ion-tab-button ion-icon){
    font-size: 22px !important;
    width: 22px !important;
    height: 22px !important;
    flex: 0 0 22px !important;
    margin: 0 !important;
    padding: 0 !important;
    transform: none !important;
  }
  
  /* ✅ label fixed size + no clipping */
  .mkTabBar :deep(ion-tab-button ion-label){
    font-size: 11px !important;
    font-weight: 900 !important;
    line-height: 1.15 !important;
  
    margin: 0 !important;
    padding: 0 !important;
  
    display: block !important;
    white-space: nowrap !important;
    overflow: visible !important;
  
    transform: none !important;
    opacity: 1 !important;
  }
  .mkTabBar :deep(.noor-tab ion-label) {
    max-width: 100%;
    text-align: center;
    white-space: normal !important;
  }
  
  /* =========================
     ✅ Disable Ionic automatic "tab-selected" coloring
  ========================= */
  .mkTabBar :deep(ion-tab-button.tab-selected){
    --color: color-mix(in srgb, var(--mk-text) 65%, transparent) !important;
    --color-selected: color-mix(in srgb, var(--mk-text) 65%, transparent) !important;
  }
  .mkTabBar :deep(ion-tab-button.tab-selected ion-icon),
  .mkTabBar :deep(ion-tab-button.tab-selected ion-label){
    color: color-mix(in srgb, var(--mk-text) 65%, transparent) !important;
  }
  
  /* =========================
     ✅ Our ONLY selected state (mkSelected)
  ========================= */
  .mkTabBar :deep(ion-tab-button.mkSelected){
    --color: var(--mk-accent) !important;
    --color-selected: var(--mk-accent) !important;
  }
  .mkTabBar :deep(ion-tab-button.mkSelected) ion-icon,
  .mkTabBar :deep(ion-tab-button.mkSelected) ion-label{
    color: var(--mk-accent) !important;
  }
  
  /* ===== Dark mode fallback selectors ===== */
  :global(html.ion-palette-dark) .mkTabBar,
  :global(html.dark) .mkTabBar,
  :global(body.dark) .mkTabBar,
  :global(ion-app.ion-palette-dark) .mkTabBar,
  :global(ion-app.dark) .mkTabBar{
    --mk-bg: rgba(0,0,0,0.35);
    --mk-text: #f5f7fa;
    --mk-border: rgba(255,255,255,0.12);
    --mk-accent: #28d6cc;
  
    background: var(--mk-bg);
    border-top: 1px solid var(--mk-border);
  }
  </style>
