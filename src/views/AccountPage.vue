<template>
  <ion-page :dir="ar ? 'rtl' : 'ltr'" :lang="ar ? 'ar' : 'en'">
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/tabs/home" /></ion-buttons>
        <ion-title>{{ t('حسابي', 'My account') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <main class="account-panel">
        <div class="account-hero">
          <div class="account-hero-icon"><IonIcon :icon="personCircleOutline" aria-hidden="true" /></div>
          <h1>{{ accountUser?.displayName || t('حسابي', 'My account') }}</h1>
          <p v-if="accountUser?.email" dir="ltr">{{ accountUser.email }}</p>
          <p v-else>{{ t('حفظ النوتة والإعدادات والمشاركة مع الأصدقاء.', 'Save your notes and settings and share with friends.') }}</p>
        </div>
        <p v-if="!accountsEnabled">{{ t('خدمة الحساب غير مفعّلة على هذه النسخة.', 'Accounts are unavailable on this build.') }}</p>
        <section v-else-if="!accountUser" class="account-card account-providers" :aria-label="t('طرق تسجيل الدخول', 'Sign-in options')">
          <template v-if="directGoogle">
            <div ref="googleButton" class="account-google-button" :inert="busy" :aria-busy="googleLoading"></div>
            <p v-if="googleLoading" class="account-google-loading" role="status">
              {{ t('جارٍ تحميل تسجيل الدخول بحساب Google…', 'Loading Google sign-in…') }}
            </p>
            <ion-button v-if="googleUnavailable" expand="block" fill="outline" class="account-provider google"
              :disabled="busy" @click="googleAttempt++">
              {{ t('إعادة تحميل تسجيل الدخول بحساب Google', 'Reload Google sign-in') }}
            </ion-button>
            <ion-button expand="block" fill="clear" size="small" :disabled="busy" @click="signIn('google')">
              {{ t('طريقة أخرى لتسجيل الدخول بحساب Google', 'Use another Google sign-in method') }}
            </ion-button>
          </template>
          <ion-button v-else expand="block" fill="outline" class="account-provider google" :disabled="busy"
            @click="signIn('google')">
            <IonIcon slot="start" :icon="logoGoogle" aria-hidden="true" />
            {{ t('المتابعة بحساب Google', 'Continue with Google') }}
          </ion-button>
          <ion-button expand="block" class="account-provider apple" :disabled="busy" @click="signIn('apple')">
            <IonIcon slot="start" :icon="logoApple" aria-hidden="true" />
            {{ t('المتابعة بحساب Apple', 'Continue with Apple') }}
          </ion-button>
          <ion-button expand="block" fill="clear" :disabled="busy" router-link="/tabs/home">
            {{ t('المتابعة بدون حساب', 'Continue without an account') }}
          </ion-button>
        </section>
        <template v-else>
          <section class="account-card account-sync" :data-status="syncStatus">
            <div>
              <IonIcon :icon="cloudOutline" aria-hidden="true" />
              <p role="status">{{ statusLabel }}</p>
            </div>
            <ion-button fill="outline" size="small" :disabled="busy" @click="retry">{{ t('مزامنة الآن', 'Sync now') }}</ion-button>
            <p v-if="syncErrorCode === 'permission-denied'" class="account-sync-error" role="status">
              {{ t('تم تسجيل الدخول، لكن Firebase لم يسمح بمزامنة البيانات. يُرجى مراجعة قواعد Firestore وإعدادات App Check.',
                'Sign-in succeeded, but Firebase refused sync. Check Firestore rules and App Check.') }}
              <code dir="ltr">permission-denied</code>
            </p>
          </section>
          <div class="account-feature-grid">
            <router-link class="account-feature notes" to="/tabs/shared-notes">
              <IonIcon :icon="chatbubblesOutline" aria-hidden="true" />
              <span>{{ t('الملاحظات المشاركة', 'Shared notes') }}</span>
            </router-link>
            <router-link class="account-feature games" to="/tabs/bible-groups">
              <IonIcon :icon="trophyOutline" aria-hidden="true" />
              <span>{{ t('مسابقات الكتاب', 'Bible competitions') }}</span>
            </router-link>
          </div>
          <section class="account-card account-actions">
            <div v-if="Capacitor.isNativePlatform()" class="account-push">
              <ion-toggle :checked="competitionNotifications" :disabled="busy"
                @ionChange="updatePush($event.detail.checked)">{{ t('تنبيهات مسابقات الكتاب', 'Bible competition notifications') }}</ion-toggle>
            </div>
            <ion-button fill="clear" :disabled="busy" @click="backup">{{ t('نسخة من بياناتي', 'Export my data') }}</ion-button>
            <ion-button fill="clear" :disabled="busy" @click="logout">{{ t('تسجيل الخروج', 'Sign out') }}</ion-button>
          </section>
        </template>
        <div v-if="message" class="account-notice" :class="{ 'is-error': signInCode }" role="alert">
          <p>{{ message }}</p>
          <code v-if="signInCode" dir="ltr">{{ signInCode }}</code>
        </div>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useAppLanguage } from '@/composables/useAppLanguage'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToggle, IonToolbar } from '@ionic/vue'
