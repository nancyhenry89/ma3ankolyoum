<!-- SpiritualNotesCard.vue -->
<template>
  <section class="nrCard mkNoCapture" :dir="dir" :lang="lang">
    <!-- Header -->
    <header class="nrHeader">
      <div class="nrTitleWrap">
        <div class="nrTitle">{{ ui.title }}</div>
        <div class="nrSubtitle">{{ ui.subtitle }}</div>
      </div>

      <ion-button size="small" fill="clear" class="nrDetailsBtn" @click="goDetails">
        {{ ui.openDetails }}
      </ion-button>
    </header>

    <!-- Debug Note (only when ?debugNote=1) -->
    <div v-if="isDebugNote" class="nrDebug">
      <div class="nrDebugTitle">⚙️ Debug Note</div>

      <div class="nrDebugRow">
        <div class="nrDebugLabel">{{ ui.debugTodayLabel }}</div>
        <div class="nrDebugValue">
          {{ effectiveTodayISO }}
          <span v-if="fakeToday" class="nrDebugHint">{{ ui.debugFake }}</span>
        </div>
      </div>

      <div class="nrDebugBtns">
        <ion-button size="small" fill="outline" @click="resetFakeToday">{{ ui.debugRealToday }}</ion-button>
        <ion-button size="small" fill="outline" @click="shiftFakeDay(-1)">{{ ui.debugYesterday }}</ion-button>
        <ion-button size="small" fill="outline" @click="shiftFakeDay(1)">{{ ui.debugTomorrow }}</ion-button>
        <ion-button size="small" fill="outline" @click="shiftFakeDay(-7)">{{ ui.debugMinus7 }}</ion-button>
        <ion-button size="small" fill="outline" @click="shiftFakeDay(7)">{{ ui.debugPlus7 }}</ion-button>

        <ion-button size="small" color="danger" fill="outline" @click="hardResetNotes">
          {{ ui.debugResetAll }}
        </ion-button>
      </div>
    </div>

    <!-- Reminder banner -->
    <div v-if="hasAnyReminder" class="nrBanner">
      <div class="nrBannerTop">
        <div class="nrBannerTitle">
          <span class="nrWarnIcon">✨</span>
          <span>{{ ui.reminders }}</span>
        </div>
        <div class="nrBannerCount">{{ reminders.length }}</div>
      </div>

      <div class="nrBannerGrid">
        <div v-for="r in reminders" :key="r.key" class="nrBannerItem">
          <span class="nrCross">♰</span>
          <span class="nrBannerText">{{ r.text }}</span>
        </div>
      </div>
    </div>

    <div class="nrTrackDates" :aria-label="isArabic ? 'يوم المتابعة' : 'Tracking day'">
      <button type="button" :aria-pressed="!trackingYesterday" @click="trackingYesterday = false">
        {{ isArabic ? 'اليوم' : 'Today' }}
      </button>
      <button type="button" :aria-pressed="trackingYesterday" @click="trackingYesterday = true">
        {{ isArabic ? 'أمس' : 'Yesterday' }}
      </button>
    </div>

    <!-- Daily prayers -->
    <div class="nrSection">
      <div class="nrSectionHead">
        <div class="nrSectionTitle">{{ ui.daily }}</div>
        <div class="nrSectionHint">{{ ui.dailyHint }}</div>
      </div>

      <div class="nrGrid3">
        <!-- Morning -->
        <div class="nrBtnWrap">
          <button type="button" class="nrBtn" :class="{ on: doneToday.morning }" @click="toggle('morning')">
            <span class="nrBtnIcon">♰</span>
            <span class="nrBtnText">{{ ui.morning }}</span>
          </button>
          <span
  v-if="habitCountsToday.morning > 0"
  class="nrBadge"
  role="button"
  tabindex="0"
  @click.stop="openHabitPopover($event, 'morning')"
  @keydown.enter.stop="openHabitPopover($event, 'morning')"
>
  {{ habitCountsToday.morning }}
