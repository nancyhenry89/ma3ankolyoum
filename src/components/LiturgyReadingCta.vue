<template>
  <ReadingSummaryCard
    class="liturgy-cta"
    v-bind="$attrs"
    :label="tr('إنجيل القداس', 'Liturgy Gospel')"
    :dir="dir"
    liturgy
    @click="openReadings"
  >
    <template #icon><ion-icon :icon="bookOutline" /></template>
    <template v-if="gospelReference" #detail>
      <bdi
        v-for="(part, index) in referenceParts(gospelReference)"
        :key="index"
        :dir="part.dir"
        class="reference-part"
      >{{ part.text }}</bdi>
    </template>
  </ReadingSummaryCard>

    <ion-modal :is-open="open" @didDismiss="closeReadings()" class="liturgy-modal">
      <ion-header :dir="dir">
        <ion-toolbar>
          <ion-title>{{ tr('قراءات اليوم', 'Daily readings') }}</ion-title>
          <ion-buttons slot="end">
            <LanguageSwitch :current-language="language" />
            <ion-button @click="open = false">{{ tr('إغلاق', 'Close') }}</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content :dir="dir">
        <div class="readings ion-padding" :lang="language">
          <DailyDateNavigation
            class="liturgy-date-navigation"
            :language="language"
            :date-iso="selectedDate"
            :label="gregorianDate"
            :secondary="copticDateLabel"
            :previous-disabled="selectedDate <= minDate"
            :next-disabled="selectedDate >= maxDate"
            :show-today="today >= minDate && selectedDate !== today"
            selectable
            @previous="shiftDay(-1)"
            @next="shiftDay(1)"
            @pick="datePickerOpen = true"
            @today="goToToday"
          />

          <p v-if="loading" role="status">{{ tr('جاري تحميل القراءات…', 'Loading readings…') }}</p>

          <template v-else-if="loadError">
            <p role="status">{{ tr('تعذّر تحميل القراءات.', 'Unable to load the readings.') }}</p>
            <ion-button fill="outline" @click="retryCount++">
              {{ tr('أعد المحاولة', 'Try again') }}
            </ion-button>
          </template>

          <p v-else-if="!readings" role="status">
            {{ tr('قراءات هذا التاريخ غير متاحة حاليًا.', 'Readings for this date are unavailable.') }}
          </p>

          <template v-else>
            <section
              v-for="section in sections"
              :key="section.key"
              class="reading-section"
            >
              <h2>{{ section.title }}</h2>

              <p v-if="!readings[section.key].length">
                {{ tr('لا توجد قراءة مسجّلة لهذا التاريخ.', 'No reading has been recorded for this date.') }}
              </p>

              <article
                v-for="(passage, passageIndex) in readings[section.key]"
                :key="passageIndex"
                class="passage"
              >
                <h3><bdi
          v-for="(part, index) in referenceParts(passage.reference)"
          :key="index"
          :dir="part.dir"
          class="reference-part"
        >{{ part.text }}</bdi></h3>

                <p v-if="passage.incomplete" role="status">
                  {{ passage.verses.length
                    ? tr('بعض آيات القراءة غير متاحة حاليًا.', 'Some verses are unavailable.')
                    : tr('نص القراءة غير متاح حاليًا.', 'The text for this reading is unavailable.') }}
                </p>

                <div
                  v-for="(verse, verseIndex) in passage.verses"
                  :key="verseIndex"
                  class="verse"
                >
                  <button
                    type="button"
                    class="verse-button"
                    :aria-expanded="activeVerse === verse"
                    @click="toggleVerse(verse)"
                  >
                    <span class="verse-number">{{ verse.number }}</span>
                    <span class="verse-text">{{ verse.text }}</span>
                    <ion-icon
                      :icon="activeVerse === verse
                        ? chevronUpOutline
                        : chevronDownOutline"
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    v-if="activeVerse === verse"
                    class="tafsir"
                    aria-live="polite"
                  >
                    {{ tafsirText }}
                  </div>
                </div>
              </article>
            </section>
          </template>
        </div>
      </ion-content>
    </ion-modal>
  <ion-modal
    class="liturgy-calendar-modal"
    :is-open="datePickerOpen"
    @didPresent="fixCalendarChevrons"
    @didDismiss="closeCalendar"
  >
    <ion-header :dir="dir">
      <ion-toolbar>
        <ion-title>{{ tr('اختيار تاريخ القراءة', 'Choose reading date') }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="datePickerOpen = false">{{ tr('إغلاق', 'Close') }}</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding" :dir="dir">
      <ion-datetime
        ref="calendar"
        presentation="date"
        locale="en-US"
        :dir="dir"
        :value="selectedDate"
        :min="minDate"
        :max="maxDate"
        @ionChange="changeDate"
      />
    </ion-content>
  </ion-modal>
</template>

<script setup lang="ts">
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import DailyDateNavigation from '@/components/DailyDateNavigation.vue'
import ReadingSummaryCard from '@/components/home/2027/ReadingSummaryCard.vue'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import {
  bookOutline,
  chevronDownOutline,
  chevronUpOutline,
} from 'ionicons/icons'
import { getDailyDates } from '@/services/dailyDates'
import {
  getLiturgyReading,
  loadLiturgyPassages,
  type LiturgyPassage,
  type LiturgyVerse,
} from '@/services/liturgyReadings'
import { getVerseTafsir } from '@/services/bibleTafsir'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  dateIso?: string
  homeCopticDate?: string
  english?: boolean
}>()

