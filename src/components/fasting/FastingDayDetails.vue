<template>
    <div class="fasting-details" :dir="arabic ? 'rtl' : 'ltr'">
      <section class="occasion">
        <FastingStatusIcon :status="day.fastingStatus" />
  
        <div>
          <h2>{{ statusText }}</h2>
          <p v-if="day.fastingName[language]">
            {{ day.fastingName[language] }}
          </p>
        </div>
      </section>
  
      <dl class="detail-list">
        <template v-if="day.fastingStatus === 'fasting'">
          <div class="detail-row abstinence">
            <dt>
              <span class="detail-icon" aria-hidden="true"><ion-icon :icon="hourglassOutline" /></span>
              {{ arabic ? 'الانقطاع' : 'Abstinence' }}
            </dt>
            <dd>
              {{ yesNo(day.abstinence, arabic ? 'يوجد انقطاع' : 'With abstinence', arabic ? 'لا يوجد انقطاع' : 'No abstinence') }}
            </dd>
          </div>

          <div class="detail-row fish">
            <dt>
              <span class="detail-icon" aria-hidden="true"><ion-icon :icon="fishOutline" /></span>
              {{ arabic ? 'السمك' : 'Fish' }}
            </dt>
            <dd>
              {{ yesNo(day.fishAllowed, arabic ? 'مسموح' : 'Allowed', arabic ? 'غير مسموح' : 'Not allowed') }}
            </dd>
          </div>
        </template>

        <div class="detail-row prayer-tune">
          <dt>
            <span class="detail-icon" aria-hidden="true"><ion-icon :icon="musicalNotesOutline" /></span>
            {{ arabic ? 'نغمة الصلاة' : 'Prayer tune' }}
          </dt>
          <dd>{{ day.prayerTune[language] || unavailable }}</dd>
        </div>
      </dl>

      <section
        v-if="day.reflection[language] || day.reflectionImage?.[language]"
        class="details-card reflection"
      >
        <h3>{{ arabic ? 'تأمل اليوم' : 'Daily reflection' }}</h3>
        <p v-if="day.reflection[language]">{{ day.reflection[language] }}</p>
        <DailyContentImage :src="day.reflectionImage?.[language]" :alt="day.reflectionImageAlt?.[language]" />
      </section>
    </div>
  </template>
  
  <script setup lang="ts">
  import DailyContentImage from '@/components/DailyContentImage.vue'
  import FastingStatusIcon from '@/components/fasting/FastingStatusIcon.vue'
  import { IonIcon } from '@ionic/vue'
  import { fishOutline, hourglassOutline, musicalNotesOutline } from 'ionicons/icons'
  import { computed } from 'vue'
  import type { CalendarDay } from '@/config/calendar'
  
  const props = defineProps<{
    day: CalendarDay
    language: 'ar' | 'en'
  }>()
  
  const arabic = computed(() => props.language === 'ar')
  
  const unavailable = computed(() =>
    arabic.value ? 'غير محدد' : 'Not specified',
  )
  
  const statusText = computed(() => {
    if (props.day.fastingStatus === 'fasting') {
      return arabic.value ? 'صوم' : 'Fasting'
    }
  
    if (props.day.fastingStatus === 'non-fasting') {
      return arabic.value ? 'فطار' : 'Non-fasting'
    }
  
    return unavailable.value
  })
  
  function yesNo(
    value: boolean | null,
    yesText: string,
    noText: string,
  ): string {
    if (value === null) return unavailable.value
    return value ? yesText : noText
  }
  </script>
  
  <style scoped>
  .fasting-details {
    --detail-ink: var(--day-text, #17394a);
    display: grid;
    gap: 14px;
    margin-block-start: 14px;
  }

  .occasion {
    --fasting-icon-size: 70px;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 16px;
    padding: clamp(16px, 5vw, 26px);
    border: 1px solid var(--day-border);
    border-radius: 24px;
    background: linear-gradient(125deg, var(--day-surface), color-mix(in srgb, var(--day-background) 94%, var(--day-primary)));
  }

  .occasion h2 {
    margin: 0;
    color: var(--detail-ink);
    font-size: clamp(1.65rem, 6vw, 2.1rem);
    font-weight: 850;
    line-height: 1.35;
  }

  .occasion p {
    margin: 0.25rem 0 0;
    color: var(--detail-ink);
    font-size: 1.1rem;
    font-weight: 650;
    line-height: 1.6;
  }

  .details-card {
    padding: 12px clamp(14px, 4vw, 24px);
    border: 1px solid var(--day-border);
    border-radius: 20px;
    background: var(--day-surface);
    color: var(--detail-ink);
  }

  .detail-list {
    display: grid;
    gap: 8px;
    margin: 0;
  }

  .detail-row {
    display: grid;
    gap: 0.12rem;
    position: relative;
    min-height: 64px;
    padding: 0.6rem 0.85rem;
    padding-inline-start: calc(44px + 1.6rem);
    border: 1px solid var(--day-border);
    border-radius: 16px;
    background: var(--day-surface);
    color: var(--detail-ink);
    overflow-wrap: anywhere;
  }

  .detail-row dt {
    font-size: 0.95rem;
    font-weight: 650;
    line-height: 1.45;
  }

  .detail-row dd {
    margin: 0;
    font-size: 1.12rem;
    font-weight: 800;
    line-height: 1.5;
  }

  .detail-icon {
    display: grid;
    place-items: center;
    position: absolute;
    inset-inline-start: 0.8rem;
    inset-block-start: 50%;
    translate: 0 -50%;
    width: 44px;
    height: 44px;
    border-radius: 13px;
    background: var(--detail-icon-surface);
    color: var(--detail-icon-ink);
  }

  .detail-icon ion-icon { font-size: 23px; }

  .abstinence { --detail-icon-surface: #f8e9cf; --detail-icon-ink: #874411; }
  .fish { --detail-icon-surface: #d8f0f1; --detail-icon-ink: #115d69; }
  .prayer-tune { --detail-icon-surface: #ebe5fa; --detail-icon-ink: #574092; }

  .reflection {
    padding-block: 18px;
    border-block-start: 3px solid var(--day-accent);
  }

  .reflection h3 {
    margin: 0 0 0.55rem;
    font-size: 1.4rem;
    font-weight: 800;
  }

  .reflection p {
    margin: 0;
    font-size: 1.16rem;
    font-weight: 500;
    line-height: 1.9;
    white-space: pre-wrap;
  }
  </style>
