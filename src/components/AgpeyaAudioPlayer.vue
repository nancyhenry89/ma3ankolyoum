<template>
  <div class="agpeya-player">
    <audio ref="player" controls preload="none" :src="src" :aria-label="title"
      @play="onPlay" @playing="clearBuffering" @pause="onPause" @waiting="onWaiting" @stalled="onWaiting"
      @emptied="onEmptied" @loadedmetadata="restorePosition" @canplay="restorePosition" @seeked="onSeeked"
      @timeupdate="saveWhilePlaying" @error="onError" @ended="onEnded" />

    <div v-if="issue" class="player-actions">
      <p role="status">{{ issueText }}</p>
      <button type="button" @click="playFromSaved(true)">
        {{ language === 'ar' ? 'إعادة المحاولة' : 'Retry' }}<template v-if="savedTime"> · {{ savedTime }}</template>
      </button>
      <button v-if="issue === 'seek'" type="button" @click="startOver">
        {{ language === 'ar' ? 'التشغيل من البداية' : 'Play from the beginning' }}
      </button>
    </div>
    <div v-else-if="paused && savedTime" class="player-actions">
      <button type="button" @click="playFromSaved(false)">
        {{ language === 'ar' ? 'متابعة من' : 'Resume at' }} {{ savedTime }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ src: string; title: string; language: 'ar' | 'en' }>()
const emit = defineEmits<{ play: [player: HTMLAudioElement] }>()
const player = ref<HTMLAudioElement | null>(null)
const paused = ref(true)
const issue = ref<'buffer' | 'load' | 'seek' | null>(null)
const storageKey = 'mk_agpeya_resume_v1'

// Keep raw audio URLs out of localStorage, including URLs with signed query strings.
const track = Array.from(props.src).reduce((hash, character) =>
  Math.imul(hash ^ character.codePointAt(0)!, 16777619), 2166136261).toString(36)

function readProgress(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {} }
  catch { return {} }
}

const previous = Number(readProgress()[track])
const checkpoint = ref(Number.isFinite(previous) && previous > 0 ? previous : 0)
let pendingSeek: number | null = checkpoint.value || null
let seekStarted = false
let lastWrite = 0
let bufferTimer: number | undefined

const savedTime = computed(() => {
  if (checkpoint.value < 1) return ''
  const seconds = Math.floor(checkpoint.value)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})
const issueText = computed(() => {
  if (issue.value === 'buffer') return props.language === 'ar' ? 'الاتصال بطيء. يمكن المتابعة من آخر موضع.' : 'The connection is slow. Resume from the last position.'
  if (issue.value === 'seek') return props.language === 'ar' ? 'تعذّر الوصول إلى الموضع المحفوظ.' : 'Could not reach the saved position.'
  return props.language === 'ar' ? 'تعذّر تشغيل التسجيل.' : 'Could not play the recording.'
})

function storePosition(position: number) {
  checkpoint.value = position
  lastWrite = Date.now()
  try {
    const entries = readProgress()
    delete entries[track]
    if (position >= 1) entries[track] = position
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(Object.entries(entries).slice(-60))))
  } catch { /* Playback can continue if browser storage is unavailable. */ }
}

function savePosition() {
  const audio = player.value
  if (!audio || pendingSeek !== null || audio.seeking || audio.ended) return
  const time = audio.currentTime
  if (Number.isFinite(time) && time >= 1) storePosition(time)
}

function saveWhilePlaying() {
  const audio = player.value
  if (!audio?.paused && Date.now() - lastWrite >= 3000) savePosition()
}

function restorePosition() {
  const audio = player.value
  if (!audio || pendingSeek === null || seekStarted || audio.readyState < 1) return

  const target = Number.isFinite(audio.duration) ? Math.min(pendingSeek, Math.max(0, audio.duration - .25)) : pendingSeek
  if (Math.abs(audio.currentTime - target) < .25) {
    pendingSeek = null
    return
  }
  try {
    seekStarted = true
    audio.currentTime = target
  } catch {
    seekStarted = false
  }
}

function onSeeked() {
  const audio = player.value
  if (!audio) return
  if (pendingSeek !== null && seekStarted && audio.currentTime < 1 && pendingSeek >= 1 && audio.duration > 1) {
    seekStarted = false
    audio.pause()
    issue.value = 'seek'
    return
  }
  pendingSeek = null
  seekStarted = false
  storePosition(audio.currentTime)
}

function onPlay() {
  const audio = player.value
  if (!audio) return
  emit('play', audio)
  paused.value = false
  restorePosition()
}

function onEmptied() {
  pendingSeek = checkpoint.value || null
  seekStarted = false
}

function clearBuffering() {
  window.clearTimeout(bufferTimer)
  bufferTimer = undefined
  if (issue.value === 'buffer') issue.value = null
}

function onPause() {
  paused.value = true
  clearBuffering()
  savePosition()
}

function onWaiting() {
  if (player.value?.paused || bufferTimer !== undefined || issue.value) return
  bufferTimer = window.setTimeout(() => {
    bufferTimer = undefined
    savePosition()
    if (!player.value?.paused) issue.value = 'buffer'
  }, 10000)
}

function onError() {
  savePosition()
  clearBuffering()
  issue.value = 'load'
  paused.value = true
}

function onEnded() {
  clearBuffering()
  pendingSeek = null
  seekStarted = false
  paused.value = true
  storePosition(0)
}

function playFromSaved(reload: boolean) {
  const audio = player.value
  if (!audio) return
  if (reload) {
    savePosition()
    pendingSeek = checkpoint.value || null
    seekStarted = false
    audio.load()
  }
  issue.value = null
  restorePosition()
  void audio.play().catch((error: DOMException) => {
    if (error.name !== 'AbortError') onError()
  })
}

function startOver() {
  pendingSeek = null
  seekStarted = false
  storePosition(0)
  player.value?.load()
  playFromSaved(false)
}

onMounted(() => window.addEventListener('pagehide', savePosition))
onBeforeUnmount(() => {
  savePosition()
  player.value?.pause()
  clearBuffering()
  window.removeEventListener('pagehide', savePosition)
})
</script>

<style scoped>
.agpeya-player audio { width: 100%; display: block; }
.player-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; }
.player-actions p { flex: 0 0 100%; margin: 0; text-align: center; color: #184654; font-size: .9rem; }
.player-actions button {
  min-height: 34px;
  padding: 4px 12px;
  border-radius: 10px;
  background: #e0f3ee;
  color: #164842;
  font: 700 .9rem/1.5 var(--mk-ui-font);
}
</style>
