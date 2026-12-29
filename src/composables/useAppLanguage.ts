import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

type Language = 'ar' | 'en'

function isLanguage(value: unknown): value is Language {
  return value === 'ar' || value === 'en'
}

const savedLanguage = ref<Language>(localStorage.getItem('mk_lang') === 'en' ? 'en' : 'ar')

export function syncAppLanguage() {
  savedLanguage.value = localStorage.getItem('mk_lang') === 'en' ? 'en' : 'ar'
  document.documentElement.lang = savedLanguage.value
}

export function setAppLanguage(language: Language) {
  const changed = localStorage.getItem('mk_lang') !== language
  if (changed) localStorage.setItem('mk_lang', language)
  syncAppLanguage()
  if (changed) window.dispatchEvent(new CustomEvent('mk:lang-changed', { detail: language }))
}

export function useAppLanguage() {
  const route = useRoute()
  const router = useRouter()
  const language = computed(() => isLanguage(route.query.lang) ? route.query.lang : savedLanguage.value)

  async function selectLanguage(next: Language) {
    const { path, query, hash } = route
    if (isLanguage(query.lang) && query.lang !== next) {
      await router.replace({ path, query: { ...query, lang: next }, hash })
    }
    setAppLanguage(next)
  }

  return { language, selectLanguage }
}