</span>

        </div>

        <!-- Bible -->
        <div class="nrBtnWrap">
          <button type="button" class="nrBtn" :class="{ on: doneToday.bible }" @click="toggle('bible')">
            <span class="nrBtnIcon">♰</span>
            <span class="nrBtnText">{{ ui.bible }}</span>
          </button>

          <span
            v-if="habitCountsToday.bible > 0"
            class="nrBadge"
            role="button"
            tabindex="0"
            @click.stop="openHabitPopover($event, 'bible')"
            @keydown.enter.stop="openHabitPopover($event, 'bible')"
            aria-label="Bible count"
          >
            {{ habitCountsToday.bible }}
          </span>
        </div>

        <!-- Sleep -->
        <div class="nrBtnWrap">
          <button type="button" class="nrBtn" :class="{ on: doneToday.sleep }" @click="toggle('sleep')">
            <span class="nrBtnIcon">♰</span>
            <span class="nrBtnText">{{ ui.sleep }}</span>
          </button>

          <span
            v-if="habitCountsToday.sleep > 0"
            class="nrBadge"
            role="button"
            tabindex="0"
            @click.stop="openHabitPopover($event, 'sleep')"
            @keydown.enter.stop="openHabitPopover($event, 'sleep')"
            aria-label="Sleep count"
          >
            {{ habitCountsToday.sleep }}
          </span>
        </div>
      </div>
    </div>

    <!-- Weekly / Monthly (side-by-side) -->
    <div class="nrSection">
      <div class="nrRows2">
        <!-- Communion -->
        <div class="nrRow">
          <div class="nrRowTop">
            <div class="nrRowLabel">{{ ui.communion }}</div>
            <div class="nrMeta">{{ ui.last }} {{ lastCommunionLabel }}</div>
          </div>

          <div class="nrWideWrap">
            <button
              type="button"
              class="nrBtnWide"
              :class="{ on: communionDoneToday, danger: communionOverdue }"
              @click="toggle('communion')"
            >
              <span class="nrBtnWideIcon">♰</span>
              <span class="nrBtnWideText">{{ ui.communionBtn }}</span>
              <span class="nrBtnWideState" v-if="communionDoneToday">{{ ui.done }}</span>
            </button>

            <span
              v-if="habitCountsToday.communion > 0"
              class="nrBadgeWide"
              role="button"
              tabindex="0"
              @click.stop="openHabitPopover($event, 'communion')"
              @keydown.enter.stop="openHabitPopover($event, 'communion')"
              aria-label="Communion count"
            >
              {{ habitCountsToday.communion }}
            </span>
          </div>
        </div>

        <!-- Confession -->
        <div class="nrRow">
          <div class="nrRowTop">
            <div class="nrRowLabel">{{ ui.confession }}</div>
            <div class="nrMeta">{{ ui.last }} {{ lastConfessionLabel }}</div>
          </div>

          <div class="nrWideWrap">
            <button
              type="button"
              class="nrBtnWide"
              :class="{ on: confessionDoneToday, danger: confessionOverdue }"
              @click="toggle('confession')"
            >
              <span class="nrBtnWideIcon">♰</span>
              <span class="nrBtnWideText">{{ ui.confessionBtn }}</span>
              <span class="nrBtnWideState" v-if="confessionDoneToday">{{ ui.done }}</span>
            </button>

            <span
              v-if="habitCountsToday.confession > 0"
              class="nrBadgeWide"
              role="button"
              tabindex="0"
              @click.stop="openHabitPopover($event, 'confession')"
              @keydown.enter.stop="openHabitPopover($event, 'confession')"
              aria-label="Confession count"
            >
              {{ habitCountsToday.confession }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <section class="nrSection nrHabits">
      <div class="nrHabitsHead">
        <h3 class="nrSectionTitle">{{ isArabic ? 'عادات روحية' : 'Spiritual habits' }}</h3>
        <button class="nrHabitAdd" type="button" @click="openHabitEditor()">
          <span aria-hidden="true">＋</span> {{ isArabic ? 'إضافة عادة روحية' : 'Add spiritual habit' }}
        </button>
      </div>

      <div v-if="activeHabits.length" class="nrHabitList">
        <div v-for="habit in activeHabits" :key="habit.key" class="nrPersonalHabit">
          <button class="nrHabitCheck" type="button" :aria-pressed="customHabitDone(habit.key)"
            :disabled="pendingHabits.has(habit.key)" @click="toggle(habit.key)">
            <span class="nrHabitMark" aria-hidden="true">{{ customHabitDone(habit.key) ? '✓' : '' }}</span>
            <span>
              <strong>{{ habit.label }}</strong>

            </span>
          </button>
          <button class="nrHabitMore" type="button"
            :aria-label="isArabic ? 'تعديل ' + habit.label : 'Edit ' + habit.label"
            @click="openHabitEditor(habit)">⋯</button>
        </div>
      </div>

      <details v-if="archivedHabits.length" class="nrArchived">
        <summary>{{ isArabic ? 'العادات المؤرشفة' : 'Archived habits' }}</summary>
        <div v-for="habit in archivedHabits" :key="habit.key" class="nrPersonalHabit">
          <span>{{ habit.label }}</span>
          <div class="nrHabitActions">
            <button class="nrHabitMore" type="button" :disabled="addingHabit" @click="archiveHabit(habit.key, false)">
              {{ isArabic ? 'استعادة' : 'Restore' }}
            </button>
            <button class="nrHabitMore nrHabitDelete" type="button" :disabled="addingHabit" @click="requestHabitDeletion(habit.key)">
              {{ isArabic ? 'حذف' : 'Delete' }}
            </button>
          </div>
        </div>
      </details>

      <ion-modal :is-open="habitEditorOpen" :dir="dir" @didDismiss="habitEditorOpen = false">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ habitEditorTitle }}</ion-title>
            <ion-buttons slot="end">
              <ion-button :disabled="addingHabit" @click="habitEditorOpen = false">
                {{ isArabic ? 'إلغاء' : 'Cancel' }}
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding">
          <form class="nrHabitForm" :dir="dir" @submit.prevent="saveHabit">
            <label>
              {{ isArabic ? 'اسم العادة' : 'Habit name' }}
              <input v-model="habitName" type="text" :dir="dir" maxlength="80" required />
            </label>
            <p v-if="habitError" role="alert">{{ habitError }}</p>
            <ion-button type="submit" expand="block" :disabled="!habitName.trim() || addingHabit">
              {{ isArabic ? 'حفظ' : 'Save habit' }}
            </ion-button>
            <div v-if="editHabitKey" class="nrHabitActions editor-actions">
              <ion-button type="button" fill="outline" :disabled="addingHabit" @click="archiveHabit(editHabitKey, true)">
                {{ isArabic ? 'أرشفة العادة' : 'Archive habit' }}
              </ion-button>
              <ion-button type="button" fill="outline" color="danger" :disabled="addingHabit" @click="requestHabitDeletion(editHabitKey)">
                {{ isArabic ? 'حذف العادة' : 'Delete habit' }}
              </ion-button>
            </div>
          </form>
        </ion-content>
      </ion-modal>
      <ion-alert
        :is-open="habitToDelete !== null"
        :header="isArabic ? 'حذف العادة الروحية؟' : 'Delete this spiritual habit?'"
        :message="isArabic ? 'سيتم حذف العادة وسجل المتابعة الخاص بها.' : 'This removes the habit and its check-in history.'"
        :buttons="deleteHabitButtons"
        @didDismiss="habitToDelete = null"
      />
      <p v-if="habitError && !habitEditorOpen" role="alert">{{ habitError }}</p>
    </section>

    <!-- Today note -->
    <div class="nrSection today-note">
      <div class="nrSectionHead">
        <div class="nrSectionTitle">{{ ui.noteTitle }}</div>
      </div>

      <textarea class="nrTextarea" :value="todayNote" @input="onTodayNoteInput" :placeholder="ui.notePlaceholder" />
      <div class="nrSaved" v-if="savedPulse">{{ ui.saved }}</div>
      <ion-button v-if="accountsEnabled" fill="clear" size="small" :disabled="!todayNote.trim() || sharingNote"
        @click="shareNote">{{ isArabic ? 'شارك الملاحظة' : 'Share this note' }}</ion-button>
      <p v-if="shareNoteError" role="alert">{{ shareNoteError }}</p>
    </div>

    <!-- ✅ Popover for counts -->
    <ion-popover
      :is-open="countPopoverOpen"
      :event="countPopoverEvent"
      @didDismiss="countPopoverOpen = false"
      class="nrCountPopover"
      translucent
      side="top"
      alignment="center"
    >
    <div
  class="nrCountPopInner"
  :dir="isArabic ? 'rtl' : 'ltr'"
  :style="{ textAlign: isArabic ? 'right' : 'left' }"
