import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import {
  GoogleAuthProvider, OAuthProvider, linkWithCredential, linkWithPopup, onIdTokenChanged,
  signInWithCredential, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { shallowRef } from 'vue'
import { removeCompetitionDevice } from '@/utils/pushNotifications'
import { auth, ensureAnonAuth } from '@/lib/firebase'
import { activateProfile, setSyncPaused, startAccountSync, syncAccount } from '@/services/accountSync'

export type LoginProvider = 'google' | 'apple'
export const accountUser = shallowRef<User | null>(null)
export const accountsEnabled = import.meta.env.VITE_ENABLE_ACCOUNTS === 'true'

export function verifiedAccount(user: User | null) {
  return !!user && !user.isAnonymous && !!user.email && user.emailVerified
}

function accountOf(user: User | null) {
  return user && !user.isAnonymous ? user : null
}

export async function initialiseAccounts() {
  if (!accountsEnabled) return
  await auth.authStateReady()
  const current = accountOf(auth.currentUser)
  await activateProfile(current?.uid ?? null)
  accountUser.value = current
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

async function authenticate(provider: LoginProvider) {
  const guest = auth.currentUser?.isAnonymous ? auth.currentUser : null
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
    if (guest) {
      try {
        return (await linkWithCredential(guest, credential)).user
      } catch (error) {
        if (!canFallback(error)) throw error
      }
    }
    return (await signInWithCredential(auth, credential)).user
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

export async function signInAccount(provider: LoginProvider, returning = false) {
  if (!accountsEnabled) throw new Error('Accounts unavailable')
  await setSyncPaused(true)
  try {
    const user = returning
      ? await (async () => {
        if (auth.currentUser?.isAnonymous) await signOut(auth)
        return authenticate(provider)
      })()
      : await authenticate(provider)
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