import { Capacitor } from '@capacitor/core'
import { chatbubblesOutline, cloudOutline, logoApple, logoGoogle, personCircleOutline, trophyOutline } from 'ionicons/icons'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { accountUser, accountsEnabled, signInAccount, signInWithGoogleIdToken, signOutAccount, type LoginProvider } from '@/services/accountAuth'
import { googleWebClientId, loadGoogleSignIn, renderGoogleSignIn } from '@/services/googleWebSignIn'
import { competitionNotifications, setCompetitionNotifications } from '@/utils/pushNotifications'
import { accountSignInIssue } from '@/services/accountDiagnostics'
import { downloadAccountBackup, lastSyncAt, syncAccount, syncErrorCode, syncStatus } from '@/services/accountSync'

const route = useRoute()
const router = useRouter()
const { language: appLanguage } = useAppLanguage()
const ar = computed(() => appLanguage.value === 'ar')
const t = (arabic: string, english: string) => ar.value ? arabic : english
const busy = ref(false)
const returning = ref(false)
const message = ref('')
const signInCode = ref<string | null>(null)
const directGoogle = !Capacitor.isNativePlatform() && !!googleWebClientId
const googleButton = ref<HTMLElement | null>(null)
const googleLoading = ref(false)
const googleUnavailable = ref(false)
const googleAttempt = ref(0)

watch([googleButton, googleAttempt, ar], async ([button, , arabic], _, onCleanup) => {
  if (!button) return
  let active = true
  let release: (() => void) | undefined
  onCleanup(() => {
    active = false
    release?.()
    button.replaceChildren()
  })

  googleLoading.value = true
  googleUnavailable.value = false
  try {
    const client = await loadGoogleSignIn()
    if (!active) return
    release = renderGoogleSignIn(client, button, arabic ? 'ar' : 'en', ({ credential }) => {
      if (credential && route.path === '/tabs/account') {
        void signIn('google', () => signInWithGoogleIdToken(credential))
      }
    })
  } catch {
    if (active) googleUnavailable.value = true
  } finally {
    if (active) googleLoading.value = false
  }
}, { flush: 'post' })

const statusLabel = computed(() => {
  if (syncStatus.value === 'syncing') return t('جارٍ حفظ البيانات…', 'Syncing your data…')
  if (syncStatus.value === 'pending') return t('البيانات محفوظة على الجهاز وبانتظار المزامنة.', 'Your device data is waiting to sync.')
  if (!lastSyncAt.value) return t('المزامنة جاهزة.', 'Sync is ready.')
  const date = new Date(lastSyncAt.value).toLocaleString(ar.value ? 'ar-EG' : 'en-GB')
  return t(`آخر مزامنة: ${date}`, `Last synced: ${date}`)
})

async function goBackToFeature() {
  const returnTo = route.query.returnTo
  if (typeof returnTo === 'string' && /^\/tabs\/(shared-notes|bible-groups|engagement)([/?]|$)/.test(returnTo)) {
    await router.replace(returnTo)
  }
  window.location.reload()
}

async function signIn(provider: LoginProvider, authenticate = () => signInAccount(provider, returning.value)) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  signInCode.value = null
  try {
    const synced = await authenticate()
    if (synced) await goBackToFeature()
    else message.value = t('تم تسجيل الدخول. يمكن إعادة المزامنة عند توفر الاتصال.', 'Signed in. Retry sync when a connection is available.')
  } catch (error) {
    const issue = accountSignInIssue(error)
    returning.value = issue.code === 'account/retry-existing-account'
    signInCode.value = issue.code
    message.value = ar.value ? issue.guidance.ar : issue.guidance.en
    console.warn('Ma3an sign-in', { provider, code: issue.code })
  } finally {
    busy.value = false
  }
}

async function retry() {
  busy.value = true
  message.value = ''
  signInCode.value = null
  try {
    if (await syncAccount()) await goBackToFeature()
  } finally { busy.value = false }
}

