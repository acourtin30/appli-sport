// Séances réalisées : création, fin, statistiques

import { uid, iso, mondayOf, addDays } from './util.js';
import { allSessions } from './plan.js';
import { MEASURES } from './data.js';

const DIST_KINDS = ['run', 'interval', 'trail'];

/** Démarre une séance (depuis le plan ou libre) */
export function startWorkout(store, session = null) {
  const s = store.get();
  const exercises = (session?.ex || []).map(([exId, sets, a, b]) => {
    const last = store.lastSetsFor(exId);
    const ex = store.exById(exId);
    // Pour la muscu on reprend les dernières charges ; pour la course on garde le plan
    const useLast = last && ex && !['run'].includes(ex.measure);
    return {
      exId,
      sets: Array.from({ length: sets }, (_, i) => {
        const ref = useLast ? last.sets[Math.min(i, last.sets.length - 1)] : null;
        return { a: ref ? ref.a : a, b: ref ? ref.b : b, done: false };
      })
    };
  });
  store.update((st) => {
    st.active = {
      id: uid(), sessionId: session?.id || null, name: session?.name || 'Séance libre',
      type: session?.type || 'force', date: iso(), startedAt: Date.now(),
      exercises, cur: 0, restUntil: null, rpe: null, note: ''
    };
  }, { silent: true });
}

export function finishWorkout(store) {
  store.update((st) => {
    const w = st.active;
    if (!w) return;
    w.endedAt = Date.now();
    // On garde seulement les exercices avec au moins une série validée
    w.exercises = w.exercises.filter((e) => e.sets.some((x) => x.done));
    delete w.cur; delete w.restUntil;
    if (w.exercises.length) {
      st.workouts.push(w);
      if (w.sessionId && st.plan) {
        const ses = allSessions(st.plan).find((x) => x.id === w.sessionId);
        if (ses) { ses.done = true; ses.workoutId = w.id; }
      }
    }
    st.active = null;
  });
}

export function cancelWorkout(store) {
  store.update((st) => { st.active = null; });
}

/** Tonnage (kg × reps) et kilomètres d'une séance */
export function workoutTotals(w, exById) {
  let tonnage = 0, km = 0;
  w.exercises.forEach((e) => {
    const ex = exById(e.exId);
    if (!ex) return;
    e.sets.filter((x) => x.done).forEach((x) => {
      if (ex.measure === 'wr') tonnage += (x.a || 0) * (x.b || 0);
      if (ex.measure === 'run') km += x.a || 0;
      if (ex.measure === 'dt' && DIST_KINDS.includes(ex.id)) km += (x.a || 0) / 1000;
    });
  });
  return { tonnage, km };
}

/** Statistiques d'une semaine (lundi donné) */
export function weekStats(s, monday, exById) {
  const end = addDays(monday, 7);
  const ws = s.workouts.filter((w) => w.date >= monday && w.date < end);
  const t = ws.reduce((acc, w) => {
    const x = workoutTotals(w, exById);
    acc.tonnage += x.tonnage; acc.km += x.km;
    return acc;
  }, { tonnage: 0, km: 0 });
  const planned = s.plan ? (s.plan.weeks.find((w) => w.monday === monday)?.sessions.filter((x) => x.type !== 'race').length || 0) : 0;
  return { done: ws.length, planned, ...t };
}

/** Records : charge max (muscu), meilleure allure/temps sinon */
export function records(s, exById) {
  const best = {};
  s.workouts.forEach((w) => w.exercises.forEach((e) => {
    const ex = exById(e.exId);
    if (!ex) return;
    e.sets.filter((x) => x.done).forEach((x) => {
      let score, label;
      if (ex.measure === 'wr' || ex.measure === 'wd') {
        // 1RM estimé (Epley) pour poids × reps
        score = ex.measure === 'wr' ? (x.a || 0) * (1 + (x.b || 0) / 30) : x.a || 0;
        if (!score) return;
        label = ex.measure === 'wr' ? `${fmt(x.a)} kg × ${x.b}` : `${fmt(x.a)} kg · ${x.b} m`;
      } else if (ex.measure === 'run') {
        if (!x.a || !x.b) return;
        score = -(x.b / x.a); // allure : plus petit = mieux
        label = `${pace(x.b / x.a)} /km · ${fmt(x.a)} km`;
      } else if (ex.measure === 'r') {
        score = x.b || 0; label = `${x.b} reps`;
      } else if (ex.measure === 't') {
        score = x.b || 0; label = `${Math.floor(x.b / 60)}:${String(x.b % 60).padStart(2, '0')}`;
      } else if (ex.measure === 'dt') {
        if (!x.a || !x.b) return;
        score = -(x.b / x.a); label = `${fmt(x.a)} m en ${Math.floor(x.b / 60)}:${String(Math.round(x.b % 60)).padStart(2, '0')}`;
      } else return;
      if (!best[ex.id] || score > best[ex.id].score) best[ex.id] = { score, label, date: w.date, name: ex.name };
    });
  }));
  return Object.values(best).sort((a, b) => b.date.localeCompare(a.date));
}

const fmt = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
export function pace(secPerKm) {
  const m = Math.floor(secPerKm / 60), s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fieldsFor(ex) {
  return (MEASURES[ex?.measure] || MEASURES.wr).fields;
}

export { mondayOf };
