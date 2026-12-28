<template>
  <div class="standings">
    <p v-if="!places.length" class="standings-empty">
      {{ arabic ? 'تظهر النتائج بعد إكمال أول جولة.' : 'Results appear after the first round is completed.' }}
    </p>
    <ol v-else class="standings-list" :aria-label="arabic ? 'الترتيب حسب النقاط' : 'Ranking by score'">
      <li v-for="entry in places" :key="entry.uid" class="standings-row"
        :data-place="entry.place" :class="{ 'is-you': entry.uid === viewer }">
        <span class="standings-place" :aria-label="arabic ? `المركز ${entry.place}` : `Place ${entry.place}`">
          {{ entry.place }}
        </span>
        <span class="standings-name">
          <strong dir="auto">{{ entry.name }}</strong>
          <small v-if="entry.uid === viewer || entry.detail">
            {{ entry.uid === viewer ? (arabic ? 'أنت' : 'You') : '' }}<template v-if="entry.uid === viewer && entry.detail"> · </template>{{ entry.detail }}
          </small>
        </span>
        <span class="standings-score">
          <b dir="ltr">{{ entry.total === undefined ? entry.points : `${entry.points} / ${entry.total}` }}</b>
          <small v-if="entry.total === undefined">{{ arabic ? 'نقاط' : 'pts' }}</small>
        </span>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type Entry = { uid: string; name: string; points: number; total?: number; detail?: string }
const props = defineProps<{ entries: Entry[]; viewer: string; arabic: boolean }>()
const places = computed(() => {
  const entries = [...props.entries].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
  let place = 1
  return entries.map((entry, index) => {
    if (index && entry.points !== entries[index - 1].points) place = index + 1
    return { ...entry, place }
  })
})
</script>

<style scoped>
.standings-list { list-style: none; padding: 0; margin: 8px 0 0; display: grid; gap: 6px; }
.standings-row {
  --place-bg: #e8edf8;
  --place-ink: #334968;
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: var(--social-row, #f6f8fc);
  border: 1px solid var(--social-border, #dde5f0);
  border-radius: 11px;
}
.standings-row[data-place='1'] { --place-bg: #ffe3a3; --place-ink: #594011; }
.standings-row[data-place='2'] { --place-bg: #dce9fb; --place-ink: #254c78; }
.standings-row[data-place='3'] { --place-bg: #f7daca; --place-ink: #6d3725; }
.standings-row.is-you { border-color: var(--social-accent, #2c7490); }
.standings-place {
  width: 32px; height: 32px; display: grid; place-items: center;
  background: var(--place-bg); color: var(--place-ink); border-radius: 9px;
  font-weight: 850; font-variant-numeric: tabular-nums;
}
.standings-name { min-width: 0; overflow-wrap: anywhere; }
.standings-name strong, .standings-name small, .standings-score small { display: block; }
.standings-name small, .standings-score small { color: var(--social-muted, #485a70); font-size: .75rem; }
.standings-name strong { font-size: .96rem; font-weight: 750; }
.standings-score { text-align: center; min-width: 40px; font-variant-numeric: tabular-nums; }
.standings-score b { font-weight: 850; font-size: 1rem; }
.standings-empty { margin-bottom: 2px; color: var(--social-muted, #485a70); }
</style>
