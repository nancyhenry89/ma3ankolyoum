<template>
  <ReadingSummaryCard class="fasting-card" :dir="language === 'ar' ? 'rtl' : 'ltr'"
    :label="statusText" @click="emit('open', dateISO)">
    <template #icon>
      <FastingStatusIcon :status="status" />
    </template>
    <template v-if="occasion" #detail>{{ occasion }}</template>
  </ReadingSummaryCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import FastingStatusIcon from '@/components/fasting/FastingStatusIcon.vue'
import ReadingSummaryCard from './ReadingSummaryCard.vue'
import type { CalendarDay } from '@/config/calendar'

const props = withDefaults(defineProps<{
  dateISO: string
  day: CalendarDay | null
  language?: 'ar' | 'en'
  loading?: boolean
  error?: boolean
}>(), {
  language: 'ar',
  loading: false,
  error: false,
})

const emit = defineEmits<{ open: [dateISO: string] }>()

const matchingDay = computed(() =>
  !props.loading && !props.error && props.day?.dateISO === props.dateISO ? props.day : null,
)
const status = computed(() => matchingDay.value?.fastingStatus ?? null)
const occasion = computed(() => matchingDay.value?.fastingName[props.language] ?? '')

const statusText = computed(() => {
  const arabic = props.language === 'ar'
  if (props.loading) return arabic ? 'جارٍ التحميل…' : 'Loading…'
  if (props.error) return arabic ? 'تعذّر تحميل البيانات' : 'Unable to load data'
  if (status.value === 'fasting') return arabic ? 'صوم' : 'Fasting'
  if (status.value === 'non-fasting') return arabic ? 'فطار' : 'Non-fasting'
  return arabic ? 'المعلومات غير متاحة' : 'Information unavailable'
})
</script>
