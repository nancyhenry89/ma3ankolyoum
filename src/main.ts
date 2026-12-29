import { createApp, watch } from 'vue'
import App from './App.vue'
import router from './router'
import { IonicVue, toastController } from '@ionic/vue'

import './theme/global.css'
import '@ionic/vue/css/core.css'
import '@ionic/vue/css/normalize.css'
import '@ionic/vue/css/structure.css'
import '@ionic/vue/css/typography.css'
import '@ionic/vue/css/padding.css'
import '@ionic/vue/css/float-elements.css'
import '@ionic/vue/css/text-alignment.css'
import '@ionic/vue/css/text-transformation.css'
import '@ionic/vue/css/flex-utils.css'
import '@ionic/vue/css/display.css'
import '@ionic/vue/css/palettes/dark.system.css'
import './theme/variables.css'
import { initPushNotifications } from '@/utils/pushNotifications'
import { App as CapApp } from '@capacitor/app'
import { LocalNotifications } from '@capacitor/local-notifications'
import { initAppCheckWeb, ensureAnonAuth } from '@/lib/firebase'
import { Capacitor } from '@capacitor/core'
import { listenCompetitionAlerts } from '@/services/bibleGroups'
import { accountUser, initialiseAccounts } from '@/services/accountAuth'
import { initReminderSystem } from '@/services/reminder'
import { initReturnReminders, presentReturnReminderChoice } from '@/services/returnReminders'
import { hasLocalAccountProfile } from '@/services/accountSync'

initAppCheckWeb()
const restoreAccountBeforeMount = hasLocalAccountProfile()
const accountReady = initialiseAccounts()
if (!restoreAccountBeforeMount) {
  void accountReady.catch(error => console.warn('Cannot restore account on startup', error))
}

const app = createApp(App).use(IonicVue).use(router)
// An active private profile must be verified before pages read its local data.
const routerReady = router.isReady()
const readyToMount = restoreAccountBeforeMount ? Promise.all([routerReady, accountReady]) : routerReady
const appMounted = readyToMount.then(() => {
  app.mount('#app')
  window.dispatchEvent(new Event('mk:app-ready'))
  void ensureAnonAuth()
  if (!Capacitor.isNativePlatform()) {
    watch(accountUser, (user, _, cleanup) => {
      if (!user) return
      cleanup(listenCompetitionAlerts(user.uid, (name, route) => {
        const english = localStorage.getItem('mk_lang') === 'en'
        window.dispatchEvent(new CustomEvent('mk:competition-notification', { detail: {
          title: english ? 'Bible competition' : 'مسابقة الكتاب',
          body: english ? `${name} finished the questions.` : `${name} خلص الأسئلة.`,
          route,
        } }))
      }))
    }, { immediate: true })
  }
})

void appMounted.catch(error => {
  console.error('Cannot open the app', error)
  window.dispatchEvent(new Event('mk:app-startup-error'))
})
if (Capacitor.isNativePlatform()) void initReminderSystem()
void appMounted.then(initPushNotifications).catch(error => console.error('[PUSH] Init failed:', error))
void initReturnReminders(async () => {
  await appMounted
  await router.push({ path: '/tabs/home' })
  await presentReturnReminderChoice()
}).catch(error => console.warn('Could not initialize return reminders', error))

// ✅ Android hardware back
CapApp.addListener('backButton', ({ canGoBack }) => {
  if (router.currentRoute.value.path !== '/') {
    router.back()
  } else {
    CapApp.exitApp()
  }
})

// ✅ Notification click -> open route
LocalNotifications.addListener('localNotificationActionPerformed', (ev) => {
  const route = ev.notification.extra?.route
  if (route) router.push(route)
})

window.addEventListener('mk:open-competition', event => {
  const route = (event as CustomEvent<string>).detail
  if (route.startsWith('/tabs/bible-groups?')) void router.push(route)
})
window.addEventListener('mk:competition-notification', async event => {
  const { title, body, route } = (event as CustomEvent<{ title?: string; body?: string; route?: string }>).detail
  if (!route?.startsWith('/tabs/bible-groups?')) return
  const toast = await toastController.create({ header: title, message: body, duration: 5000, buttons: [{
    text: localStorage.getItem('mk_lang') === 'en' ? 'Open' : 'فتح',
    handler: () => { void router.push(route) },
  }] })
  await toast.present()
})