const language = computed(() => props.english ? 'en' as const : 'ar' as const)
const dir = computed(() => props.english ? 'ltr' : 'rtl')
const tr = (ar: string, en: string) => props.english ? en : ar
const sections = computed(() => [
  { key: 'mazmour', title: tr('مزمور القداس', 'Liturgy Psalm') },
  { key: 'bible', title: tr('إنجيل القداس', 'Liturgy Gospel') },
] as const)

type Readings = Record<(typeof sections.value)[number]['key'], LiturgyPassage[]>

function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${now.getFullYear()}-${month}-${day}`
}

const minDate = '2027-01-01'
const maxDate = '2100-12-31'
const today = ref(todayIso())
const entryDate = computed(() => {
  const date = props.dateIso || today.value
  return date >= minDate ? date : minDate
})
const selectedDate = ref(entryDate.value)
const open = ref(false)
const gospelReference = ref('')

const readings = shallowRef<Readings | null>(null)
const loading = ref(false)
const loadError = ref(false)
const retryCount = ref(0)

const activeVerse = shallowRef<LiturgyVerse | null>(null)
const tafsirText = ref('')
let tafsirRequest = 0

const dateForDisplay = computed(
  () => new Date(`${selectedDate.value}T12:00:00Z`),
)

const gregorianFormatter = computed(() => new Intl.DateTimeFormat(props.english ? 'en-GB' : 'ar-EG-u-ca-gregory', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}))

const gregorianDate = computed(
  () => gregorianFormatter.value.format(dateForDisplay.value),
)

const datePickerOpen = ref(false)
const calendar = ref<{ $el: HTMLIonDatetimeElement } | null>(null)
let calendarObserver: MutationObserver | undefined

async function fixCalendarChevrons() {
  calendarObserver?.disconnect()
  const picker = calendar.value?.$el
  await picker?.componentOnReady?.()
  const root = picker?.shadowRoot
  if (!datePickerOpen.value || !root) return

  function applyDirection() {
    // The app's RTL ancestor can mirror the month icons inside Ionic's shadow DOM.
    root?.querySelectorAll<HTMLIonIconElement>('.calendar-next-prev ion-icon')
      .forEach(icon => { icon.flipRtl = false })
  }

  applyDirection()
  calendarObserver = new MutationObserver(applyDirection)
  calendarObserver.observe(root, { childList: true, subtree: true })
}

function closeCalendar() {
  calendarObserver?.disconnect()
  calendarObserver = undefined
  datePickerOpen.value = false
}

onBeforeUnmount(() => calendarObserver?.disconnect())
const sheetCopticDate = ref('')
const copticLoading = ref(false)

const copticDate = computed(() => {
  if (selectedDate.value === props.dateIso && props.homeCopticDate) {
    return props.homeCopticDate
  }

  return sheetCopticDate.value
})
const copticDateLabel = computed(() => copticDate.value || (
  copticLoading.value
    ? tr('جارٍ تحميل التاريخ القبطي…', 'Loading Coptic date…')
    : tr('غير متاح', 'Unavailable')
))

watch([open, selectedDate, language], async ([visible, dateIso, lang], _, onCleanup) => {
  sheetCopticDate.value = ''
  copticLoading.value = false
  if (!visible) return
  if (dateIso === props.dateIso && props.homeCopticDate) return

  let current = true
  onCleanup(() => { current = false })
  copticLoading.value = true

  try {
    const dates = await getDailyDates(dateIso, lang)
    if (current) sheetCopticDate.value = dates?.coptic ?? ''
  } catch (error) {
    console.warn('Could not load the Coptic date from the Home sheet', error)
  } finally {
    if (current) copticLoading.value = false
  }
})

function referenceParts(reference: string) {
  if (props.english) return [{ text: reference, dir: 'ltr' }]
  return reference
    .split(/(\d+\s*:\s*\d+(?:\s*[–—-]\s*(?:\d+\s*:\s*)?\d+)?)/g)
    .filter(Boolean)
    .map(text => {
      if (!/^\d+\s*:/.test(text)) return { text, dir: 'rtl' as const }

      return {
        text: text.replace(/\s*:\s*/g, ' : ').replace(/\s*[–—-]\s*/g, ' – '),
        dir: 'rtl' as const,
      }
    })
}

function shiftDay(offset: number) {
  const day = new Date(`${selectedDate.value}T12:00:00Z`)
  day.setUTCDate(day.getUTCDate() + offset)
  const next = day.toISOString().slice(0, 10)
  if (next >= minDate && next <= maxDate) selectedDate.value = next
}

function goToToday() {
  today.value = todayIso()
  selectedDate.value = today.value
}

watch([entryDate, language], async ([dateIso, lang], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  gospelReference.value = ''

  try {
    const day = await getLiturgyReading(dateIso, lang)
    if (current) gospelReference.value = day?.gospelReference ?? ''
  } catch {
    // The button stays available so the reader can retry or pick a date.
  }
}, { immediate: true })

function openReadings() {
  today.value = todayIso()
  selectedDate.value = entryDate.value
  open.value = true
}

function closeReadings() {
  closeCalendar()
  open.value = false
}

function changeDate(event: CustomEvent<{ value?: string | string[] | null }>) {
  const { value } = event.detail
  if (typeof value !== 'string') return

  const dateIso = value.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || dateIso < minDate || dateIso > maxDate) return

  selectedDate.value = dateIso
  datePickerOpen.value = false
}

watch([open, selectedDate, retryCount, language], async ([visible, dateIso, , lang], _, onCleanup) => {
  activeVerse.value = null
  tafsirRequest++

  if (!visible) return

  let current = true
  onCleanup(() => { current = false })

  loading.value = true
  loadError.value = false
  readings.value = null

  try {
    const day = await getLiturgyReading(dateIso, lang)
    if (!current) return

    if (dateIso === entryDate.value) {
      gospelReference.value = day?.gospelReference ?? ''
    }
    if (!day) return

    const [mazmour, bible] = await Promise.all([
      loadLiturgyPassages(day.mazmour, lang),
      loadLiturgyPassages(day.bible, lang),
    ])

    if (current) readings.value = { mazmour, bible }
  } catch {
    if (current) loadError.value = true
  } finally {
    if (current) loading.value = false
  }
})

async function toggleVerse(verse: LiturgyVerse) {
  const request = ++tafsirRequest

  if (activeVerse.value === verse) {
    activeVerse.value = null
    return
  }

  activeVerse.value = verse
  tafsirText.value = tr('جاري تحميل التفسير…', 'Loading commentary…')

  try {
    const text = await getVerseTafsir(verse.bookKey, verse.chapter, verse.number, language.value)

    if (request === tafsirRequest) {
      tafsirText.value = text || tr('لا يوجد تفسير لهذه الآية حاليًا.', 'No commentary for this verse.')
    }
  } catch {
    if (request === tafsirRequest) {
      tafsirText.value = tr('تعذّر تحميل التفسير. اقفل التفسير وافتحه للمحاولة مرة أخرى.', 'Unable to load commentary. Close and reopen it to try again.')
    }
  }
}
</script>

<style scoped>
.reference-part[dir="rtl"] {
  unicode-bidi: isolate;
  white-space: nowrap;
}

.liturgy-modal {
  --reading-accent: #5964a0;
  --reading-ink: var(--ion-text-color, #192742);
  --reading-surface: var(--ion-item-background, var(--ion-background-color, #fff));
  --reading-border: color-mix(in srgb, var(--reading-surface) 78%, var(--reading-accent));
}

.liturgy-modal ion-toolbar {
  --background: var(--reading-surface);
  --border-color: var(--reading-border);
  --color: var(--reading-ink);
}

.liturgy-modal ion-title {
  font-weight: 800;
}

.liturgy-modal ion-content {
  --background: var(--ion-background-color, #f4f5fb);
  --background:
    radial-gradient(ellipse at top right, #fff1a62e, transparent 52%),
    color-mix(in srgb, var(--ion-background-color, #fff) 92%, var(--reading-accent));
}

.readings {
  max-width: 48rem;
  margin-inline: auto;
  color: var(--reading-ink);
  font-family: var(--mk-ui-font);
}

.liturgy-date-navigation {
  margin-block-end: 1.25rem;
}

.liturgy-calendar-modal ion-content {
  --background: var(--ion-background-color, #fff);
  --background: color-mix(in srgb, var(--ion-background-color, #fff) 92%, #fff0a6);
}

.liturgy-calendar-modal ion-datetime {
  --background: var(--ion-item-background, var(--ion-background-color, #fff));
  margin-inline: auto;
  border: 1px solid var(--ion-color-light-shade, #dadef0);
  border-radius: 1.25rem;
}

.liturgy-calendar-modal ion-datetime::part(calendar-day active) {
  background: var(--ion-color-primary, #4d5793);
  color: var(--ion-color-primary-contrast, #fff);
}

.liturgy-calendar-modal ion-datetime::part(calendar-day today) {
  font-weight: 700;
}

.reading-section + .reading-section {
  margin-block-start: 1.65rem;
}

.reading-section > h2 {
  margin-block: 0 0.75rem;
  padding-inline-start: 0.75rem;
  border-inline-start: 4px solid var(--reading-accent);
  font-size: 1.4rem;
  font-weight: 850;
  line-height: 1.45;
}

.passage {
  padding: 0.8rem clamp(0.75rem, 4vw, 1.25rem);
  border: 1px solid var(--reading-border);
  border-radius: 1.15rem;
  background: var(--reading-surface);
  box-shadow: 0 6px 18px rgb(45 48 84 / 6%);
}

.passage + .passage {
  margin-block-start: 0.75rem;
}

.passage h3 {
  margin-block: 0 0.25rem;
  padding-block-end: 0.6rem;
  border-block-end: 1px solid var(--reading-border);
  color: var(--reading-ink);
  font-size: 1.15rem;
  font-weight: 800;
  line-height: 1.65;
}

.verse + .verse {
  border-block-start: 1px solid var(--ion-color-light-shade, #dadef0);
}

.verse-button {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: clamp(0.45rem, 2vw, 0.8rem);
  width: 100%;
  padding: 0.8rem 0;
  background: transparent;
  color: inherit;
  text-align: start;
  font: inherit;
  font-size: 1.1rem;
  line-height: 1.8;
}

.verse-number {
  min-width: 2rem;
  margin-block-start: 0.3rem;
  padding: 0.25rem 0.4rem;
  border: 1px solid rgb(31 182 170 / 24%);
  border-radius: 12px;
  background: rgb(31 182 170 / 12%);
  color: var(--mk-text, var(--ion-text-color, #0b2b40));
  font: 800 0.9rem/1.25 system-ui, sans-serif;
  text-align: center;
}

.verse-text {
  font-family: "Scheherazade New", "Noto Naskh Arabic", serif;
  color: var(--reading-ink);
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.95;
  white-space: pre-wrap;
}
.readings[lang="en"] {
  --mk-ui-font: "Inter", system-ui, sans-serif;
  font-family: var(--mk-ui-font);
}
.readings[lang="en"] .verse-text {
  font: 450 1.2rem/1.75 var(--mk-english-reading-font);
}

.verse-button > ion-icon {
  margin-block-start: 0.55rem;
}

.tafsir {
  font-family: var(--mk-ui-font);
  font-size: 1.1rem;
  margin-block-end: 0.5rem;
  padding: 0.75rem;
  border-inline-start: 3px solid var(--reading-accent);
  border-radius: 0.65rem;
  background: color-mix(in srgb, var(--reading-surface) 91%, var(--reading-accent));
  white-space: pre-line;
  line-height: 1.7;
}

button:focus-visible {
  outline: 2px solid var(--reading-accent);
  outline-offset: 2px;
}

</style>
