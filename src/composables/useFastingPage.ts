import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppLanguage } from '@/composables/useAppLanguage'
import { onIonViewWillEnter } from '@ionic/vue'
import { useCalendarDay } from '@/composables/useCalendarDay'
import { useDayTheme } from '@/composables/useDayTheme'
import {
  getDailyDates,
  type DailyDates,
} from '@/services/dailyDates'

const minDate = '2027-01-01'
const maxDate = '2100-12-31'

function validDate(value: string): boolean {
  if (value < minDate || value > maxDate || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const date = new Date(`${value}T00:00:00Z`)

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().substring(0, 10) === value
  )
}

export function useFastingPage() {
  const route = useRoute()
  const router = useRouter()

  const { language } = useAppLanguage()

  onIonViewWillEnter(() => {
    sessionStorage.setItem('mk_home_return_today', '1')
  })

  const arabic = computed(() => language.value === 'ar')

  const dateISO = computed(() => {
    const value = String(route.params.dateISO ?? '')

    return validDate(value) ? value : ''
  })

  const {
    calendarDay,
    calendarLoading,
    calendarError,
  } = useCalendarDay(dateISO)

  const { dayTheme } = useDayTheme(dateISO, calendarDay)

  const dates = ref<DailyDates | null>(null)
  const datesLoading = ref(false)
  const datesError = ref(false)

  watch(
    [dateISO, language],
    async ([date, lang], _previous, onCleanup) => {
      let cancelled = false
      onCleanup(() => {
        cancelled = true
      })

      dates.value = null
      datesError.value = false
      datesLoading.value = false

      if (!date) return

      datesLoading.value = true

      try {
        const result = await getDailyDates(date, lang)

        if (!cancelled) dates.value = result
      } catch (error) {
        if (!cancelled) {
          datesError.value = true
          console.error('Daily dates loading failed:', error)
        }
      } finally {
        if (!cancelled) datesLoading.value = false
      }
    },
    { immediate: true },
  )

  const gregorianDate = computed(() => {
    if (dates.value?.gregorian) return dates.value.gregorian
    if (!dateISO.value) return ''

    // Gregorian date can still be shown when the sheet row is absent.
    return new Intl.DateTimeFormat(
      arabic.value ? 'ar-EG' : 'en-GB',
      {
        dateStyle: 'full',
        timeZone: 'UTC',
      },
    ).format(new Date(`${dateISO.value}T00:00:00Z`))
  })

  const copticDate = computed(() => dates.value?.coptic ?? '')

  const canGoPrevious = computed(() => dateISO.value > minDate)
  const canGoNext = computed(() => !!dateISO.value && dateISO.value < maxDate)

  function goToDate(iso: string) {
    if (!validDate(iso) || iso === dateISO.value) return

    // Replace keeps browsing days from filling the back stack.
    return router.replace({
      name: 'Fasting',
      params: { dateISO: iso },
      query: route.query,
    })
  }

  function moveDay(offset: number) {
    if (!dateISO.value) return

    const date = new Date(`${dateISO.value}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + offset)
    return goToDate(date.toISOString().substring(0, 10))
  }

  function goHome() {
    return router.replace('/tabs/home')
  }

  return {
    language,
    arabic,
    dateISO,
    dayTheme,
    calendarDay,
    calendarLoading,
    calendarError,
    datesLoading,
    datesError,
    gregorianDate,
    copticDate,
    minDate,
    maxDate,
    canGoPrevious,
    canGoNext,
    goToDate,
    moveDay,
    goHome,
  }
}