>
  {{ countPopoverText }}
</div>
    </ion-popover>
  </section>
</template>

<script setup lang="ts">
import { IonAlert, IonButton, IonButtons, IonContent, IonHeader, IonModal, IonPopover, IonTitle, IonToolbar } from "@ionic/vue";
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { accountsEnabled } from "@/services/accountAuth";

import {
  getHabitDays,
  addHabitDay,
  removeHabitDay,
  getDailyNote,
  setDailyNote,
  clearAllNotesStorage,
  listCustomHabits,
  addCustomHabit,
  editCustomHabit,
  setCustomHabitArchived,
  deleteCustomHabit,
  type CustomHabit,
  type CustomHabitKey,
  type TrackedHabitKey,
  type HabitKey,
} from "@/utils/spiritualNotesStore";

import {
  addDaysISO,
  lastDoneISO,
  isWeeklyOverdue,
  isMonthlyOverdue,
  isPersonalHabitDue,
} from "@/utils/spiritualNotesLogic";

/** ✅ NEW: Firebase today counts */
import {
  listenTodayHabitCounts,
  setTodayHabitState,
  peopleTextHabit,
  type HabitCountKey,
} from "@/services/habitCounts";

const props = defineProps<{ todayISO: string; lang: "ar" | "en" }>();

const isArabic = computed(() => props.lang !== "en");
const dir = computed(() => (isArabic.value ? "rtl" : "ltr"));
const lang = computed(() => (isArabic.value ? "ar" : "en"));

const ui = computed(() => {
  if (!isArabic.value) {
    return {
      title: "Spiritual Notes",
      subtitle: "Daily prayers, Bible, communion, confession",
      openDetails: "Details",
      reminders: "God is calling you 🤍",
      daily: "Daily",
      dailyHint: "Tap ♰ when completed",
      morning: "Morning",
      bible: "Bible",
      sleep: "Night",
      communion: "Communion (Weekly)",
      confession: "Confession (Monthly)",
      communionBtn: "Communion",
      confessionBtn: "Confession",
      done: "Done ✓",
      last: "Last:",
      never: "Not recorded",
      noteTitle: "Today’s note",
      notePlaceholder: "Write a short note…",
      saved: "Saved ✓",
      reminderMorningOne: "🌅 I’m waiting to hear your voice in the morning",
      reminderMorningMany: (n: number) =>
        `🌅 Morning prayer was missed for ${n} day${n === 1 ? "" : "s"}… I’m waiting to hear you today`,
      reminderSleepOne: "🌙 Don’t forget to talk to Me at night",
      reminderSleepMany: (n: number) =>
        `🌙 Night prayer was missed for ${n} day${n === 1 ? "" : "s"}… don’t forget Me today`,
      reminderBibleOne: "📖 A gentle reminder to listen to My word today",
      reminderBibleMany: (n: number) =>
        `📖 Bible reading was missed for ${n} day${n === 1 ? "" : "s"}… I’m waiting to speak with you today`,
      reminderCommunion: "🍞 A week has passed — I want to give you My Body and Blood",
      reminderConfession: "🙏 A month has passed — I want to forgive your sins… go to your father of confession soon",
      debugTodayLabel: "Effective today:",
      debugFake: "(fake)",
      debugRealToday: "Real today",
      debugYesterday: "Today = yesterday",
      debugTomorrow: "Today = tomorrow",
      debugMinus7: "-7 days",
      debugPlus7: "+7 days",
      debugResetAll: "Clear notes",
    };
  }

  return {
    title: "النوتة الروحية",
    subtitle: "باكر + الكتاب المقدس + نوم + تناول + اعتراف ",
    openDetails: "التفاصيل",
    reminders: "ربنا بينادي عليك 🤍",
    daily: "يومي",
    dailyHint: "اضغط ♰ بعد الانتهاء",
    morning: "باكر",
    bible: "الكتاب المقدس",
    sleep: "نوم",
    communion: "تناول (أسبوعي)",
    confession: "اعتراف (شهري)",
    communionBtn: "تناول",
    confessionBtn: "اعتراف",
    done: "تم ✓",
    last: "آخر مرة:",
    never: "غير مسجل",
    noteTitle: "نوتة اليوم",
    notePlaceholder: "اكتب ملاحظة قصيرة…",
    saved: "تم الحفظ ✓",
    reminderMorningOne: "🌅 أنا مستني أسمع صوتك الصبح",
    reminderMorningMany: (n: number) =>
      `🌅 باكر فاتت من ${n} ${n === 1 ? "يوم" : "أيام"}… أنا مستني أسمع صوتك النهارده`,
    reminderSleepOne: "🌙 متنساش تكلّمني بالليل",
    reminderSleepMany: (n: number) =>
      `🌙 صلاة النوم فاتت من ${n} ${n === 1 ? "يوم" : "أيام"}… متنساش تكلّمني النهارده`,
    reminderBibleOne: "📖 بفكّرك تسمعني النهارده",
    reminderBibleMany: (n: number) =>
      `📖 الكتاب المقدس فات منك ${n} ${n === 1 ? "يوم" : "أيام"}… أنا مشتاق أكلّمك النهارده`,
    reminderCommunion: "🍞 فات أسبوع وأنا عايز أديك جسدي ودمي",
    reminderConfession: "🙏 فات شهر وأنا عايز أغفرلك خطاياك… روح لأبونا في أقرب وقت",
    debugTodayLabel: "اليوم المستخدم:",
    debugFake: "(وهمي)",
    debugRealToday: "اليوم الحقيقي",
    debugYesterday: "اليوم = أمس",
    debugTomorrow: "اليوم = بكرة",
    debugMinus7: "-7 أيام",
    debugPlus7: "+7 أيام",
    debugResetAll: "مسح النوتة",
  };
});

