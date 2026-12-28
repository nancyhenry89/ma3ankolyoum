<template>
  <img v-if="safeSource && !failed" class="daily-content-image" :src="safeSource"
    :alt="alt || ''"  :loading="eager ? 'eager' : 'lazy'" @error="failed = true" />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{ src?: string; alt?: string; eager?: boolean }>()
const failed = ref(false)
const safeSource = computed(() => {
  const source = props.src?.trim() ?? ''
  return /^(https?:\/\/|\/(?!\/))/.test(source) ? source : ''
})
watch(safeSource, () => { failed.value = false })
</script>

<style scoped>
.daily-content-image {
  display: block;
  width: 100%;
  max-height: 460px;
  object-fit: contain;
  margin-block: 12px;
  border-radius: 14px;
}
</style>
