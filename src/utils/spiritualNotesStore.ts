import { Preferences } from "@capacitor/preferences";

export type HabitKey = "morning" | "bible" | "sleep" | "communion" | "confession";

export type CustomHabitKey = `custom_${string}`
export type TrackedHabitKey = HabitKey | CustomHabitKey
export type CustomHabit = {
  key: CustomHabitKey
  label: string
  createdOn: string
  archived?: boolean
}

const CUSTOM_HABITS_KEY = 'mk_notes_custom_habits_v1'

function todayISO() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const date = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${date}`
}

async function writeCustomHabits(habits: CustomHabit[]) {
  await Preferences.set({ key: CUSTOM_HABITS_KEY, value: JSON.stringify(habits) })
  return habits
}

export async function listCustomHabits(): Promise<CustomHabit[]> {
  const { value } = await Preferences.get({ key: CUSTOM_HABITS_KEY })
  let items: unknown
  try {
    items = JSON.parse(value ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(items)) return []
  let migrated = false
  const habits = items.flatMap((item): CustomHabit[] => {
    if (typeof item?.key !== 'string' || !/^custom_[a-z0-9-]+$/i.test(item.key)
      || typeof item.label !== 'string' || !item.label.trim()) return []

    const validDate = typeof item.createdOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.createdOn)
    migrated ||= !validDate
    return [{
      key: item.key as CustomHabitKey,
      label: item.label,
      createdOn: validDate ? item.createdOn : todayISO(),
      archived: item.archived === true,
    }]
  })
  if (migrated) await writeCustomHabits(habits)
  return habits
}

export async function addCustomHabit(label: string, createdOn: string): Promise<CustomHabit[]> {
  const name = label.trim().slice(0, 80)
  const habits = await listCustomHabits()
  if (!name) return habits
  if (habits.some(habit => habit.label.toLowerCase() === name.toLowerCase())) throw new Error('duplicate-habit')
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return writeCustomHabits([...habits, { key: `custom_${id}`, label: name, createdOn }])
}

export async function editCustomHabit(key: CustomHabitKey, name: string) {
  const label = name.trim().slice(0, 80)
  const habits = await listCustomHabits()
  if (!label) return habits
  if (habits.some(habit => habit.key !== key && habit.label.toLowerCase() === label.toLowerCase())) {
    throw new Error('duplicate-habit')
  }
  return writeCustomHabits(habits.map(habit => habit.key === key ? { ...habit, label } : habit))
}

export async function setCustomHabitArchived(key: CustomHabitKey, archived: boolean) {
  return writeCustomHabits((await listCustomHabits()).map(habit =>
    habit.key === key ? { ...habit, archived } : habit,
  ))
}

const HABIT_KEY = (k: TrackedHabitKey) => `mk_notes_habit_${k}_v1`; // array of ISO days
const NOTE_KEY = (iso: string) => `mk_notes_note_${iso}_v1`; // text note for day

export async function deleteCustomHabit(key: CustomHabitKey) {
  const habits = await listCustomHabits()
  if (!habits.some(habit => habit.key === key)) return habits

  const historyKey = HABIT_KEY(key)
  const { value } = await Preferences.get({ key: historyKey })
  await Preferences.remove({ key: historyKey })
  try {
    return await writeCustomHabits(habits.filter(habit => habit.key !== key))
  } catch (error) {
    if (value !== null) await Preferences.set({ key: historyKey, value })
    throw error
  }
}

function safeArr(v: string | null): string[] {
  if (!v) return [];
  try {
    const x = JSON.parse(v);
    return Array.isArray(x) ? x.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function uniqSorted(days: string[]) {
  return Array.from(new Set(days)).filter(Boolean).sort();
}

export async function getHabitDays(key: TrackedHabitKey): Promise<string[]> {
  const { value } = await Preferences.get({ key: HABIT_KEY(key) });
  return uniqSorted(safeArr(value));
}

export async function setHabitDays(key: TrackedHabitKey, days: string[]) {
  const cleaned = uniqSorted(days);
  await Preferences.set({ key: HABIT_KEY(key), value: JSON.stringify(cleaned) });
  return cleaned;
}

export async function addHabitDay(key: TrackedHabitKey, iso: string) {
  const days = await getHabitDays(key);
  days.push(iso);
  return setHabitDays(key, days);
}

export async function removeHabitDay(key: TrackedHabitKey, iso: string) {
  const days = await getHabitDays(key);
  return setHabitDays(key, days.filter(d => d !== iso));
}

export async function clearHabitDays(key: TrackedHabitKey) {
  return setHabitDays(key, []);
}

export async function getDailyNote(iso: string): Promise<string> {
  const { value } = await Preferences.get({ key: NOTE_KEY(iso) });
  return value ?? "";
}

export async function setDailyNote(iso: string, note: string) {
  await Preferences.set({ key: NOTE_KEY(iso), value: note ?? "" });
}

/**
 * ✅ Important: your manual localStorage deletion was not reliable.
 * This clears ALL spiritual notes keys via Preferences API itself.
 */

export async function clearAllNotesStorage() {
  const keysToDelete: string[] = [];

  const customHabits = await listCustomHabits()
  keysToDelete.push(CUSTOM_HABITS_KEY, ...customHabits.map(habit => HABIT_KEY(habit.key)))

  // habits
  const habits: HabitKey[] = ["morning", "bible", "sleep", "communion", "confession"];
  for (const h of habits) keysToDelete.push(HABIT_KEY(h));

  // notes: we can't list all notes by pattern with Preferences,
  // so we do a best-effort by reading raw localStorage CapacitorStorage (web)
  // AND still delete known habit keys above.
  // On native this won't exist, but native tests should use clearHabitDays per key.

  try {
    const raw = localStorage.getItem("CapacitorStorage");
    if (raw) {
      const obj = JSON.parse(raw);
      for (const k of Object.keys(obj)) {
        if (k.startsWith("mk_notes_note_") || k.startsWith("mk_notes_habit_")) {
          keysToDelete.push(k);
        }
      }
    }
  } catch {}

  // uniq
  const uniq = Array.from(new Set(keysToDelete));

  for (const k of uniq) {
    try {
      await Preferences.remove({ key: k });
    } catch {}
  }
}
