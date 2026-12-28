type Guidance = { ar: string; en: string }

const signInIssues: Record<string, Guidance> = {
  'auth/unauthorized-domain': {
    ar: 'هذا الموقع غير معتمد لتسجيل الدخول. يُرجى إضافة نطاقه في إعدادات Firebase Authentication.',
    en: 'This website is not authorized for sign-in. Add its domain in Firebase Authentication settings.',
  },
  'auth/operation-not-allowed': {
    ar: 'طريقة تسجيل الدخول غير مفعّلة. يُرجى تفعيل Google أو Apple في إعدادات Firebase Authentication.',
    en: 'This sign-in provider is disabled. Enable Google or Apple in Firebase Authentication settings.',
  },
  'auth/invalid-oauth-client-id': {
    ar: 'تعذّر التحقق من إعدادات تسجيل الدخول. يُرجى مراجعة إعدادات OAuth الخاصة بمزوّد الخدمة.',
    en: 'The OAuth client configuration is invalid. Check the sign-in provider settings.',
  },
  'auth/invalid-api-key': {
    ar: 'تعذّر الاتصال بمشروع Firebase. يُرجى مراجعة إعدادات التطبيق.',
    en: 'The Firebase API key configuration is invalid. Check the project settings.',
  },
  'auth/popup-blocked': {
    ar: 'حظر المتصفح نافذة تسجيل الدخول. يُرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم إعادة المحاولة.',
    en: 'The browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  },
  'auth/popup-closed-by-user': {
    ar: 'أُغلقت نافذة تسجيل الدخول قبل الانتهاء. يمكن فتحها مرة أخرى.',
    en: 'The sign-in window closed before completion. Open it again to continue.',
  },
  'auth/cancelled-popup-request': {
    ar: 'أُلغيت نافذة تسجيل الدخول. يمكن إعادة المحاولة.',
    en: 'The sign-in window was cancelled. Try again.',
  },
  'auth/network-request-failed': {
    ar: 'تعذّر الوصول إلى خدمة تسجيل الدخول. يُرجى التحقق من الاتصال بالإنترنت ثم إعادة المحاولة.',
    en: 'The sign-in service could not be reached. Check your internet connection and try again.',
  },
  'auth/account-exists-with-different-credential': {
    ar: 'هذا البريد مرتبط بحساب موجود. يُرجى استخدام طريقة تسجيل الدخول الأصلية.',
    en: 'This email belongs to an existing account. Use its original sign-in provider.',
  },
  'auth/too-many-requests': {
    ar: 'تم إيقاف المحاولات مؤقتًا. يُرجى الانتظار قليلًا ثم إعادة المحاولة.',
    en: 'Sign-in attempts were temporarily limited. Wait a little and try again.',
  },
  'account/retry-existing-account': {
    ar: 'الحساب موجود بالفعل. يُرجى اختيار طريقة تسجيل الدخول نفسها مرة أخرى.',
    en: 'The account already exists. Select the same sign-in provider again.',
  },
  'account/missing-provider-credentials': {
    ar: 'لم تكتمل المصادقة. يُرجى مراجعة إعدادات Google أو Apple على الجهاز.',
    en: 'The provider did not return a credential. Check the Google or Apple configuration on this device.',
  },
  'account/local-profile': {
    ar: 'تم تسجيل الدخول، لكن تعذّر فتح البيانات على الجهاز. يُرجى إعادة فتح التطبيق.',
    en: 'Sign-in succeeded, but the device profile could not be opened. Reopen the app.',
  },
}

const fallback: Guidance = {
  ar: 'تعذّر تسجيل الدخول. يُرجى إعادة المحاولة.',
  en: 'Unable to sign in. Please try again.',
}

export function safeErrorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('code' in error)) return null
  const { code } = error
  if (typeof code === 'number' && Number.isSafeInteger(code)) return String(code)
  return typeof code === 'string' && /^[a-z][a-z0-9/-]{0,63}$/i.test(code) ? code : null
}

export function accountSignInIssue(error: unknown) {
  const code = safeErrorCode(error) ?? 'account/unknown'
  return { code, guidance: Object.hasOwn(signInIssues, code) ? signInIssues[code] : fallback }
}
