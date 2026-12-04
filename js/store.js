// Stockage local (sur le téléphone) + export / import JSON

import { DEFAULT_EXERCISES } from './data.js';

const KEY = 'appli-sport:v1';

function blank() {
  return {
    version: 1,
    profile: null,      // { name, sex, age, height, weight, nutriGoal }
    objective: null,    // { sport, event, date, target, avail, perWeek, createdAt }
    plan: null,         // { weeks: [...] }
    exercises: DEFAULT_EXERCISES.map((e) => ({ ...e })),
    workouts: [],       // séances réalisées
    weights: [],        // { date, kg }
    active: null        // séance en cours
  };
}

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = JSON.parse(raw);
    // Ajoute les exercices par défaut apparus dans une nouvelle version
    const ids = new Set((s.exercises || []).map((e) => e.id));
    s.exercises = [...(s.exercises || []), ...DEFAULT_EXERCISES.filter((e) => !ids.has(e.id))];
    return { ...blank(), ...s };
  } catch (e) {
    console.warn('Lecture impossible, données réinitialisées', e);
    return blank();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Sauvegarde impossible', e);
    alertOnce('Stockage plein ou indisponible : pense à exporter tes données.');
  }
}

let alerted = false;
function alertOnce(msg) {
  if (alerted) return;
  alerted = true;
  window.dispatchEvent(new CustomEvent('toast', { detail: msg }));
}

export const get = () => state;

/** Modifie l'état : update(s => { s.x = 1 }) */
export function update(fn, { silent = false } = {}) {
  fn(state);
  save();
  if (!silent) listeners.forEach((l) => l(state));
}

export const subscribe = (fn) => listeners.add(fn);

export function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `appli-sport-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export async function importJSON(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || !Array.isArray(data.exercises)) throw new Error('Fichier non reconnu');
  state = { ...blank(), ...data };
  save();
  listeners.forEach((l) => l(state));
}

export function reset() {
  state = blank();
  save();
  listeners.forEach((l) => l(state));
}

export const exById = (id) => state.exercises.find((e) => e.id === id);

/** Dernières valeurs saisies pour un exercice (pour pré-remplir) */
export function lastSetsFor(exId) {
  for (let i = state.workouts.length - 1; i >= 0; i--) {
    const w = state.workouts[i];
    const e = w.exercises.find((x) => x.exId === exId);
    if (e) {
      const done = e.sets.filter((s) => s.done);
      if (done.length) return { date: w.date, sets: done };
    }
  }
  return null;
}