const router = useRouter();
const route = useRoute();

function goDetails() {
  router.push({ path: "/notes", query: { lang: props.lang, date: props.todayISO } });
}

/** debug */
const isDebugNote = computed(() => route.query.debugNote === "1");
const fakeToday = ref<string | null>(null);
const effectiveTodayISO = computed(() =>
  isDebugNote.value ? (fakeToday.value ?? props.todayISO) : props.todayISO
);

const trackingYesterday = ref(false);
const trackingDate = computed(() =>
  trackingYesterday.value ? addDaysISO(effectiveTodayISO.value, -1) : effectiveTodayISO.value
);
watch(effectiveTodayISO, () => { trackingYesterday.value = false; });

const customHabits = ref<CustomHabit[]>([]);
const customDays = ref<Partial<Record<CustomHabitKey, string[]>>>({});
const pendingHabits = ref(new Set<TrackedHabitKey>());
const habitName = ref("");
const addingHabit = ref(false);
const habitError = ref("");

function customHabitDone(key: CustomHabitKey) {
  return customDays.value[key]?.includes(trackingDate.value) ?? false;
}

async function loadCustomHabits() {
  customHabits.value = await listCustomHabits();
  for (const habit of customHabits.value) {
    customDays.value[habit.key] = await getHabitDays(habit.key);
  }
}

const activeHabits = computed(() => customHabits.value.filter(habit => !habit.archived));
const archivedHabits = computed(() => customHabits.value.filter(habit => habit.archived));
const habitEditorOpen = ref(false);
const editHabitKey = ref<CustomHabitKey | null>(null);
const habitEditorTitle = computed(() => editHabitKey.value
  ? (isArabic.value ? "تعديل العادة الروحية" : "Edit spiritual habit")
  : (isArabic.value ? "إضافة عادة روحية" : "Add spiritual habit"));

const habitToDelete = ref<CustomHabitKey | null>(null);
const deleteHabitButtons = computed(() => [
  { text: isArabic.value ? "إلغاء" : "Cancel", role: "cancel" },
  { text: isArabic.value ? "حذف نهائي" : "Delete habit and history", role: "destructive",
    handler: () => { void removeHabit(); return false; } },
]);

function requestHabitDeletion(key: CustomHabitKey) {
  if (!addingHabit.value && !pendingHabits.value.has(key)) habitToDelete.value = key;
}

async function removeHabit() {
  const key = habitToDelete.value;
  if (!key || addingHabit.value || pendingHabits.value.has(key)) return;
  addingHabit.value = true;
  habitError.value = "";
  try {
    customHabits.value = await deleteCustomHabit(key);
    delete customDays.value[key];
    if (editHabitKey.value === key) habitEditorOpen.value = false;
  } catch {
    habitError.value = isArabic.value ? "تعذّر حذف العادة." : "Unable to delete the habit.";
  } finally {
    addingHabit.value = false;
    habitToDelete.value = null;
  }
}

function openHabitEditor(habit?: CustomHabit) {
  editHabitKey.value = habit?.key ?? null;
  habitName.value = habit?.label ?? "";
  habitError.value = "";
  habitEditorOpen.value = true;
}

async function archiveHabit(key: CustomHabitKey, archived: boolean) {
  if (addingHabit.value) return;
  addingHabit.value = true;
  habitError.value = "";
  try {
    customHabits.value = await setCustomHabitArchived(key, archived);
    habitEditorOpen.value = false;
  } catch {
    habitError.value = isArabic.value ? "تعذّر حفظ التغيير." : "Unable to save the change.";
  } finally {
    addingHabit.value = false;
  }
}

async function saveHabit() {
  if (!habitName.value.trim() || addingHabit.value) return;
  addingHabit.value = true;
  habitError.value = "";
  try {
    customHabits.value = editHabitKey.value
      ? await editCustomHabit(editHabitKey.value, habitName.value)
      : await addCustomHabit(habitName.value, effectiveTodayISO.value);
    habitEditorOpen.value = false;
  } catch (error) {
    if (error instanceof Error && error.message === "duplicate-habit") {
      habitError.value = isArabic.value ? "يوجد عادة بهذا الاسم." : "A habit already uses this name.";
    } else {
      habitError.value = isArabic.value ? "تعذّر حفظ العادة." : "Unable to save the habit.";
    }
  } finally {
    addingHabit.value = false;
  }
}

function shiftFakeDay(delta: number) {
  const base = fakeToday.value ?? props.todayISO;
  fakeToday.value = addDaysISO(base, delta);
}
function resetFakeToday() {
  fakeToday.value = null;
}

/** state */
const habits = ref<Record<HabitKey, string[]>>({
  morning: [],
  bible: [],
  sleep: [],
  communion: [],
  confession: [],
});

const todayNote = ref("");
const savedPulse = ref(false);

const sharingNote = ref(false);
const shareNoteError = ref("");

async function shareNote() {
  if (sharingNote.value || !todayNote.value.trim()) return;
  sharingNote.value = true;
  shareNoteError.value = "";
  try {
    const date = effectiveTodayISO.value;
    await setDailyNote(date, todayNote.value);
    await router.push({ name: "SharedNotes", query: { compose: date } });
  } catch (error) {
    console.error(error);
    shareNoteError.value = isArabic.value ? "تعذّر حفظ الملاحظة." : "Unable to save the note.";
  } finally { sharingNote.value = false; }
}

