<template>
  <div class="daily-date" :lang="language" :dir="arabic ? 'rtl' : 'ltr'">
    <div class="daily-date-nav">
      <button
        type="button"
        class="day-arrow"
        :aria-label="arabic ? 'اليوم السابق' : 'Previous day'"
        :disabled="previousDisabled"
        @click="emit('previous')"
      >
        <ion-icon :icon="arabic ? chevronForwardOutline : chevronBackOutline" :flip-rtl="false" aria-hidden="true" />
      </button>

      <component
        :is="selectable ? 'button' : 'div'"
        class="date-display"
        :type="selectable ? 'button' : undefined"
        :aria-haspopup="selectable ? 'dialog' : undefined"
        :aria-label="selectable ? pickerLabel : undefined"
        @click="selectable && emit('pick')"
      >
        <ion-icon :icon="calendarOutline" aria-hidden="true" />
        <span class="date-copy" aria-live="polite">
          <time :datetime="dateIso">{{ label }}</time>
          <span v-if="secondary">{{ secondary }}</span>
        </span>
      </component>

      <button
        type="button"
        class="day-arrow"
        :aria-label="arabic ? 'اليوم التالي' : 'Next day'"
        :disabled="nextDisabled"
        @click="emit('next')"
      >
        <ion-icon :icon="arabic ? chevronBackOutline : chevronForwardOutline" :flip-rtl="false" aria-hidden="true" />
      </button>
    </div>

    <div v-if="showToday" class="today-row">
      <button type="button" class="today-button" @click="emit('today')">
        {{ arabic ? 'اليوم' : 'Today' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { calendarOutline, chevronBackOutline, chevronForwardOutline } from 'ionicons/icons'
import { computed } from 'vue'

const props = defineProps<{
  language: 'ar' | 'en'
  dateIso: string
  label: string
  secondary?: string
  selectable?: boolean
  previousDisabled?: boolean
  nextDisabled?: boolean
  showToday?: boolean
}>()

const emit = defineEmits<{
  previous: []
  next: []
  pick: []
  today: []
}>()

const arabic = computed(() => props.language === 'ar')
const pickerLabel = computed(() =>
  [arabic.value ? 'اختيار التاريخ' : 'Choose date', props.label, props.secondary]
    .filter(Boolean)
    .join(arabic.value ? '، ' : ', '),
)
</script>

<style scoped>
.daily-date-nav {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  align-items: center;
  gap: clamp(0.3rem, 2vw, 0.65rem);
  padding: 0.55rem;
  border-radius: 1.2rem;
  background: linear-gradient(125deg, #373173, #304c82 55%, #215f66);
  box-shadow: 0 5px 13px #28366c24;
  color: #fff;
  font-family: var(--mk-ui-font);
}

.date-display,
.day-arrow {
  min-height: 44px;
  border-radius: 0.85rem;
  color: inherit;
  font: inherit;
}

.date-display {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;
  padding: 0.55rem;
  background: #ffffff17;
  text-align: start;
}

.date-display > ion-icon {
  flex: 0 0 auto;
  color: #ffe4a6;
  font-size: 1.15rem;
}

.date-copy {
  display: grid;
  gap: 0.18rem;
  overflow-wrap: anywhere;
}

.date-copy time {
  font-size: calc(1.05rem * var(--mk-fontScale, 1));
  font-weight: 800;
  line-height: 1.55;
}

.date-copy > span {
  color: #eef5fd;
  font-size: calc(0.9rem * var(--mk-fontScale, 1));
  font-weight: 650;
  line-height: 1.55;
}

.day-arrow {
  display: grid;
  place-items: center;
  background: #ffffff24;
  font-size: 1.25rem;
}

button { cursor: pointer; }
.day-arrow:disabled { opacity: 0.45; cursor: default; }
.daily-date-nav button:hover:not(:disabled) { background: #ffffff30; }
.daily-date-nav button:focus-visible { outline: 2px solid #ffe4a6; outline-offset: 2px; }

.today-row {
  margin-block-start: 0.6rem;
  text-align: center;
}

.today-button {
  min-height: 44px;
  padding-inline: 1.05rem;
  border: 1px solid var(--mk-border, var(--ion-color-light-shade, #dadef0));
  border-radius: 0.85rem;
  background: var(--mk-card, var(--ion-background-color, #fff));
  color: var(--mk-text, var(--ion-text-color, #343d70));
  font: 750 0.92rem/1.4 var(--mk-ui-font);
}

.today-button:focus-visible { outline: 2px solid var(--ion-color-primary, #4d5793); outline-offset: 2px; }
</style>
