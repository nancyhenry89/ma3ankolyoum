import { FirebaseMessaging } from '@capacitor-firebase/messaging'
import { Capacitor } from '@capacitor/core'
import { deleteDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { ref } from 'vue'
import { auth, db, ensureAnonAuth } from '@/lib/firebase'

let initialized = false
let token = ''
const registeredTokenKey = 'mk_competition_device_token'
export const competitionNotifications = ref(localStorage.getItem('mk_competition_push') === '1')

function deviceRow(uid: string, deviceToken: string) {
  return doc(db, 'accounts', uid, 'devices', deviceToken)
}

export async function removeCompetitionDevice(uid: string) {
  const saved = localStorage.getItem(registeredTokenKey)
  if (saved) await deleteDoc(deviceRow(uid, saved))
  localStorage.removeItem(registeredTokenKey)
}

async function registerCompetitionDevice(deviceToken: string) {
  const user = auth.currentUser
  if (!competitionNotifications.value || !user || user.isAnonymous || !user.emailVerified) return
  const previous = localStorage.getItem(registeredTokenKey)
  if (previous && previous !== deviceToken) await deleteDoc(deviceRow(user.uid, previous))
  await setDoc(deviceRow(user.uid, deviceToken), {
    token: deviceToken,
    language: localStorage.getItem('mk_lang') === 'en' ? 'en' : 'ar',
    updatedAt: serverTimestamp(),
  })
  localStorage.setItem(registeredTokenKey, deviceToken)
}

export async function setCompetitionNotifications(enabled: boolean) {
  const user = auth.currentUser
  if (!Capacitor.isNativePlatform() || !user || user.isAnonymous) return false
  if (!enabled) {
    await removeCompetitionDevice(user.uid)
    competitionNotifications.value = false
    localStorage.removeItem('mk_competition_push')
    return false
  }

  let permission = await FirebaseMessaging.checkPermissions()
  if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
    permission = await FirebaseMessaging.requestPermissions()
  }
  if (permission.receive !== 'granted') return false
  if (!token) token = (await FirebaseMessaging.getToken()).token
  competitionNotifications.value = true
  try {
    await registerCompetitionDevice(token)
    localStorage.setItem('mk_competition_push', '1')
  } catch (error) {
    competitionNotifications.value = false
    throw error
  }
  return true
}

async function saveToken(deviceToken: string) {
  token = deviceToken
  try {
    const user = await ensureAnonAuth()
    if (!user) return
    // Preserve the existing announcement token registry.
    await setDoc(doc(db, 'pushTokens', token), {
      token, uid: user.uid, platform: Capacitor.getPlatform(), updatedAt: serverTimestamp(),
    }, { merge: true })
  } catch (error) {
    console.warn('Announcement registration failed', error)
  }
  await registerCompetitionDevice(deviceToken).catch(error => console.warn('Competition registration failed', error))
}

export async function initPushNotifications() {
  if (!Capacitor.isNativePlatform() || initialized) return
  initialized = true
  await FirebaseMessaging.addListener('tokenReceived', ({ token }) => void saveToken(token))
  await FirebaseMessaging.addListener('notificationReceived', ({ notification }) => {
    const data = notification.data as Record<string, string> | undefined
    if (data?.type === 'bible-competition') {
      window.dispatchEvent(new CustomEvent('mk:competition-notification', { detail: {
        title: notification.title, body: notification.body, route: data.route,
      } }))
      return
    }
    window.dispatchEvent(new CustomEvent('push-announcement', {
      detail: { title: notification.title || 'معًا كل يوم', message: notification.body || '', data: notification.data || {} },
    }))
  })
  await FirebaseMessaging.addListener('notificationActionPerformed', ({ notification }) => {
    const data = notification.data as Record<string, string> | undefined
    if (data?.type === 'bible-competition' && data.route?.startsWith('/tabs/bible-groups?')) {
      window.dispatchEvent(new CustomEvent('mk:open-competition', { detail: data.route }))
    }
  })

  let permission = await FirebaseMessaging.checkPermissions()
  if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
    permission = await FirebaseMessaging.requestPermissions()
  }
  if (permission.receive === 'granted') {
    await saveToken((await FirebaseMessaging.getToken()).token)
    window.addEventListener('mk:lang-changed', () => void registerCompetitionDevice(token).catch(console.warn))
  }
}
