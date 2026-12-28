import {
  addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp,
  updateDoc, where, type Timestamp,
} from 'firebase/firestore'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { auth, db } from '@/lib/firebase'
import { verifiedAccount } from '@/services/accountAuth'

export type SharedNote = {
  id: string
  ownerUid: string
  recipientEmail: string
  text: string
  date: string
  active: boolean
  createdAt?: Timestamp
}

export type NoteComment = {
  id: string
  authorUid: string
  body: string
  createdAt?: Timestamp
}

const shares = collection(db, 'sharedSpiritualNotes')
const sharedNote = (id: string) => doc(shares, id)
const comments = (id: string) => collection(sharedNote(id), 'comments')
const emailPattern = /^[^ @]+@[^ @]+\.[^ @]+$/

function identity() {
  const user = auth.currentUser
  if (!user || !verifiedAccount(user) || !user.email) throw new Error('verified-account-required')
  return { uid: user.uid, email: user.email.toLowerCase() }
}

export function validRecipientEmail(email: string) {
  const value = email.trim().toLowerCase()
  return value.length <= 254 && emailPattern.test(value)
}

export async function createNoteShare(date: string, text: string, email: string) {
  const user = identity()
  const recipientEmail = email.trim().toLowerCase()
  const body = text.trim()
  if (!validRecipientEmail(recipientEmail) || recipientEmail === user.email) throw new Error('invalid-recipient')
  if (!body || body.length > 20000 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('invalid-note')
  const document = await addDoc(shares, {
    ownerUid: user.uid,
    recipientEmail,
    text: body,
    date,
    active: true,
    createdAt: serverTimestamp(),
  })
  return document.id
}

export function listenNoteInbox(incoming: boolean, update: (notes: SharedNote[]) => void, error: (error: Error) => void) {
  const user = identity()
  const selection = incoming
    ? query(shares, where('recipientEmail', '==', user.email), where('active', '==', true))
    : query(shares, where('ownerUid', '==', user.uid))
  return onSnapshot(selection, snapshot => {
    const notes = snapshot.docs.map(item => ({ ...item.data(), id: item.id } as SharedNote))
    update(notes.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)))
  }, error)
}

export function listenSharedNote(id: string, update: (note: SharedNote | null) => void, error: (error: Error) => void) {
  identity()
  return onSnapshot(sharedNote(id), snapshot => {
    update(snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } as SharedNote : null)
  }, error)
}

export function listenNoteComments(id: string, update: (comments: NoteComment[]) => void, error: (error: Error) => void) {
  identity()
  return onSnapshot(query(comments(id), orderBy('createdAt')), snapshot => {
    update(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as NoteComment)))
  }, error)
}

export async function addNoteComment(id: string, message: string) {
  const user = identity()
  const body = message.trim()
  if (!body || body.length > 4000) return
  await addDoc(comments(id), { authorUid: user.uid, body, createdAt: serverTimestamp() })
}

export async function revokeNoteShare(id: string) {
  identity()
  await updateDoc(sharedNote(id), { active: false })
}

export async function shareNoteLink(id: string, title: string) {
  const base = Capacitor.isNativePlatform()
    ? (import.meta.env.VITE_ACCOUNT_WEB_URL || 'https://ma3ankolyoum.org/')
    : window.location.href
  const url = new URL(base)
  url.hash = `/tabs/shared-notes/${encodeURIComponent(id)}`
  if (Capacitor.isNativePlatform()) await Share.share({ title, url: url.href })
  else await navigator.clipboard.writeText(url.href)
}
