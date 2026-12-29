<template>
  <ion-page :dir="ar ? 'rtl' : 'ltr'" :lang="ar ? 'ar' : 'en'">
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="id ? '/tabs/shared-notes' : '/tabs/notes'" /></ion-buttons>
        <ion-title>{{ t('الملاحظات المشاركة', 'Shared spiritual notes') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <main class="social-page">
        <p v-if="!accountsEnabled">{{ t('المشاركة غير متاحة على هذه النسخة.', 'Sharing is unavailable on this build.') }}</p>
        <section v-else-if="!verifiedAccount(accountUser)" class="social-card">
          <p>{{ t('يلزم تسجيل الدخول بحساب ذي بريد إلكتروني مؤكَّد لفتح الملاحظات أو التعليق.', 'Use an account with a verified email to share notes or reply.') }}</p>
          <ion-button @click="account">{{ t('حسابي', 'My account') }}</ion-button>
        </section>
        <template v-else>
          <form v-if="composeDate" class="social-card" @submit.prevent="createInvite">
            <div class="social-banner">
              <div class="social-banner-icon"><IonIcon :icon="paperPlaneOutline" aria-hidden="true" /></div>
              <h1>{{ t('مشاركة ملاحظة', 'Share a note') }}</h1>
              <p><bdi>{{ composeDate }}</bdi></p>
            </div>
            <blockquote>{{ draft || t('يلزم إضافة ملاحظة لهذا اليوم أولًا.', 'Write a note for this date first.') }}</blockquote>
            <label>
              {{ t('البريد الإلكتروني للمرشد أو الصديق', 'Mentor or friend’s account email') }}
              <input v-model="recipient" dir="ltr" type="email" maxlength="254" required />
            </label>
            <p>{{ t('سيتمكّن صاحب هذا الحساب من قراءة الملاحظة والتعليق عليها.', 'This account can read and reply to the note.') }}</p>
            <ion-button type="submit" :disabled="busy || !draft.trim() || !validRecipientEmail(recipient)">
              {{ t('إنشاء دعوة', 'Create invitation') }}
            </ion-button>
          </form>
          <template v-else-if="id">
            <p v-if="loading">{{ t('جارٍ التحميل…', 'Loading…') }}</p>
            <template v-else-if="note">
              <section class="social-card">
                <div class="social-head social-banner">
                  <div>
                    <div class="social-banner-icon"><IonIcon :icon="documentTextOutline" aria-hidden="true" /></div>
                    <h1>{{ t('ملاحظة روحية', 'Spiritual note') }}</h1>
                    <p><bdi>{{ note.date }}</bdi></p>
                  </div>
                  <ion-button v-if="note.active && isOwner" class="note-banner-action" fill="clear" :disabled="busy" @click="revoke">
                    {{ t('إيقاف المشاركة', 'Revoke access') }}
                  </ion-button>
                </div>
                <blockquote>{{ note.text }}</blockquote>
                <p v-if="!note.active">{{ t('انتهت المشاركة.', 'Sharing has ended.') }}</p>
                <template v-else-if="isOwner">
                  <div class="social-invite">
                    <ion-button fill="outline" @click="copyLink">{{ t('مشاركة رابط الدعوة', 'Share invitation link') }}</ion-button>
                    <small dir="ltr">{{ note.recipientEmail }}</small>
                  </div>
                </template>
              </section>
              <section class="social-card" aria-live="polite">
                <h2>{{ t('التعليقات', 'Comments') }}</h2>
                <article v-for="item in replies" :key="item.id" class="social-reply"
                  :class="{ mine: item.authorUid === accountUser?.uid }">
                  <strong>{{ item.authorUid === accountUser?.uid ? t('أنت', 'You')
                    : item.authorUid === note.ownerUid ? t('صاحب الملاحظة', 'Note owner') : t('المدعو', 'Guest') }}</strong>
                  <p>{{ item.body }}</p>
                </article>
                <form v-if="note.active" @submit.prevent="sendReply">
                  <label>
                    {{ t('ردّك', 'Your reply') }}
                    <textarea v-model="reply" rows="3" maxlength="4000" />
                  </label>
                  <ion-button type="submit" :disabled="busy || !reply.trim()">{{ t('إرسال', 'Send') }}</ion-button>
                </form>
              </section>
            </template>
          </template>
          <template v-else>
            <section v-for="group in shelves" :key="group.title" class="social-card note-shelf" :class="group.class">
              <h2><IonIcon :icon="group.icon" aria-hidden="true" /> {{ group.title }}</h2>
              <p v-if="!group.notes.length">{{ t('لا توجد ملاحظات هنا.', 'No notes here yet.') }}</p>
              <ion-button v-for="item in group.notes" :key="item.id" expand="block" fill="outline" :router-link="'/tabs/shared-notes/' + item.id">
                {{ item.date }} · {{ item.text.slice(0, 50) }}
              </ion-button>
            </section>
          </template>
          <p v-if="message" role="status">{{ message }}</p>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useAppLanguage } from '@/composables/useAppLanguage'
import { computed, ref, watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import { useRoute, useRouter } from 'vue-router'
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue'
import { documentTextOutline, mailOpenOutline, paperPlaneOutline } from 'ionicons/icons'
import { accountUser, accountsEnabled, verifiedAccount } from '@/services/accountAuth'
import {
  addNoteComment, createNoteShare, listenNoteComments, listenNoteInbox, listenSharedNote,
  revokeNoteShare, shareNoteLink, validRecipientEmail, type NoteComment, type SharedNote,
} from '@/services/sharedSpiritualNotes'
import { getDailyNote } from '@/utils/spiritualNotesStore'
import '@/theme/account-social.css'

const route = useRoute()
const router = useRouter()
const { language: appLanguage } = useAppLanguage()
const ar = computed(() => appLanguage.value === 'ar')
const t = (arabic: string, english: string) => ar.value ? arabic : english
const id = computed(() => route.name === 'SharedNoteThread' ? String(route.params.id ?? '') : '')
const composeDate = computed(() => typeof route.query.compose === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.compose) ? route.query.compose : '')
const incoming = ref<SharedNote[]>([])
const outgoing = ref<SharedNote[]>([])
const shelves = computed(() => [
  { title: t('مشاركة معي', 'Shared with me'), notes: incoming.value, icon: mailOpenOutline, class: 'inbox' },
  { title: t('شاركتها', 'Shared by me'), notes: outgoing.value, icon: paperPlaneOutline, class: 'outbox' },
])
const note = ref<SharedNote | null>(null)
const replies = ref<NoteComment[]>([])
const draft = ref('')
const recipient = ref('')
const reply = ref('')
const busy = ref(false)
const loading = ref(false)
const message = ref('')
const isOwner = computed(() => !!note.value && note.value.ownerUid === accountUser.value?.uid)

function account() {
  void router.push({ name: 'Account', query: { returnTo: route.fullPath } })
}

watch([id, composeDate, accountUser], ([thread, date, user], _, onCleanup) => {
  note.value = null
  replies.value = []
  incoming.value = []
  outgoing.value = []
  draft.value = ''
  reply.value = ''
  message.value = ''
  loading.value = false
  if (!accountsEnabled || !verifiedAccount(user)) return
  const stops: (() => void)[] = []
  let active = true
  onCleanup(() => { active = false; stops.forEach(stop => stop()) })
  const unavailable = () => {
    if (!active) return
    loading.value = false
    note.value = null
    replies.value = []
    message.value = t('الملاحظة غير متاحة لهذا الحساب.', 'This note is unavailable to this account.')
  }
  if (thread) {
    loading.value = true
    stops.push(listenSharedNote(thread, value => {
      if (!active) return
      loading.value = false
      if (!value) return unavailable()
      note.value = value
    }, unavailable))
    stops.push(listenNoteComments(thread, items => { if (active) replies.value = items }, unavailable))
  } else if (date) {
    void getDailyNote(date).then(value => { if (active) draft.value = value }).catch(unavailable)
  } else {
    stops.push(listenNoteInbox(true, items => { if (active) incoming.value = items }, unavailable))
    stops.push(listenNoteInbox(false, items => { if (active) outgoing.value = items }, unavailable))
  }
}, { immediate: true })

async function action(work: () => Promise<unknown>) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try { await work() } catch (error) {
    console.error(error)
    message.value = t('تعذّر إكمال العملية. يُرجى التحقق من البريد والاتصال.', 'Unable to complete the action. Check the email and connection.')
  } finally { busy.value = false }
}

function createInvite() {
  return action(async () => {
    const thread = await createNoteShare(composeDate.value, draft.value, recipient.value)
    await router.replace({ name: 'SharedNoteThread', params: { id: thread } })
  })
}
function sendReply() {
  return action(async () => { await addNoteComment(id.value, reply.value); reply.value = '' })
}
function revoke() {
  return action(async () => revokeNoteShare(id.value))
}
function copyLink() {
  return action(async () => {
    await shareNoteLink(id.value, t('دعوة لقراءة ملاحظة روحية', 'Spiritual note invitation'))
    if (!Capacitor.isNativePlatform()) {
      message.value = t('تم نسخ الرابط.', 'Link copied.')
    }
  })
}
</script>

<style scoped>
.note-banner-action { --color: #fff; }
.note-shelf.inbox { border-top: 3px solid #48a296; }
.note-shelf.outbox { border-top: 3px solid #7963af; }
.note-shelf h2 { display: flex; align-items: center; gap: 8px; }
.note-shelf h2 ion-icon { color: var(--social-accent); }
</style>
