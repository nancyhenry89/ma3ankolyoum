<template>
  <button type="button" class="reading-summary" :class="{ 'reading-summary--liturgy': liturgy }" :dir="dir">
    <span class="reading-summary__icon" aria-hidden="true"><slot name="icon" /></span>
    <span class="reading-summary__copy">
      <strong>{{ label }}</strong>
      <span v-if="$slots.detail" class="reading-summary__detail"><slot name="detail" /></span>
    </span>
    <span class="reading-summary__arrow" aria-hidden="true">
      <IonIcon :icon="dir === 'rtl' ? chevronBackOutline : chevronForwardOutline" :flip-rtl="false" />
    </span>
  </button>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { chevronBackOutline, chevronForwardOutline } from 'ionicons/icons'

defineProps<{ label: string; dir: 'rtl' | 'ltr'; liturgy?: boolean }>()
</script>

<style scoped>
.reading-summary {
  --card-accent: #1a6554;
  --card-wash: #e7f5ee;
  --reading-icon-size: 46px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 102px;
  padding: 14px;
  color: #152e40;
  background: linear-gradient(135deg, #fff 36%, var(--card-wash));
  border: 1px solid color-mix(in srgb, var(--card-accent) 35%, #fff);
  border-radius: 19px;
  box-shadow: 0 5px 14px #18334413;
  text-align: start;
  font-family: var(--mk-ui-font);
  cursor: pointer;
}
.reading-summary--liturgy {
  --card-accent: #494980;
  --card-wash: #efedfa;
}
.reading-summary__icon, .reading-summary__arrow {
  display: grid;
  place-items: center;
  background: var(--card-wash);
  color: var(--card-accent);
}
.reading-summary__icon {
  --fasting-icon-size: var(--reading-icon-size);
  width: var(--reading-icon-size);
  height: var(--reading-icon-size);
  border-radius: 13px;
  font-size: 1.4rem;
}
.reading-summary__arrow {
  width: 27px;
  height: 27px;
  border-radius: 50%;
  font-size: 1.05rem;
}
.reading-summary__copy { display: grid; gap: 3px; min-width: 0; }
.reading-summary__copy > strong { font-size: 1.18rem; line-height: 1.35; font-weight: 850; }
.reading-summary__detail { color: #334d5a; font-size: 1rem; line-height: 1.55; font-weight: 650; }
.reading-summary:active { transform: scale(.98); }
.reading-summary:focus-visible { outline: 2px solid var(--card-accent); outline-offset: 3px; }

:global(.theme-dark) .reading-summary {
  color: #f4fafb;
  background: linear-gradient(135deg, #162937 36%, color-mix(in srgb, #182935 79%, var(--card-accent)));
  border-color: color-mix(in srgb, var(--card-accent) 60%, #889db1);
}
:global(.theme-dark) .reading-summary__detail { color: #d6e7ed; }

@media (max-width: 550px) {
  .reading-summary {
    --reading-icon-size: 34px;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: start;
    gap: 6px;
    padding: 11px;
  }
  .reading-summary__icon { grid-column: 1; grid-row: 1; font-size: 1.15rem; }
  .reading-summary__arrow { grid-column: 2; grid-row: 1; }
  .reading-summary__copy { grid-column: 1 / -1; }
  .reading-summary__copy > strong { font-size: 1.08rem; }
  .reading-summary__detail { font-size: .92rem; }
}
</style>