async function logout() {
  busy.value = true
  try {
    await signOutAccount()
    window.location.reload()
  } catch (error) {
    console.error(error)
    message.value = t('تعذّر تسجيل الخروج.', 'Unable to sign out.')
  } finally { busy.value = false }
}

async function updatePush(enabled: boolean) {
  busy.value = true
  try {
    const accepted = await setCompetitionNotifications(enabled)
    message.value = enabled && !accepted
      ? t('يمكنك تفعيل إذن الإشعارات من إعدادات الجهاز.', 'Enable notification permission in device settings.')
      : ''
  } catch (error) {
    console.error(error)
    message.value = t('تعذّر تحديث التنبيهات.', 'Unable to update notifications.')
  } finally { busy.value = false }
}

async function backup() {
  if (!accountUser.value) return
  busy.value = true
  try {
    await syncAccount()
    const data = await downloadAccountBackup(accountUser.value.uid)
    const filename = 'ma3an-account-backup.json'
    if (Capacitor.isNativePlatform()) {
      const file = await Filesystem.writeFile({ path: filename, directory: Directory.Cache, data, encoding: Encoding.UTF8 })
      await Share.share({ files: [file.uri] })
    } else {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
      link.download = filename
      link.click()
      const url = link.href
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  } catch (error) {
    console.error(error)
    message.value = t('تعذّر تصدير النسخة.', 'Unable to export the backup.')
  } finally { busy.value = false }
}
</script>

<style scoped>
.account-panel {
  --account-edge: #dce8f0;
  --account-card: var(--ion-card-background, #fff);
  --account-ink: var(--ion-text-color, #142638);
  max-width: 510px;
  margin: 12px auto 36px;
  display: grid;
  gap: 14px;
  color: var(--account-ink);
}
.account-hero {
  padding: 22px;
  border-radius: 20px;
  color: #fff;
  background: radial-gradient(ellipse at 90% 0%, #297e89, transparent 60%), linear-gradient(130deg, #14395b, #3a3482);
}
.account-hero h1 { margin: 10px 0 6px; font-size: 1.55rem; font-weight: 800; overflow-wrap: anywhere; }
.account-hero p { margin: 0; line-height: 1.55; overflow-wrap: anywhere; }
.account-hero-icon {
  display: grid; place-items: center; width: 42px; height: 42px; border-radius: 13px;
  font-size: 27px; background: #ffffff25; color: #b7fdf0;
}
.account-card {
  background: var(--account-card);
  border: 1px solid var(--account-edge);
  border-radius: 16px;
  padding: 12px;
}
.account-providers { display: grid; gap: 7px; }
.account-provider { --border-radius: 11px; min-height: 46px; font-weight: 700; text-transform: none; letter-spacing: 0; }
.account-provider.google { --color: #155a68; --background: #edf9f7; --border-color: #b8e2df; }
.account-provider.apple { --color: #fff; --background: #22213e; }
.account-google-button { display: grid; justify-items: center; }
.account-google-button:empty { min-height: 0; }
.account-google-loading { margin: 4px 0; text-align: center; font-size: .9rem; }
.account-sync { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
.account-sync > div { display: flex; align-items: center; gap: 8px; font-weight: 650; }
.account-sync p { margin: 0; }
.account-sync > div ion-icon { color: #157a78; font-size: 20px; flex: 0 0 auto; }
.account-sync[data-status='pending'] > div ion-icon { color: #ad650e; }
.account-sync-error { width: 100%; font-size: .88rem; padding-block: 4px; }
.account-feature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.account-feature {
  display: grid; gap: 7px; padding: 14px; border-radius: 15px; text-decoration: none; font-weight: 750;
  color: #26325c; background: #edebff; border: 1px solid #d9d4fe;
}
.account-feature.games { color: #584010; background: #fff3d9; border-color: #f2d9a2; }
.account-feature ion-icon { font-size: 22px; }
.account-feature:focus-visible { outline: 3px solid #357faa; outline-offset: 2px; }
.account-actions { display: flex; gap: 3px; flex-wrap: wrap; align-items: center; }
.account-push { width: 100%; padding: 5px 4px; }
.account-notice { border-radius: 12px; padding: 12px; color: #164a57; background: #e7f5fa; }
.account-notice.is-error { color: #71372c; background: #fff0ea; }
.account-notice p { margin: 0; }
.account-notice code, .account-sync-error code { display: inline-block; margin-block-start: 5px; overflow-wrap: anywhere; font-size: .82rem; }
:global(html[data-mk-theme="dark"]) .account-panel { --account-edge: #3e5266; --account-card: #182637; }
</style>
