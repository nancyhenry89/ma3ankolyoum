import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import {
  GoogleAuthProvider, OAuthProvider, linkWithCredential, linkWithPopup, onIdTokenChanged,
  signInWithCredential, signInWithPopup, signOut, type AuthCredential, type User,
} from 'firebase/auth'
import { shallowRef } from 'vue'
import { removeCompetitionDevice } from '@/utils/pushNotifications'
import { auth, ensureAnonAuth, pendingGuestSignIn } from '@/lib/firebase'
import { activateProfile, hasLocalAccountProfile, setSyncPaused, startAccountSync, syncAccount } from '@/services/accountSync'

export type LoginProvider = 'google' | 'apple'
export const accountUser = shallowRef<User | null>(null)
export const accountsEnabled = import.meta.env.VITE_ENABLE_ACCOUNTS === 'true'
export const showAccountEntry = accountsEnabled && import.meta.env.VITE_SHOW_ACCOUNT_ENTRY === 'true'

export function verifiedAccount(user: User | null) {
  return !!user && !user.isAnonymous && !!user.email && user.emailVerified
}

function accountOf(user: User | null) {
  return user && !user.isAnonymous ? user : null
}

export async function initialiseAccounts() {
  const hadLocalAccount = hasLocalAccountProfile()
  if (!accountsEnabled && !hadLocalAccount) return

  await auth.authStateReady()
  const current = accountOf(auth.currentUser)
  await activateProfile(current?.uid ?? null)
  if (!accountsEnabled) return

  accountUser.value = current
  if (current && !hadLocalAccount) window.dispatchEvent(new Event('mk:account-restored'))
  onIdTokenChanged(auth, user => {
    if (accountUser.value?.uid === user?.uid) accountUser.value = accountOf(user)
  })
  startAccountSync()
  if (current) void syncAccount()
}

function canFallback(error: unknown) {
  const code = (error as { code?: string }).code
  return code === 'auth/credential-already-in-use' || code === 'auth/provider-already-linked'
}

async function authenticateCredential(credential: AuthCredential, guest: User | null) {
  if (guest) {
    try {
      return (await linkWithCredential(guest, credential)).user
    } catch (error) {
      if (!canFallback(error)) throw error
    }
  }
  return (await signInWithCredential(auth, credential)).user
}

async function authenticate(provider: LoginProvider, returning = false) {
  const guest = !returning && auth.currentUser?.isAnonymous ? auth.currentUser : null
  const oauth = provider === 'google' ? new GoogleAuthProvider() : new OAuthProvider('apple.com')
  oauth.addScope('email')
  if (provider === 'apple') oauth.addScope('name')

  if (Capacitor.isNativePlatform()) {
    const result = provider === 'google'
      ? await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })
      : await FirebaseAuthentication.signInWithApple({ skipNativeAuth: Capacitor.getPlatform() === 'ios' })
    const token = result.credential
    if (!token?.idToken && !token?.accessToken) {
      throw Object.assign(new Error('Missing provider credentials'), { code: 'account/missing-provider-credentials' })
    }
    const credential = provider === 'google'
      ? GoogleAuthProvider.credential(token.idToken, token.accessToken)
      : new OAuthProvider('apple.com').credential({
        idToken: token.idToken, accessToken: token.accessToken, rawNonce: token.nonce,
      })
    return authenticateCredential(credential, guest)
  }

  if (guest) {
    try {
      return (await linkWithPopup(guest, oauth)).user
    } catch (error) {
      if (!canFallback(error)) throw error
      const credential = provider === 'google'
        ? GoogleAuthProvider.credentialFromError(error as Parameters<typeof GoogleAuthProvider.credentialFromError>[0])
        : OAuthProvider.credentialFromError(error as Parameters<typeof OAuthProvider.credentialFromError>[0])
      if (credential) return (await signInWithCredential(auth, credential)).user
      // Apple credentials can be single-use. Start a new sign-in from the next user gesture.
      throw Object.assign(new Error('Sign in again with this provider'), { code: 'account/retry-existing-account' })
    }
  }
  return (await signInWithPopup(auth, oauth)).user
}

async function finishSignIn(getUser: () => Promise<User>) {
  if (!accountsEnabled) throw new Error('Accounts unavailable')
  const syncPaused = setSyncPaused(true)
  try {
    // Launch the provider from the click. Waiting for a sync can expire browser popup activation.
    const [user] = await Promise.all([getUser(), syncPaused])
    try {
      await activateProfile(user.uid)
      accountUser.value = user
    } catch (cause) {
      throw Object.assign(new Error('Could not open the local account profile', { cause }), { code: 'account/local-profile' })
    }
  } finally {
    await setSyncPaused(false)
  }
  return syncAccount()
}

export function signInAccount(provider: LoginProvider, returning = false) {
  return finishSignIn(() => authenticate(provider, returning))
}

export function signInWithGoogleIdToken(idToken: string) {
  return finishSignIn(async () => {
    await auth.authStateReady()
    await pendingGuestSignIn()
    const guest = auth.currentUser?.isAnonymous ? auth.currentUser : null
    return authenticateCredential(GoogleAuthProvider.credential(idToken), guest)
  })
}

export async function signOutAccount() {
  await syncAccount()
  if (Capacitor.isNativePlatform() && accountUser.value) await removeCompetitionDevice(accountUser.value.uid)
  await setSyncPaused(true)
  try {
    if (Capacitor.isNativePlatform()) await FirebaseAuthentication.signOut().catch(console.warn)
    await signOut(auth)
    await activateProfile(null)
    accountUser.value = null
    void ensureAnonAuth()
  } finally {
    await setSyncPaused(false)
  }
}
