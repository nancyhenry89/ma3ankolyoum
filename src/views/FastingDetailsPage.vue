<template>
    <ion-page
      class="day-themed fasting-page"
      :data-day-theme="dayTheme"
      :dir="arabic ? 'rtl' : 'ltr'"
      :lang="language"
    >
      <ion-header class="ion-no-border">
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-button @click="goHome">
              {{ arabic ? '→ الرئيسية' : '← Home' }}
            </ion-button>
          </ion-buttons>
  
          <ion-title>
            {{ arabic ? 'تفاصيل اليوم' : 'Day details' }}
          </ion-title>
          <ion-buttons slot="end">
            <LanguageSwitch :current-language="language" />
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
  
      <ion-content>
        <main class="page-wrap">
          <template v-if="dateISO">
            <DailyDateNavigation
              :language="language"
              :date-iso="dateISO"
              :label="gregorianDate"
              :secondary="copticDateLabel"
              :previous-disabled="!canGoPrevious"
              :next-disabled="!canGoNext"
              selectable
              @previous="moveDay(-1)"
              @next="moveDay(1)"
              @pick="datePickerOpen = true"
            />

            <div v-if="calendarLoading" class="message" role="status">
              <ion-spinner name="crescent" />
              <p>{{ arabic ? 'جارٍ تحميل تفاصيل اليوم…' : 'Loading day details…' }}</p>
            </div>
  
            <div v-else-if="calendarError" class="message" role="alert">
              {{ arabic ? 'تعذّر تحميل البيانات. يُرجى التحقق من الاتصال بالإنترنت.' : 'Unable to load data. Check your internet connection.' }}
            </div>
  
            <FastingDayDetails
              v-else-if="calendarDay"
              :day="calendarDay"
              :language="language"
            />
  
            <div v-else class="message">
              {{ arabic ? 'لا توجد تفاصيل متاحة لهذا اليوم.' : 'No details available for this day.' }}
            </div>
          </template>
  
          <div v-else class="message">
            {{ arabic ? 'التاريخ غير صالح أو خارج نطاق التقويم.' : 'Invalid date or outside the calendar range.' }}
          </div>
        </main>
      </ion-content>
      <ion-modal
        class="fasting-calendar-modal"
        :is-open="datePickerOpen"
        @didDismiss="datePickerOpen = false"
      >
        <ion-header :dir="arabic ? 'rtl' : 'ltr'">
          <ion-toolbar>
            <ion-title>{{ arabic ? 'اختيار التاريخ' : 'Choose date' }}</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="datePickerOpen = false">
                {{ arabic ? 'إغلاق' : 'Close' }}
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding">
          <ion-datetime
            presentation="date"
            :locale="arabic ? 'ar-EG' : 'en-GB'"
            :dir="arabic ? 'rtl' : 'ltr'"
            :value="dateISO"
            :min="minDate"
            :max="maxDate"
            @ionChange="pickDate"
          />
        </ion-content>
      </ion-modal>
    </ion-page>
  </template>
  
  <script setup lang="ts">
  import LanguageSwitch from '@/components/LanguageSwitch.vue'
  import {
    IonPage,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonTitle,
    IonContent,
    IonDatetime,
    IonModal,
    IonSpinner,
  } from '@ionic/vue'
  
  import type { DatetimeChangeEventDetail } from '@ionic/core'
  import { computed, ref } from 'vue'
  import DailyDateNavigation from '@/components/DailyDateNavigation.vue'
  import FastingDayDetails from '@/components/fasting/FastingDayDetails.vue'
  import { useFastingPage } from '@/composables/useFastingPage'
  import '@/theme/day-themes.css'
  
  const {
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
  } = useFastingPage()

  const datePickerOpen = ref(false)

  function pickDate(event: CustomEvent<DatetimeChangeEventDetail>) {
    const { value } = event.detail
    if (typeof value !== 'string') return
    datePickerOpen.value = false
    void goToDate(value.slice(0, 10))
  }

  const copticDateLabel = computed(() => {
    if (datesLoading.value) return arabic.value ? 'جارٍ تحميل التاريخ القبطي…' : 'Loading Coptic date…'
    if (copticDate.value) return copticDate.value
    if (datesError.value) return arabic.value ? 'تعذّر تحميل التاريخ القبطي' : 'Unable to load Coptic date'
    return arabic.value ? 'التاريخ القبطي غير متاح' : 'Coptic date unavailable'
  })
  </script>
  
  <style scoped>
  .fasting-page {
    font-family: var(--mk-ui-font);
  }

  .fasting-page[lang="en"] {
    --mk-ui-font: "Inter", system-ui, sans-serif;
  }

  ion-title {
    font-weight: 800;
  }
  
  ion-toolbar {
    --background: var(--day-background);
    --color: var(--day-text);
  }
  
  ion-button {
    --color: var(--day-primary);
    font-weight: 750;
    text-transform: none;
  }
  
  ion-content {
    --padding-bottom: calc(24px + env(safe-area-inset-bottom));
  }
  
  .page-wrap {
    max-width: 680px;
    margin-inline: auto;
    padding: 16px clamp(12px, 4vw, 24px) 24px;
  }
  
  .message {
    padding: 36px 16px;
    color: var(--day-text);
    font-size: 1.05rem;
    text-align: center;
  }
  
  .fasting-calendar-modal ion-datetime {
    margin-inline: auto;
    border: 1px solid var(--ion-color-light-shade, #dadef0);
    border-radius: 1.25rem;
  }

  ion-spinner {
    color: var(--day-primary);
  }
  </style>