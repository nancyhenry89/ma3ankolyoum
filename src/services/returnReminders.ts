import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { Preferences } from '@capacitor/preferences'
import { alertController } from '@ionic/vue'
import { ref } from 'vue'

const preferenceKey = 'mk_return_reminders_enabled_v1'
const previewKey = 'mk_return_reminders_preview_v1'
const notificationIds = [8310, 8311, 8312] as const
const channel = 'return_reminders_v1'
const native = Capacitor.isNativePlatform()
export const returnReminderPreview = import.meta.env.DEV && import.meta.env.VITE_PREVIEW_RETURN_REMINDERS === 'true'
export const returnRemindersAvailable = native || returnReminderPreview
export const returnRemindersEnabled = ref(returnReminderPreview && localStorage.getItem(previewKey) === '1')

const reminderCopy = {
  ar: ['رسالة اليوم في انتظارك.', 'آية وتأمل لبداية جديدة.', 'لحظة هدوء مع ربنا، في أي وقت.'],
  en: ['Today’s message is waiting for you.', 'A verse and reflection for a fresh start.', 'Take a quiet moment with God, whenever you’re ready.'],
}

export function buildReturnReminders(now: Date, language: 'ar' | 'en'): LocalNotificationSchema[] {
  const day = (offset: number) => {
    const date = new Date(now)
    date.setDate(date.getDate() + offset)
    return { at: date, allowWhileIdle: true }
  }
  const schedules = [day(3), day(7), { every: 'month' as const }]
  return notificationIds.map((id, index) => ({
    id,
    title: language === 'ar' ? 'معًا كل يوم' : 'Together Every Day',
    body: reminderCopy[language][index],
    channelId: channel,
    schedule: schedules[index],
    extra: { kind: 'return-reminder' },
  }))
}

let queue: Promise<unknown> = Promise.resolve()
function serialize<T>(work: () => Promise<T>) {
  const next = queue.then(work)
  queue = next.catch(() => {})
  return next
}

function locale() {
  return localStorage.getItem('mk_lang') === 'en' ? 'en' : 'ar'
}

async function cancelReturnReminders() {
  await LocalNotifications.cancel({ notifications: notificationIds.map(id => ({ id })) })
}

async function scheduleReturnReminders() {
  await cancelReturnReminders()
  if (Capacitor.getPlatform() === 'android') {
    await LocalNotifications.createChannel({ id: channel, name: 'Return reminders / تذكيرات العودة', importance: 3 })
  }
  await LocalNotifications.schedule({ notifications: buildReturnReminders(new Date(), locale()) })
}

export function setReturnReminders(enabled: boolean) {
  return serialize(async () => {
    if (returnReminderPreview && !native) {
      localStorage.setItem(previewKey, enabled ? '1' : '0')
    } else if (native) {
      if (enabled) {
        const current = await LocalNotifications.checkPermissions()
        if (current.display !== 'granted' && (await LocalNotifications.requestPermissions()).display !== 'granted') return false
        try {
          await scheduleReturnReminders()
          await Preferences.set({ key: preferenceKey, value: '1' })
        } catch (error) {
          await cancelReturnReminders().catch(() => {})
          throw error
        }
      } else {
        await cancelReturnReminders()
        await Preferences.set({ key: preferenceKey, value: '0' })
      }
    } else {
      return false
    }
    returnRemindersEnabled.value = enabled
    return true
  })
}

function refreshReturnReminders() {
  return serialize(async () => {
    returnRemindersEnabled.value = (await Preferences.get({ key: preferenceKey })).value === '1'
    if (returnRemindersEnabled.value && (await LocalNotifications.checkPermissions()).display === 'granted') {
      await scheduleReturnReminders()
    }
  }).catch(error => console.warn('Could not refresh return reminders', error))
}

export async function initReturnReminders(onTap: () => Promise<void>) {
  if (!native) return
  const startup = refreshReturnReminders()
  await LocalNotifications.addListener('localNotificationActionPerformed', event => {
    if (event.actionId !== 'tap' || event.notification.extra?.kind !== 'return-reminder') return
    void startup.then(onTap).catch(error => console.warn('Could not open return reminder', error))
  })
  await App.addListener('appStateChange', state => {
    if (state.isActive) void refreshReturnReminders()
  })
  window.addEventListener('mk:lang-changed', () => { void refreshReturnReminders() })
  await startup
}

export async function presentReturnReminderChoice() {
  if (!returnRemindersEnabled.value) return
  const arabic = locale() === 'ar'
  const choice = await alertController.create({
    header: arabic ? 'تذكيرات العودة' : 'Return reminders',
    message: arabic ? 'الاستمرار في تلقي تذكيرات العودة؟' : 'Keep receiving return reminders?',
    buttons: [
      { text: arabic ? 'استمرار التذكيرات' : 'Keep reminders', role: 'cancel' },
      { text: arabic ? 'إيقاف التذكيرات' : 'Turn off reminders', role: 'turn-off' },
    ],
  })
  await choice.present()
  if ((await choice.onDidDismiss()).role === 'turn-off') await setReturnReminders(false)
}
