<template>
  <span class="fasting-symbol" :class="status ?? 'unknown'" aria-hidden="true">
    <IonIcon :icon="status === 'fasting' ? leafOutline : status === 'non-fasting' ? sunnyOutline : calendarOutline" />
  </span>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { calendarOutline, leafOutline, sunnyOutline } from 'ionicons/icons'
import type { FastingStatus } from '@/config/calendar'

defineProps<{ status: FastingStatus | null }>()
</script>

<style scoped>
.fasting-symbol {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  width: var(--fasting-icon-size, 52px);
  height: var(--fasting-icon-size, 52px);
  border: 1px solid var(--symbol-edge, #c4d7df);
  border-radius: 32%;
  color: var(--symbol-ink, #35566a);
  background: linear-gradient(145deg, var(--symbol-light, #f4f9fb), var(--symbol-fill, #deedf3));
  box-shadow: inset 0 1px 0 #ffffffb3;
  font-size: calc(var(--fasting-icon-size, 52px) * .52);
}
.fasting {
  --symbol-light: #eefbf3;
  --symbol-fill: #c9efdb;
  --symbol-edge: #b5d9c5;
  --symbol-ink: #17674f;
}
.non-fasting {
  --symbol-light: #fff9e8;
  --symbol-fill: #fce8b8;
  --symbol-edge: #e9d49f;
  --symbol-ink: #865217;
}
</style>
