<template>
  <ion-app>
    <AppSideMenu />
    <ion-router-outlet id="main-content" :class="{ 'with-language-footer': showLanguageFooter }" />
    <footer v-if="showLanguageFooter" class="language-footer mkNoCapture">
      <LanguageSwitch />
    </footer>
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet, alertController } from '@ionic/vue'
import AppSideMenu from '@/components/AppSideMenu.vue'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import { syncAppLanguage } from '@/composables/useAppLanguage'
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const showLanguageFooter = computed(() => !route.path.startsWith('/tabs/'))

const handlePushAnnouncement = async (event: Event) => {
  const customEvent = event as CustomEvent

  const title = customEvent.detail?.title || 'معًا كل يوم'
  const message = customEvent.detail?.message || ''

  const alert = await alertController.create({
    header: title,
    message: message,
    buttons: ['تمام']
  })

  await alert.present()
}

onMounted(() => {
  syncAppLanguage()
  window.addEventListener('mk:lang-changed', syncAppLanguage)
  window.addEventListener('mk:account-restored', syncAppLanguage)
  window.addEventListener(
    'push-announcement',
    handlePushAnnouncement
  )
})

onBeforeUnmount(() => {
  window.removeEventListener('mk:lang-changed', syncAppLanguage)
  window.removeEventListener('mk:account-restored', syncAppLanguage)
  window.removeEventListener(
    'push-announcement',
    handlePushAnnouncement
  )
})
</script>

<style scoped>
.with-language-footer {
  inset-block-end: calc(46px + env(safe-area-inset-bottom));
}

.language-footer {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  box-sizing: border-box;
  min-height: calc(46px + env(safe-area-inset-bottom));
  padding: 0 max(0.75rem, env(safe-area-inset-right)) env(safe-area-inset-bottom);
  border-block-start: 1px solid var(--ion-color-light-shade, #dadef0);
  background: var(--ion-background-color, #fff);
}
</style>
