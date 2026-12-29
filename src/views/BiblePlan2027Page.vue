<template>
  <ion-page class="bible-plan" :lang="language" :dir="arabic ? 'rtl' : 'ltr'">
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/home" :text="arabic ? 'رجوع' : 'Back'" />
        </ion-buttons>
        <ion-title>{{ arabic ? 'خطة القراءة' : 'Reading plan' }}</ion-title>
        <ion-buttons slot="end">
          <LanguageSwitch :current-language="language" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main class="plan-wrap">
        <header class="plan-hero">
          <ion-icon :icon="bookOutline" aria-hidden="true" />
          <div>
            <h1>{{ arabic ? 'الكتاب المقدس ٢٠٢٧' : '2027 Bible Reading Plan' }}</h1>
            <p>{{ arabic ? 'إصحاح واحد كل يوم' : 'One chapter each day' }}</p>
          </div>
        </header>

        <nav class="plan-months" :aria-label="arabic ? 'اختر شهرًا' : 'Choose a month'">
          <button
            v-for="(date, index) in biblePlanMonths"
            :key="index"
            type="button"
            :aria-pressed="month === index"
            @click="month = index"
          >
            {{ format.month.format(date) }}
          </button>
        </nav>

        <section aria-labelledby="plan-month-title">
          <h2 id="plan-month-title" aria-live="polite">{{ format.month.format(biblePlanMonths[month]) }}</h2>
          <ol class="plan-days">
            <li v-for="reading in days" :key="reading.iso">
              <RouterLink
                class="plan-day"
                :aria-current="reading.iso === today ? 'date' : undefined"
                :to="{
                  name: 'Chapter',
                  params: { bookKey: reading.bookKey, chapter: reading.chapter },
                  query: { d: reading.iso, lang: language },
                }"
              >
                <time :datetime="reading.iso">
                  <strong>{{ format.number.format(reading.date.getUTCDate()) }}</strong>
                  <span>{{ format.weekday.format(reading.date) }}</span>
                </time>
                <span class="plan-chapter">
                  <strong>{{ arabic ? reading.nameAr : reading.nameEn }}</strong>
                  <span>{{ arabic ? 'إصحاح' : 'Chapter' }} {{ format.number.format(reading.chapter) }}</span>
                </span>
                <ion-icon :icon="arabic ? chevronBackOutline : chevronForwardOutline" :flip-rtl="false" aria-hidden="true" />
              </RouterLink>
            </li>
          </ol>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useAppLanguage } from '@/composables/useAppLanguage'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import { IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue'
import { bookOutline, chevronBackOutline, chevronForwardOutline } from 'ionicons/icons'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { biblePlanDays, biblePlanMonths, biblePlanYear } from '@/data/biblePlan2027'

const { language } = useAppLanguage()
const arabic = computed(() => language.value === 'ar')
const format = computed(() => {
  const locale = arabic.value ? 'ar-EG' : 'en'
  return {
    month: new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
    number: new Intl.NumberFormat(locale),
  }
})

const todayParts = new Intl.DateTimeFormat('en', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
}).formatToParts()
const todayYear = todayParts.find(part => part.type === 'year')?.value
const todayMonth = todayParts.find(part => part.type === 'month')?.value ?? '01'
const todayDay = todayParts.find(part => part.type === 'day')?.value
const today = [todayYear, todayMonth, todayDay].join('-')
const month = ref(todayYear === String(biblePlanYear) ? Number(todayMonth) - 1 : 0)
const days = computed(() => biblePlanDays.filter(reading => reading.date.getUTCMonth() === month.value))
</script>

<style scoped>
.bible-plan {
  --plan-surface: var(--ion-background-color, #fff);
  --plan-ink: var(--ion-text-color, #182848);
  --plan-muted: color-mix(in srgb, var(--plan-ink) 76%, var(--plan-surface));
  --plan-edge: color-mix(in srgb, var(--plan-surface) 83%, #6168a9);
  --plan-tint: color-mix(in srgb, var(--plan-surface) 90%, #6874bc);
  font-family: var(--mk-ui-font);
}
.bible-plan[lang="en"] { --mk-ui-font: "Inter", system-ui, sans-serif; }
ion-toolbar { --background: var(--plan-surface); --color: var(--plan-ink); }
ion-title { font-weight: 750; }
ion-content { --background: var(--plan-tint); --color: var(--plan-ink); }
.plan-wrap {
  width: min(100%, 46rem);
  margin-inline: auto;
  padding: 1rem clamp(0.75rem, 3vw, 1.5rem) calc(1.5rem + env(safe-area-inset-bottom));
}
.plan-hero {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: clamp(1rem, 5vw, 2.25rem);
  border-radius: 1.4rem;
  background: radial-gradient(ellipse at top right, #27869a88, transparent 60%),
    linear-gradient(115deg, #373075, #17415f 62%, #1b5961);
  color: #fff;
}
.plan-hero > ion-icon {
  flex: 0 0 auto;
  padding: 0.7rem;
  border: 1px solid #ffffff44;
  border-radius: 0.9rem;
  background: #ffffff1c;
  color: #ffe4a6;
  font-size: clamp(1.25rem, 5vw, 2rem);
}
.plan-hero h1 { margin: 0; font-size: clamp(1.35rem, 5vw, 2.15rem); font-weight: 800; line-height: 1.45; }
.plan-hero p { margin: 0.25rem 0 0; color: #edf7fb; font-size: 1rem; }
.plan-months {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
  margin-block: 1rem 1.25rem;
  padding: 0.5rem;
  border: 1px solid var(--plan-edge);
  border-radius: 1.15rem;
  background: var(--plan-surface);
}
.plan-months button {
  min-height: 44px;
  padding: 0.35rem 0.15rem;
  border-radius: 0.75rem;
  background: var(--plan-tint);
  color: var(--plan-ink);
  font: 700 clamp(0.85rem, 3.5vw, 1rem)/1.45 var(--mk-ui-font);
  cursor: pointer;
}
.plan-months button[aria-pressed="true"] { background: #453784; color: #fff; }
@media (min-width: 560px) {
  .plan-months { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
h2 { margin: 0 0 0.65rem; font-size: 1.35rem; font-weight: 800; }
.plan-days { display: grid; gap: 0.48rem; margin: 0; padding: 0; list-style: none; }
.plan-day {
  display: grid;
  grid-template-columns: minmax(3.6rem, auto) minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(0.65rem, 4vw, 1.2rem);
  padding: 0.55rem 0.8rem;
  border: 1px solid var(--plan-edge);
  border-radius: 1rem;
  background: var(--plan-surface);
  color: var(--plan-ink);
  text-decoration: none;
}
.plan-day:hover { border-color: #8073bc; }
.plan-day[aria-current="date"] { border-color: #4d63a9; box-shadow: inset 0 0 0 1px #4d63a9; }
.plan-day time, .plan-chapter { display: grid; gap: 0.05rem; line-height: 1.4; }
.plan-day time {
  min-width: 3.6rem;
  padding: 0.4rem;
  border-radius: 0.7rem;
  background: var(--plan-tint);
  text-align: center;
}
.plan-day time strong { font-size: 1.2rem; font-weight: 800; }
.plan-day time span, .plan-chapter > span { color: var(--plan-muted); font-size: 0.82rem; }
.plan-chapter strong { font-size: 1.12rem; font-weight: 750; }
.plan-day > ion-icon { color: var(--plan-muted); font-size: 1.1rem; }
.plan-day:focus-visible, .plan-months button:focus-visible { outline: 2px solid #8073bc; outline-offset: 2px; }
</style>
