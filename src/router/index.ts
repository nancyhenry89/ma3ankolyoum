// src/router/index.ts
import { createRouter, createWebHashHistory } from '@ionic/vue-router'
import type { RouteRecordRaw } from 'vue-router'
import TabsLayout from '@/layouts/TabsLayout.vue'
const routes: Array<RouteRecordRaw> = [
  // ===== Root =====
  { path: '/', redirect: '/tabs/home' },

  // ===== Tabs wrapper =====
  {
    path: '/tabs',
    component: TabsLayout,
    children: [
      { path: '', redirect: '/tabs/home' },

      // Tabs الرئيسية
      { path: 'home', name: 'Home', component: () => import('@/views/HomePage.vue') },
      { path: 'bible', name: 'Bible', component: () => import('@/views/BiblePage.vue') },
      { path: 'bible-intros', name: 'BibleIntros', component: () => import('@/views/BibleIntrosPage.vue') },
      { path: 'bible-stories', name: 'BibleStories', component: () => import('@/views/BibleStoriesPage.vue') },
      { path: 'books', name: 'Books', component: () => import('@/views/BooksTab.vue') },

      // More / extra pages
      { path: 'noor-alalam', name: 'NoorAlAlam', component: () => import('@/views/NourAlAlamPage.vue') },
      { path: 'coptic-words', name: 'CopticWords', component: () => import('@/views/CopticWordsPage.vue') },
      { path: 'notes', name: 'Notes', component: () => import('@/views/NotesPage.vue') },
      { path: 'engagement', name: 'HomeEngagement', component: () => import('@/views/HomeEngagementPage.vue') },
      { path: 'account', name: 'Account', component: () => import('@/views/AccountPage.vue') },
      { path: 'shared-notes', name: 'SharedNotes', component: () => import('@/views/SharedNotesPage.vue') },
      { path: 'shared-notes/:id', name: 'SharedNoteThread', component: () => import('@/views/SharedNotesPage.vue') },
      { path: 'bible-groups', name: 'BibleGroups', component: () => import('@/views/BibleGroupsPage.vue') },

      // Pages from Home navigations
      { path: 'bible-plan-2027', name: 'BiblePlan2027', component: () => import('@/views/BiblePlan2027Page.vue') },
      { path: 'chapter/:bookKey/:chapter', name: 'Chapter', component: () => import('@/views/ChapterPage.vue') },
      { path: 'saint/:dateISO', name: 'Saint', component: () => import('@/views/SaintPage.vue') },
      {
        path: 'fasting/:dateISO',
        name: 'Fasting',
        component: () => import('@/views/FastingDetailsPage.vue'),
      },
      { path: 'agbia-audio/:date', name: 'AgbiaAudio', component: () => import('@/views/AgbiaAudioPage.vue') },
      { path: 'occasional/:file', name: 'Occasional', component: () => import('@/views/OccasionalPage.vue') },
      { path: 'daily-audio/:iso', name: 'DailyAudio', component: () => import('@/views/DailyAudioPage.vue') },
    ],
  },

  // ===== Legacy redirects (VERY IMPORTANT) =====
  // tabs roots (old -> new)
  { path: '/home', redirect: '/tabs/home' },
  { path: '/bible', redirect: '/tabs/bible' },
  { path: '/bible-intros', redirect: '/tabs/bible-intros' },
  { path: '/bible-stories', redirect: '/tabs/bible-stories' },
  { path: '/noor-alalam', redirect: '/tabs/noor-alalam' },
  { path: '/coptic-words', redirect: '/tabs/coptic-words' },
  { path: '/notes', redirect: '/tabs/notes' },

  // dynamic pages (old -> new) ✅ keep params
  { path: '/chapter/:bookKey/:chapter', redirect: to => `/tabs/chapter/${to.params.bookKey}/${to.params.chapter}` },
  { path: '/saint/:dateISO', redirect: to => `/tabs/saint/${to.params.dateISO}` },
  { path: '/agbia-audio/:date', redirect: to => `/tabs/agbia-audio/${to.params.date}` },
  { path: '/occasional/:file', redirect: to => `/tabs/occasional/${to.params.file}` },
  { path: '/daily-audio/:iso', redirect: to => `/tabs/daily-audio/${to.params.iso}` },

  { path: '/books', redirect: '/tabs/books' },
{ path: '/book/:bookId', component: () => import('@/views/BookTocPage.vue') },
{ path: '/book/:bookId/:chapterId/:sectionId', component: () => import('@/views/BookReaderPage.vue') },
{
  path: "/daily-prayer-new",
  name: "DailyPrayerNew",
  component: () => import("@/views/DailyPrayerPageNew.vue"),
},
{
  path: "/quiz",
  component: () => import("@/views/quiz/QuizJoin.vue"),
},
// router/index.ts
{
  path: "/conferences",
  component: () => import("@/views/conferences/ConferencesPage.vue"),
},
{
  path: "/conference/:id",
  component: () => import("@/views/conferences/ConferenceHomePage.vue"),
},
{
  path: "/conference/:id/questions",
  component: () => import("@/views/conferences/QuestionsPage.vue"),
},
{
  path: '/conference/:id/admin',
  component: () => import('@/views/conferences/AdminConferencePage.vue'),
},
{
  path: '/conference/:id/bible-studies',
  component: () => import('@/views/conferences/BibleStudiesPage.vue'),
},{
  path: '/conference/:id/admin-schedule',
  component: () => import('@/views/conferences/AdminSchedulePage.vue'),
},
{
  path: '/conference/:id',
  component: () => import('@/views/conferences/ConferenceHomePage.vue'),
},{
  path: '/conferences/join',
  component: () => import('@/views/conferences/JoinConferencePage.vue'),
},{
  path: '/conference/:id/links',
  component: () => import('@/views/conferences/LinksPage.vue'),
},
{
  path: '/conference/:id/quotes',
  component: () => import('@/views/conferences/QuotesPage.vue'),
},
{
  path: '/conference/:id/recordings',
  component: () => import('@/views/conferences/RecordingsPage.vue'),
},{
  path: '/conference/:id/schedule',
  component: () => import('@/views/conferences/SchedulePage.vue'),
},
{
  path: "/quiz/screen",
  component: () => import("@/views/quiz/QuizScreen.vue"),
},
{
  path: "/quiz/admin",
  component: () => import("@/views/quiz/QuizAdmin.vue"),
},
  // ===== Fallback =====
  { path: '/:pathMatch(.*)*', redirect: '/tabs/home' }

]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL), // GitHub Pages safe
  routes,
})

router.beforeEach(to => {
  if (to.name === 'Home' && to.query.admin === 'stats') {
    return { name: 'HomeEngagement', query: { date: to.query.date }, replace: true }
  }
})

export default router