/** global first day ever in notes (any habit) */
const notesStartISO = computed(() => {
  const all = [
    ...habits.value.morning,
    ...habits.value.bible,
    ...habits.value.sleep,
    ...habits.value.communion,
    ...habits.value.confession,
  ]
    .filter(Boolean)
    .sort();
  return all.length ? all[0] : null;
});

const hasAnyHistory = computed(() => !!notesStartISO.value);

async function loadNotes() {
  const date = effectiveTodayISO.value;
  habits.value.morning = await getHabitDays("morning");
  habits.value.bible = await getHabitDays("bible");
  habits.value.sleep = await getHabitDays("sleep");
  habits.value.communion = await getHabitDays("communion");
  habits.value.confession = await getHabitDays("confession");

  const note = await getDailyNote(date);
  if (date === effectiveTodayISO.value && !pendingNoteWrites.has(date)) todayNote.value = note;
  await loadCustomHabits();
  habits.value = { ...habits.value };
}

onMounted(() => {
  void loadNotes();
  window.addEventListener("mk:account-restored", loadNotes);
});
onBeforeUnmount(() => window.removeEventListener("mk:account-restored", loadNotes));

watch(
  () => props.todayISO,
  () => {
    if (!isDebugNote.value) fakeToday.value = null;
    loadNotes();
  }
);

watch(effectiveTodayISO, loadNotes);

const doneToday = computed(() => {
  const date = trackingDate.value;
  return {
    morning: habits.value.morning.includes(date),
    bible: habits.value.bible.includes(date),
    sleep: habits.value.sleep.includes(date),
  };
});

const communionDoneToday = computed(() => habits.value.communion.includes(trackingDate.value));
const confessionDoneToday = computed(() => habits.value.confession.includes(trackingDate.value));

function isBuiltInHabit(key: TrackedHabitKey): key is HabitKey {
  return !key.startsWith("custom_");
}

async function toggle(key: TrackedHabitKey) {
  if (pendingHabits.value.has(key)) return;
  const date = trackingDate.value;
  const builtIn = isBuiltInHabit(key);
  pendingHabits.value.add(key);
  habitError.value = "";
  try {
    const days = builtIn ? habits.value[key] : customDays.value[key] ?? [];
    const updated = days.includes(date)
      ? await removeHabitDay(key, date)
      : await addHabitDay(key, date);
    if (builtIn) {
      habits.value[key] = updated;
      void syncHabitCount(key, date, updated.includes(date));
    } else {
      customDays.value[key] = updated;
    }
  } catch (error) {
    console.error(error);
    habitError.value = isArabic.value ? "تعذّر حفظ المتابعة." : "Unable to save progress.";
  } finally {
    pendingHabits.value.delete(key);
  }
}

/** overdue */
const communionOverdue = computed(
  () => isWeeklyOverdue(habits.value.communion, effectiveTodayISO.value).overdue
);
const confessionOverdue = computed(
  () => isMonthlyOverdue(habits.value.confession, effectiveTodayISO.value).overdue
);

const lastCommunionLabel = computed(() => lastDoneISO(habits.value.communion) || ui.value.never);
const lastConfessionLabel = computed(() => lastDoneISO(habits.value.confession) || ui.value.never);

/** Missed streak */
function missedStreakEndingYesterday(days: string[], todayISO: string) {
  const start = notesStartISO.value;
  if (!start) return 0;
  if (todayISO <= start) return 0;

  let count = 0;
  let cur = addDaysISO(todayISO, -1);

  while (cur >= start) {
    if (days.includes(cur)) break;
    count++;
    cur = addDaysISO(cur, -1);
  }
  return count;
}

const reminders = computed(() => {
  const list: Array<{ key: string; text: string }> = [];
  const t = effectiveTodayISO.value;

  for (const habit of activeHabits.value) {
    if (isPersonalHabitDue(customDays.value[habit.key] ?? [], habit.createdOn, t)) {
      list.push({ key: habit.key, text: isArabic.value ? `حان وقت: ${habit.label}` : `Due: ${habit.label}` });
    }
  }

  if (!hasAnyHistory.value) return list;

  const mMorning = missedStreakEndingYesterday(habits.value.morning, t);
  if (mMorning === 1) list.push({ key: "morn1", text: ui.value.reminderMorningOne });
  else if (mMorning > 1) list.push({ key: "mornN", text: ui.value.reminderMorningMany(mMorning) });

  const mSleep = missedStreakEndingYesterday(habits.value.sleep, t);
  if (mSleep === 1) list.push({ key: "sleep1", text: ui.value.reminderSleepOne });
  else if (mSleep > 1) list.push({ key: "sleepN", text: ui.value.reminderSleepMany(mSleep) });

  const mBible = missedStreakEndingYesterday(habits.value.bible, t);
  if (mBible === 1) list.push({ key: "bible1", text: ui.value.reminderBibleOne });
  else if (mBible > 1) list.push({ key: "bibleN", text: ui.value.reminderBibleMany(mBible) });

  if (communionOverdue.value) list.push({ key: "com", text: ui.value.reminderCommunion });
  if (confessionOverdue.value) list.push({ key: "conf", text: ui.value.reminderConfession });

  return list;
});

const hasAnyReminder = computed(() => reminders.value.length > 0);

/** Note autosave */
const pendingNoteWrites = new Map<string, number>();
function onTodayNoteInput(event: Event) {
  const value = (event.target as HTMLTextAreaElement).value;
  const date = effectiveTodayISO.value;
  todayNote.value = value;
  window.clearTimeout(pendingNoteWrites.get(date));
  const timer = window.setTimeout(async () => {
    try {
      await setDailyNote(date, value);
      if (date === effectiveTodayISO.value && pendingNoteWrites.get(date) === timer) {
        savedPulse.value = true;
        window.setTimeout(() => (savedPulse.value = false), 650);
      }
    } catch (error) {
      console.error(error);
    } finally {
      if (pendingNoteWrites.get(date) === timer) pendingNoteWrites.delete(date);
    }
  }, 450);
  pendingNoteWrites.set(date, timer);
}

