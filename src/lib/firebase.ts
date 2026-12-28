// src/lib/firebase.ts
import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectAuthEmulator, getAuth, signInAnonymously, type User } from "firebase/auth";
import { Capacitor } from "@capacitor/core";

import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

const firebaseConfig = {
  apiKey: "AIzaSyAfQbI3s52SlpqX2v_SkvtfYo3TR8pO1io",
  authDomain: "ma3ankolyoum.firebaseapp.com",
  projectId: "ma3ankolyoum",
  storageBucket: "ma3ankolyoum.firebasestorage.app",
  messagingSenderId: "497547591446",
  appId: "1:497547591446:web:7056e59ff94dc0a32dda37",
  measurementId: "G-XCRSJZ6EFT",
};

const accountEmulator = import.meta.env.DEV && import.meta.env.VITE_MA3AN_ACCOUNT_EMULATOR === "true";
const app = initializeApp(accountEmulator
  ? { projectId: "demo-ma3an-accounts", apiKey: "demo-ma3an-accounts", appId: "demo-ma3an-accounts" }
  : firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

if (accountEmulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

let appCheckStarted = false;

// ✅ Web only: App Check (reCAPTCHA v3 SITE KEY)
export function initAppCheckWeb() {
  const isWeb = !Capacitor.isNativePlatform();
  if (accountEmulator || !isWeb || appCheckStarted) return;

  appCheckStarted = true;

  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider("6LfvO08sAAAAAD1YTZBJUBy4filFNestfSL6QrSg"),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (e) {
    console.warn("AppCheck init skipped:", e);
  }
}

let guestSignIn: Promise<User | null> | null = null;

export function pendingGuestSignIn() {
  return guestSignIn;
}

export function ensureAnonAuth() {
  guestSignIn ??= (async () => {
    try {
      await auth.authStateReady();
      if (auth.currentUser) return auth.currentUser;
      const res = await signInAnonymously(auth);
      return res.user;
    } catch (e) {
      console.error("Anonymous sign-in failed:", e);
      return null;
    }
  })().finally(() => { guestSignIn = null; });
  return guestSignIn;
}

export async function ensureAnonymousUser() {
  return ensureAnonAuth();
}
