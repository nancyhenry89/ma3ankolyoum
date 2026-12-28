/// <reference types="@capacitor-firebase/messaging" />
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.nancyhenry.ma3ankolyoum',
  appName: 'معاً كل يوم',
  webDir: 'dist',
  server: {
    // cleartext مش ضروري لو كله https، بس سيبيه احتياطيًا
    cleartext: true,
    allowNavigation: [
      'nancyhenry89.github.io',
      'docs.google.com',
      '*.googleusercontent.com',
      "youtube.com",
      "*.youtube.com",
      "www.youtube.com",
      "youtu.be",
      "googlevideo.com",
      "*.googlevideo.com",
      "youtube-nocookie.com",
      "*.youtube-nocookie.com",
    ]
  },
  ios: {
    allowsInlineMediaPlayback: true,
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    FirebaseMessaging: { presentationOptions: ['alert', 'badge', 'sound'] },
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com', 'apple.com'],
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      // optional:
      // iconColor: '#488AFF',
    },
  }
}

export default config