/** hard reset */
async function hardResetNotes() {
  for (const timer of pendingNoteWrites.values()) window.clearTimeout(timer);
  pendingNoteWrites.clear();
  await clearAllNotesStorage();
  fakeToday.value = null;
  await loadNotes();
}

/* =========================================================
   ✅ Firebase Today Counters (counts only)
========================================================= */

type Keys = HabitCountKey; // 'morning'|'bible'|'sleep'|'communion'|'confession'

const habitCountsToday = ref<Record<Keys, number>>({
  morning: 0,
  bible: 0,
  sleep: 0,
  communion: 0,
  confession: 0,
});

const pendingCounts = new Map<string, Promise<void>>();

let unsubHabitCounts: any = null;

function attachHabitCountsListener() {
  unsubHabitCounts?.();

  const dateISO = trackingDate.value;
  const keys: Keys[] = ["morning", "bible", "sleep", "communion", "confession"];

  habitCountsToday.value = { morning: 0, bible: 0, sleep: 0, communion: 0, confession: 0 };
  unsubHabitCounts = listenTodayHabitCounts(dateISO, keys, (counts) => {
    habitCountsToday.value = { ...habitCountsToday.value, ...counts };
  });
}

onMounted(() => {
  attachHabitCountsListener();
});

watch(trackingDate, () => {
  attachHabitCountsListener();
});

onBeforeUnmount(() => {
  unsubHabitCounts?.();
  unsubHabitCounts = null;
});

async function syncHabitCount(key: HabitKey, date: string, done: boolean) {
  const requestKey = `${date}:${key}`;
  const previous = pendingCounts.get(requestKey) ?? Promise.resolve();
  const request = previous.then(() => setTodayHabitState(date, key, done)).catch(console.error);
  pendingCounts.set(requestKey, request);
  await request;
  if (pendingCounts.get(requestKey) === request) pendingCounts.delete(requestKey);
}

/* =========================================================
   ✅ Popover text + open
========================================================= */

const countPopoverOpen = ref(false);
const countPopoverEvent = ref<any>(null);
const countPopoverText = ref("");

