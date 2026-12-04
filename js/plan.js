// Génération automatique du plan à partir de l'objectif

import { POOLS, SLOTS } from './data.js';
import { iso, addDays, mondayOf, daysBetween, uid, num } from './util.js';

const RUN_EX = ['run', 'interval', 'trail'];

/** Répartit les n premières séances du sport sur les créneaux disponibles. */
export function layoutWeek(sport, avail, n) {
  const pool = POOLS[sport] || POOLS.hyrox;
  const used = avail.map(() => []);
  const order = (d) => SLOTS.map((x) => x[0]).filter((k) => avail[d].includes(k));
  const free = (d) => order(d).filter((k) => !used[d].some((u) => u.slot === k));

  pool.slice(0, n).forEach((tpl, poolIndex) => {
    let day = free(tpl.pref).length ? tpl.pref : -1;
    if (day < 0) {
      // jour le moins chargé, en évitant de coller deux séances dures si possible
      let best = -1;
      for (let i = 0; i < 7; i++) {
        if (!free(i).length) continue;
        if (best < 0 || used[i].length < used[best].length) best = i;
      }
      day = best;
    }
    if (day >= 0) used[day].push({ poolIndex, slot: free(day)[0] });
  });

  const out = [];
  used.forEach((list, day) => list.forEach((x) => out.push({ day, ...x })));
  return out;
}

export const slotCount = (avail) => avail.reduce((a, d) => a + d.length, 0);

export function weeksUntil(dateStr, today = iso()) {
  const start = mondayOf(today);
  const end = mondayOf(dateStr);
  return Math.max(1, Math.min(52, Math.floor(daysBetween(start, end) / 7) + 1));
}

/** Phase et charge relative d'une semaine i sur n */
export function phaseOf(i, n) {
  const fromEnd = n - 1 - i;
  const taper = n >= 8 ? 2 : n >= 4 ? 1 : 0;
  let load = Math.min(1.4, 1 + 0.06 * i);
  let phase = 'build';
  if (fromEnd === 0) { phase = 'race'; load = 0.45; }
  else if (fromEnd <= taper) { phase = 'taper'; load *= fromEnd === 1 ? 0.6 : 0.75; }
  else if ((i + 1) % 4 === 0) { phase = 'deload'; load *= 0.75; }
  return { phase, load: Math.round(load * 100) / 100 };
}

export const PHASE_LABEL = { build: 'Développement', deload: 'Décharge', taper: 'Affûtage', race: 'Semaine de course' };

function scaleEx(ex, load) {
  return ex.map(([id, sets, a, b]) => {
    if (RUN_EX.includes(id) && sets === 1) return [id, sets, Math.max(3, Math.round(a * load * 2) / 2), b];
    if (RUN_EX.includes(id)) return [id, Math.max(2, Math.round(sets * Math.min(load, 1.2))), a, b];
    return [id, sets, a, b];
  });
}

export function generatePlan(obj, today = iso()) {
  const pool = POOLS[obj.sport] || POOLS.hyrox;
  const n = weeksUntil(obj.date, today);
  const start = mondayOf(today);
  const layout = layoutWeek(obj.sport, obj.avail, obj.perWeek);
  const weeks = [];

  for (let i = 0; i < n; i++) {
    const monday = addDays(start, i * 7);
    const { phase, load } = phaseOf(i, n);
    let items = layout;
    if (phase === 'race') {
      // semaine de course : la moitié des séances, avant la date de l'épreuve
      items = layout.filter((x) => x.poolIndex < Math.ceil(obj.perWeek / 2));
    }
    const sessions = [];
    items.forEach((x) => {
      const date = addDays(monday, x.day);
      if (date < today) return;
      if (phase === 'race' && date >= obj.date) return;
      const tpl = pool[x.poolIndex];
      sessions.push({
        id: uid(), date, slot: x.slot, name: tpl.name, type: tpl.type,
        ex: scaleEx(tpl.ex, load), done: false, workoutId: null
      });
    });
    if (phase === 'race') {
      sessions.push({ id: uid(), date: obj.date, slot: 'matin', name: obj.event || 'Épreuve', type: 'race', ex: [], done: false, workoutId: null });
    }
    sessions.sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    weeks.push({ index: i, monday, phase, load, sessions });
  }
  return { generatedAt: today, weeks };
}

/** Courte description d'une séance : « 12 km », « 6 × 1 km », « 4 exercices » */
export function describe(s) {
  if (!s) return '';
  if (s.type === 'race') return 'Jour J';
  const ex = s.ex || [];
  if (ex.length === 1 && RUN_EX.includes(ex[0][0])) {
    const [, sets, a] = ex[0];
    return sets === 1 ? `${num(a, 1)} km` : `${sets} × ${a < 1 ? num(a * 1000) + ' m' : num(a, 1) + ' km'}`;
  }
  if (ex.length === 1 && ex[0][0] === 'mobility') return `${Math.round(ex[0][3] / 60)} min`;
  return `${ex.length} exercice${ex.length > 1 ? 's' : ''}`;
}

export function allSessions(plan) {
  return plan ? plan.weeks.flatMap((w) => w.sessions) : [];
}

export function weekOf(plan, date) {
  if (!plan) return null;
  const m = mondayOf(date);
  return plan.weeks.find((w) => w.monday === m) || null;
}
