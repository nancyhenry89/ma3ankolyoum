<template>
  <ion-button
    class="language-switch"
    fill="clear"
    size="small"
    :aria-label="arabic ? 'تغيير اللغة إلى الإنجليزية' : 'Change language to Arabic'"
    :title="arabic ? 'English' : 'العربية'"
    @click="selectLanguage(arabic ? 'en' : 'ar')"
  >
    <span class="language-flag" aria-hidden="true">{{ arabic ? '🇬🇧' : '🇪🇬' }}</span>
    <span v-if="!flagOnly" class="language-label" aria-hidden="true">{{ arabic ? 'EN' : 'عربي' }}</span>
  </ion-button>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue'
import { computed } from 'vue'
import { useAppLanguage } from '@/composables/useAppLanguage'

const props = defineProps<{ flagOnly?: boolean; currentLanguage?: 'ar' | 'en' }>()
const { language, selectLanguage } = useAppLanguage()
const arabic = computed(() => (props.currentLanguage ?? language.value) === 'ar')
</script>

<style scoped>
.language-switch {
  min-width: 44px;
  min-height: 44px;
  margin: 0;
  --padding-start: 8px;
  --padding-end: 8px;
  --border-radius: 12px;
  --color: var(--mk-text, var(--ion-text-color, #172348));
  --background: var(--mk-card, var(--ion-color-light, #f0f1fa));
  --border-width: 1px;
  --border-style: solid;
  --border-color: var(--mk-border, var(--ion-color-light-shade, #dddded));
  font: 800 0.82rem/1 var(--mk-ui-font);
  letter-spacing: 0;
  text-transform: none;
}

.language-flag { font-size: 1.28rem; line-height: 1; }
.language-label { margin-inline-start: 0.35rem; }
</style>