function openHabitPopover(ev: any, key: Keys) {
  const n = Number(habitCountsToday.value[key] || 0);
  countPopoverText.value = peopleTextHabit(key, n, isArabic.value ? 'ar' : 'en');
  countPopoverEvent.value = ev;
  countPopoverOpen.value = true;
}
</script>

  
<style scoped>
.nrTrackDates, .nrHabitsHead { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block: 10px; }
.nrTrackDates button, .nrHabitMore {
  border: 1px solid var(--mk-border, #d1dddd);
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--mk-card, white);
  color: var(--mk-text, #183c3e);
  font: inherit;
}
.nrTrackDates button[aria-pressed="true"] { background: var(--mk-accent, #18736c); color: #142427; }
.nrHabitsHead { justify-content: space-between; }
.nrHabitsHead h3 { margin: 0; }
.nrHabitAdd {
  display: inline-flex; align-items: center; gap: 5px; padding: 8px 12px; border-radius: 10px;
  background: var(--mk-accent, #18736c); color: #132529; font: inherit; font-weight: 750;
}
.nrHabitList, .nrHabitForm { display: grid; gap: 8px; }
.nrPersonalHabit {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  border: 1px solid var(--mk-border, #d1dddd); border-radius: 12px; padding: 6px 8px;
}
.nrHabitCheck { display: flex; align-items: center; gap: 10px; flex: 1; text-align: start; background: transparent; color: inherit; font: inherit; }
.nrHabitCheck strong, .nrHabitCheck small { display: block; overflow-wrap: anywhere; }
.nrHabitCheck small { opacity: .8; }
.nrHabitMark { display: grid; place-items: center; border: 1px solid var(--mk-accent, #18736c); border-radius: 50%; width: 25px; height: 25px; flex: 0 0 25px; }
.nrHabitCheck[aria-pressed="true"] .nrHabitMark { background: var(--mk-accent, #18736c); color: #132529; }
.nrHabitForm label { display: grid; gap: 6px; }
.nrHabitForm input {
  width: 100%; padding: 10px 12px; color: var(--ion-text-color); background: var(--ion-background-color);
  border: 1px solid var(--ion-color-medium); border-radius: 8px; font: inherit; text-align: start;
}
.nrArchived { margin-block-start: 12px; }
.nrHabitActions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.nrHabitActions.editor-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.nrHabitActions.editor-actions ion-button { margin-inline: 0; }
.nrHabitDelete { color: #a23341; border-color: #ecc4cb; background: #fff1f3; }
.nrArchived summary { cursor: pointer; }

  /* =========================
     Debug
  ========================= */
  .nrDebug {
    margin: 0 0 14px 0;
    padding: 12px;
    border-radius: 16px;
    border: 1px dashed rgba(255, 170, 80, 0.35);
    background: rgba(255, 255, 255, 0.06);
  }
  :global(.home.theme-light) .nrDebug {
    background: rgba(255, 255, 255, 0.75);
    border-color: rgba(24, 42, 68, 0.10);
  }
  .nrDebugTitle { font-weight: 1000; margin-bottom: 10px; }
  .nrDebugRow { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
  .nrDebugLabel { font-weight: 900; opacity: .85; }
  .nrDebugValue { font-weight: 900; opacity: .85; }
  .nrDebugHint { margin-inline-start: 6px; font-size: 12px; opacity: .7; }
  .nrDebugBtns { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
  
  /* =========================
     Card
  ========================= */
  .nrCard{
    padding: 12px 12px;
    border-radius: 18px;
  
    border: 1px solid rgba(40,214,204,0.22);
    background:
      radial-gradient(720px 220px at 18% 0%, rgba(40,214,204,0.18), transparent 62%),
      rgba(255,255,255,0.08);
  
    color: var(--mk-text, #f5f7fa);
    box-shadow:
      0 18px 42px rgba(0,0,0,0.30),
      0 0 0 2px rgba(40,214,204,0.06);
  
    backdrop-filter: blur(10px);
    font-family: "Noto Kufi Arabic", system-ui, sans-serif;
  }
  .today-note{display: none;}
  :global(.home.theme-light) .nrCard{
    background:
      radial-gradient(720px 220px at 18% 0%, rgba(40,214,204,0.14), transparent 62%),
      rgba(255,255,255,0.78);
    border-color: rgba(24,42,68,0.10);
    color: var(--mk-text, #0b1f33);
    box-shadow:
      0 14px 30px rgba(0,0,0,0.08),
      0 0 0 2px rgba(40,214,204,0.07);
  }
  
  /* =========================
     Header
  ========================= */
  .nrHeader{
    display:flex;
    justify-content:space-between;
    align-items:flex-start;
    gap:12px;
    margin-bottom: 8px;
  }
  .nrTitle{ font-weight: 1000; font-size: 16px; }
  .nrSubtitle{ font-weight: 800; font-size: 12px; opacity: .75; margin-top:2px; }
  
  /* Details button */
  .nrDetailsBtn{
    --padding-start: 0;
    --padding-end: 0;
  
    font-weight: 1000;
    font-size: 12px;
    letter-spacing: 0;
  
    display: inline-flex;
    align-items: center;
    gap: 6px;
  
    padding: 6px 12px;
    border-radius: 999px;
  
    color: #fff;
    background: #253045;
  
    border: 1px solid rgba(40,214,204,0.35);
    box-shadow:
      0 8px 18px rgba(40,214,204,0.18),
      inset 0 0 0 1px rgba(255,255,255,0.35);
  
    transition: transform 0.15s ease, box-shadow 0.2s ease, background 0.2s ease;
    font-family: "Noto Kufi Arabic", system-ui, sans-serif;
  }
  :global(.home.theme-dark) .nrDetailsBtn{
    color: #eafffd;
    background:
      radial-gradient(320px 120px at 20% 0%, rgba(40,214,204,0.18), transparent 60%),
      rgba(0,0,0,0.28);
    border-color: rgba(40,214,204,0.45);
    box-shadow:
      0 10px 22px rgba(0,0,0,0.45),
      0 0 0 1px rgba(40,214,204,0.20);
  }
  .nrDetailsBtn:hover{
    box-shadow:
      0 12px 26px rgba(40,214,204,0.28),
      inset 0 0 0 1px rgba(255,255,255,0.45);
  }
  .nrDetailsBtn:active{ transform: scale(0.96); }
  .nrDetailsBtn::after{
    content: "›";
    font-size: 16px;
    line-height: 1;
    opacity: 0.7;
    margin-inline-start: 2px;
  }
  
  /* =========================
     Banner (Reminders)
  ========================= */
  .nrBanner{
    border-radius: 16px;
    padding: 10px 10px;
    border: 1px dashed rgba(40,214,204,0.40);
    background: linear-gradient(135deg, rgb(214 77 40 / 14%), rgba(255, 255, 255, 0.06));
    box-shadow: 0 14px 26px rgba(0,0,0,0.10);
    margin-bottom: 10px;
  }
  :global(.home.theme-light) .nrBanner{
    background: linear-gradient(135deg, rgba(40,214,204,0.14), rgba(255,255,255,0.78));
    box-shadow: 0 10px 20px rgba(0,0,0,0.07);
  }
  .nrBannerTop{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:10px;
    margin-bottom: 8px;
  }
  .nrBannerTitle{
    display:flex;
    align-items:center;
    gap:10px;
    font-weight: 1000;
    font-size: 14px;
  }
  .nrWarnIcon{ font-size: 16px; }
  .nrBannerCount{
    min-width: 30px;
    height: 26px;
    border-radius: 999px;
    display:flex;
    align-items:center;
    justify-content:center;
    font-weight: 1000;
    border: 1px solid rgba(40,214,204,0.28);
    background: rgba(40,214,204,0.12);
  }
  .nrBannerGrid{
    display:grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  @media (max-width: 520px){
    .nrBannerGrid{ grid-template-columns: 1fr; }
  }
  .nrBannerItem{
    display:flex;
    align-items:center;
    gap:10px;
    padding: 9px 9px;
    border-radius: 14px;
    border: 1px solid rgba(255,255,255,0.10);
    background: rgba(255,255,255,0.06);
  }
  :global(.home.theme-light) .nrBannerItem{
    background: rgba(255,255,255,0.72);
    border-color: rgba(24,42,68,0.10);
  }
  .nrCross{
    width: 26px;
    height: 26px;
    border-radius: 12px;
    display:flex;
    align-items:center;
    justify-content:center;
    font-size: 15px;
    background: rgba(40,214,204,0.14);
    border: 1px solid rgba(40,214,204,0.28);
  }
  .nrBannerText{
    font-weight: 900;
    opacity: .92;
    line-height: 1.35;
    font-size: 13px;
  }
  
  /* =========================
     Sections
  ========================= */
  .nrSection{ margin-top: 30px; }
  .nrSectionHead{
    display:flex;
    justify-content:space-between;
    align-items:baseline;
    gap:10px;
    margin-bottom: 8px;
  }
  .nrSectionTitle{ font-weight: 1000; font-size: 14px; }
  .nrSectionHint{ font-weight: 900; font-size: 12px; opacity:.7; }
  
  /* =========================
     Daily (3 buttons)
  ========================= */
  .nrGrid3{
    display:grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  @media (max-width: 420px){
    .nrGrid3{ grid-template-columns: 1fr; }
  }
  
  /* wrapper ensures badge doesn't affect layout */
  .nrBtnWrap{
    position: relative;
    display: block;
  }
  .nrBtnWrap .nrBtn{
    width: 100%;
  }
  
  .nrBtn{
    height: 42px;
    border-radius: 16px;
    border: 1px solid rgba(255,255,255,0.10);
    background: rgba(255,255,255,0.06);
    display:flex;
    align-items:center;
    justify-content:center;
    gap:8px;
    color: inherit;
    font-weight: 1000;
    font-size: 13px;
    box-shadow: 0px 1px 22px 4px rgb(139 139 139 / 18%);
    transition: transform .16s ease, box-shadow .16s ease, background .16s ease, border-color .16s ease;
  }
  :global(.home.theme-light) .nrBtn{
    background: rgba(0,0,0,0.03);
    border-color: rgba(24,42,68,0.10);
    box-shadow: 0 10px 22px rgba(0,0,0,0.08);
  }
  .nrBtnIcon{ opacity: .55; font-size: 16px; }
  .nrBtn.on{
    background: rgba(40,214,204,0.16);
    border-color: rgba(40,214,204,0.40);
  }
  .nrBtn.on .nrBtnIcon{ opacity: 1; }
  
  /* =========================
     Weekly/Monthly layout
  ========================= */
  .nrRows2{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  @media (max-width: 520px){
    .nrRows2{ grid-template-columns: 1fr; }
  }
  .nrRow{
    border-radius: 16px;
    padding: 10px 10px;
    border: 1px solid rgba(255,255,255,0.10);
    background: rgba(255,255,255,0.06);
  }
  :global(.home.theme-light) .nrRow{
    background: rgba(0,0,0,0.03);
    border-color: rgba(24,42,68,0.10);
  }
  
  .nrRowTop{
    display:flex;
    justify-content:space-between;
    align-items:baseline;
    gap:10px;
    margin-bottom: 10px;
  }
  .nrRowLabel{ font-weight: 1000; font-size: 13px; }
  .nrMeta{
    font-weight: 900;
    font-size: 12px;
    opacity:.75;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 48%;
  }
  
  /* wide wrap ensures badge doesn't affect layout */
  .nrWideWrap{
    position: relative;
    display: block;
  }
  .nrWideWrap .nrBtnWide{
    width: 100%;
  }
  
  .nrBtnWide{
    height: 44px;
    border-radius: 16px;
    border: 1px solid rgba(40,214,204,0.30);
    background: rgba(255,255,255,0.08);
    color: inherit;
    font-weight: 1000;
    display:flex;
    align-items:center;
    justify-content:center;
    gap:10px;
    box-shadow: 0 12px 26px rgba(0,0,0,0.18);
    transition: transform .16s ease, box-shadow .16s ease, border-color .16s ease;
  }
  :global(.home.theme-light) .nrBtnWide{
    background:
      radial-gradient(520px 160px at 20% 0%, rgba(40,214,204,0.14), transparent 62%),
      rgba(0,0,0,0.03);
    border-color: rgba(24,42,68,0.12);
    box-shadow: 0 10px 22px rgba(0,0,0,0.08);
  }
  .nrBtnWideIcon{ font-size: 18px; opacity: .85; }
  .nrBtnWideText{ font-size: 13px; }
  .nrBtnWideState{
    font-size: 12px;
    padding: 2px 10px;
    border-radius: 999px;
    border: 1px solid rgba(40,214,204,0.30);
    background: rgba(40,214,204,0.12);
  }
  .nrBtnWide.on{
    border-color: rgba(40,214,204,0.55);
    background: rgba(40,214,204,0.20);
    box-shadow: 0 14px 34px rgba(40,214,204,0.16);
  }
  .nrBtnWide.danger{
    border-color: rgba(255, 170, 80, 0.55);
    background:
      radial-gradient(520px 160px at 20% 0%, rgba(255,170,80,0.18), transparent 62%),
      rgba(255, 170, 80, 0.12);
  }
  .nrBtnWide:active{ transform: scale(0.98); }
  
  /* =========================
     Badges (NO duplicates)
  ========================= */
  .nrBadge,
  .nrBadgeWide{
    position: absolute;
    top: -10px;
    inset-inline-end: -10px;
    z-index: 5;
  
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    border-radius: 999px;
  
    border: 1px solid rgba(40,214,204,0.35);
    background: #0b1f33;
    color: #fff;
  
    font-size: 12px;
    font-weight: 1000;
  
    display: inline-flex;
    align-items: center;
    justify-content: center;
  
    cursor: pointer;
    user-select: none;
  }
  .nrBadgeWide{
    min-width: 24px;
    height: 24px;
    padding: 0 7px;
  }
  :global(.home.theme-light) .nrBadge,
  :global(.home.theme-light) .nrBadgeWide{
    background: rgba(255,255,255,0.95);
    color:#0b1f33;
    border-color: rgba(24,42,68,0.12);
  }
  
  /* =========================
     Note (keep, even if hidden)
  ========================= */
  .nrTextarea{
    width: 100%;
    min-height: 80px;
    border-radius: 16px;
    padding: 10px 12px;
    border: 1px solid #20b2aa75;
    background: rgba(255,255,255,0.06);
    color: inherit;
    font-weight: 900;
    outline: none;
    resize: vertical;
    font-size: 13px;
  }
  :global(.home.theme-light) .nrTextarea{
    background: rgba(255,255,255,0.85);
    border-color: rgba(24,42,68,0.10);
    color: var(--mk-text, #0b1f33);
  }
  .nrSaved{
    margin-top: 8px;
    font-weight: 900;
    font-size: 12px;
    opacity: .8;
  }
  
  /* =========================
     Popover
  ========================= */
  .nrCountPopover::part(content){
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.14);
    background: rgba(12,18,26,0.92);
    box-shadow: 0 18px 42px rgba(0,0,0,0.45);
  }
  :global(.home.theme-light) .nrCountPopover::part(content){
    background: rgba(255,255,255,0.95);
    border-color: rgba(24,42,68,0.10);
    box-shadow: 0 14px 30px rgba(0,0,0,0.10);
  }
  .nrCountPopInner{
    padding: 10px 12px;
    font-weight: 1000;
    font-size: 15px;
    color: #fff;
    white-space: nowrap;

  }
  .nrCountPopInner{

  unicode-bidi: plaintext;
}

  :global(.home.theme-light) .nrCountPopInner{
    color: #0b1f33;

  }
  </style>
  
  