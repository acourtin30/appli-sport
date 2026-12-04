// Données de base : sports, bibliothèque d'exercices, modèles de séances

/**
 * Types de mesure d'un exercice. Chaque série a deux valeurs : a et b.
 * kind : kg | reps | m | km | time (secondes)
 */
export const MEASURES = {
  wr: { label: 'Poids × reps', fields: [{ k: 'a', kind: 'kg', step: 2.5 }, { k: 'b', kind: 'reps', step: 1 }] },
  wd: { label: 'Poids × distance', fields: [{ k: 'a', kind: 'kg', step: 5 }, { k: 'b', kind: 'm', step: 5 }] },
  dt: { label: 'Distance + temps', fields: [{ k: 'a', kind: 'm', step: 50 }, { k: 'b', kind: 'time', step: 5 }] },
  run: { label: 'Course (km + temps)', fields: [{ k: 'a', kind: 'km', step: 0.5 }, { k: 'b', kind: 'time', step: 30 }] },
  r: { label: 'Répétitions', fields: [{ k: 'b', kind: 'reps', step: 1 }] },
  t: { label: 'Temps', fields: [{ k: 'b', kind: 'time', step: 5 }] }
};

export const UNIT = { kg: 'kg', reps: 'reps', m: 'm', km: 'km', time: 'temps' };

export const CATEGORIES = ['Force', 'Hyrox', 'Course', 'Calisthénie', 'Mobilité'];

export const DEFAULT_EXERCISES = [
  // Force
  { id: 'back-squat', name: 'Back squat', cat: 'Force', measure: 'wr' },
  { id: 'deadlift', name: 'Soulevé de terre', cat: 'Force', measure: 'wr' },
  { id: 'bench', name: 'Développé couché', cat: 'Force', measure: 'wr' },
  { id: 'ohp', name: 'Développé militaire', cat: 'Force', measure: 'wr' },
  { id: 'row', name: 'Rowing barre', cat: 'Force', measure: 'wr' },
  { id: 'hip-thrust', name: 'Hip thrust', cat: 'Force', measure: 'wr' },
  { id: 'bulgarian', name: 'Fentes bulgares', cat: 'Force', measure: 'wr' },
  { id: 'rdl', name: 'Soulevé de terre roumain', cat: 'Force', measure: 'wr' },
  // Hyrox
  { id: 'skierg', name: 'SkiErg', cat: 'Hyrox', measure: 'dt' },
  { id: 'sled-push', name: 'Sled push', cat: 'Hyrox', measure: 'wd' },
  { id: 'sled-pull', name: 'Sled pull', cat: 'Hyrox', measure: 'wd' },
  { id: 'bbj', name: 'Burpee broad jumps', cat: 'Hyrox', measure: 'dt' },
  { id: 'rower', name: 'Rameur', cat: 'Hyrox', measure: 'dt' },
  { id: 'farmers', name: 'Farmers carry', cat: 'Hyrox', measure: 'wd' },
  { id: 'lunges', name: 'Sandbag lunges', cat: 'Hyrox', measure: 'wd' },
  { id: 'wall-balls', name: 'Wall balls', cat: 'Hyrox', measure: 'wr' },
  // Calisthénie
  { id: 'pullups', name: 'Tractions (lest)', cat: 'Calisthénie', measure: 'wr' },
  { id: 'dips', name: 'Dips (lest)', cat: 'Calisthénie', measure: 'wr' },
  { id: 'pushups', name: 'Pompes', cat: 'Calisthénie', measure: 'r' },
  { id: 'plank', name: 'Gainage', cat: 'Calisthénie', measure: 't' },
  // Course
  { id: 'run', name: 'Course', cat: 'Course', measure: 'run' },
  { id: 'interval', name: 'Fractionné (répétition)', cat: 'Course', measure: 'run' },
  { id: 'trail', name: 'Trail', cat: 'Course', measure: 'run' },
  // Mobilité
  { id: 'mobility', name: 'Mobilité', cat: 'Mobilité', measure: 't' }
];

export const SPORTS = {
  hyrox: { label: 'Hyrox', sub: 'Course + stations', defaultEvent: 'Hyrox', defaultTarget: '1:15:00' },
  course: { label: 'Course', sub: '10 km → marathon', defaultEvent: 'Semi-marathon', defaultTarget: '1:45:00' },
  trail: { label: 'Trail', sub: 'Distance + dénivelé', defaultEvent: 'Trail', defaultTarget: '' },
  force: { label: 'Force', sub: 'Muscu · calisthénie', defaultEvent: 'Bloc force', defaultTarget: '' }
};

export const SLOTS = [['matin', 'Matin'], ['midi', 'Midi'], ['soir', 'Soir']];

/** Couleur par type de séance (sobre : 3 tons) */
export const TYPE_TONE = { hyrox: 'accent', run: 'blue', trail: 'blue', force: 'white', rest: 'none' };

/**
 * Modèles de séance par sport, par ordre de priorité.
 * pref = jour préféré (0 = lundi). ex = [idExercice, séries, a, b].
 * Pour les exercices de course, a (km) est multiplié par la charge de la semaine.
 */
export const POOLS = {
  hyrox: [
    { name: 'Force + stations', type: 'hyrox', pref: 0, ex: [['back-squat', 4, 60, 6], ['sled-push', 4, 100, 25], ['wall-balls', 3, 6, 20], ['pullups', 3, 0, 6]] },
    { name: 'Sortie longue', type: 'run', pref: 5, ex: [['run', 1, 12, 0]] },
    { name: 'Fractionné', type: 'run', pref: 3, ex: [['interval', 6, 1, 0]] },
    { name: 'Simulation Hyrox', type: 'hyrox', pref: 2, ex: [['skierg', 1, 1000, 0], ['sled-push', 1, 152, 50], ['sled-pull', 1, 103, 50], ['bbj', 1, 80, 0], ['rower', 1, 1000, 0], ['farmers', 1, 24, 200], ['lunges', 1, 20, 100], ['wall-balls', 1, 6, 100]] },
    { name: 'Footing EF', type: 'run', pref: 1, ex: [['run', 1, 8, 0]] },
    { name: 'Calisthénie', type: 'force', pref: 6, ex: [['pullups', 4, 0, 6], ['dips', 4, 0, 8], ['pushups', 3, 0, 15], ['plank', 3, 0, 60]] },
    { name: 'Footing récup', type: 'run', pref: 6, ex: [['run', 1, 6, 0]] },
    { name: 'Force haut du corps', type: 'force', pref: 4, ex: [['bench', 4, 50, 6], ['row', 4, 50, 8], ['ohp', 3, 30, 8], ['pullups', 3, 0, 6]] },
    { name: 'Wall balls + lunges', type: 'hyrox', pref: 1, ex: [['wall-balls', 5, 6, 20], ['lunges', 4, 20, 25], ['farmers', 4, 24, 50]] },
    { name: 'Ergos', type: 'hyrox', pref: 3, ex: [['skierg', 4, 500, 0], ['rower', 4, 500, 0]] }
  ],
  course: [
    { name: 'Sortie longue', type: 'run', pref: 5, ex: [['run', 1, 14, 0]] },
    { name: 'Fractionné', type: 'run', pref: 1, ex: [['interval', 8, 0.4, 0]] },
    { name: 'Footing EF', type: 'run', pref: 3, ex: [['run', 1, 8, 0]] },
    { name: 'Seuil', type: 'run', pref: 4, ex: [['interval', 3, 2, 0]] },
    { name: 'Renfo coureur', type: 'force', pref: 2, ex: [['bulgarian', 3, 10, 10], ['rdl', 3, 40, 8], ['plank', 3, 0, 45]] },
    { name: 'Footing récup', type: 'run', pref: 6, ex: [['run', 1, 6, 0]] },
    { name: 'Côtes', type: 'run', pref: 0, ex: [['interval', 10, 0.2, 0]] },
    { name: 'Footing EF', type: 'run', pref: 2, ex: [['run', 1, 8, 0]] },
    { name: 'Mobilité', type: 'force', pref: 4, ex: [['mobility', 1, 0, 900]] },
    { name: 'Footing récup', type: 'run', pref: 0, ex: [['run', 1, 5, 0]] }
  ],
  trail: [
    { name: 'Sortie longue D+', type: 'trail', pref: 5, ex: [['trail', 1, 16, 0]] },
    { name: 'Côtes', type: 'trail', pref: 2, ex: [['interval', 8, 0.3, 0]] },
    { name: 'Footing EF', type: 'run', pref: 0, ex: [['run', 1, 8, 0]] },
    { name: 'Seuil', type: 'run', pref: 3, ex: [['interval', 3, 2, 0]] },
    { name: 'Renfo excentrique', type: 'force', pref: 1, ex: [['bulgarian', 3, 10, 10], ['back-squat', 3, 50, 8], ['plank', 3, 0, 45]] },
    { name: 'Rando-course', type: 'trail', pref: 6, ex: [['trail', 1, 12, 0]] },
    { name: 'Footing récup', type: 'run', pref: 4, ex: [['run', 1, 6, 0]] },
    { name: 'Descente technique', type: 'trail', pref: 6, ex: [['trail', 1, 8, 0]] },
    { name: 'Mobilité', type: 'force', pref: 2, ex: [['mobility', 1, 0, 900]] },
    { name: 'Footing EF', type: 'run', pref: 1, ex: [['run', 1, 8, 0]] }
  ],
  force: [
    { name: 'Haut du corps A', type: 'force', pref: 0, ex: [['bench', 4, 50, 6], ['row', 4, 50, 8], ['ohp', 3, 30, 8]] },
    { name: 'Bas du corps A', type: 'force', pref: 1, ex: [['back-squat', 4, 60, 6], ['rdl', 3, 50, 8], ['bulgarian', 3, 10, 10]] },
    { name: 'Haut du corps B', type: 'force', pref: 3, ex: [['pullups', 4, 0, 6], ['dips', 4, 0, 8], ['pushups', 3, 0, 15]] },
    { name: 'Bas du corps B', type: 'force', pref: 4, ex: [['deadlift', 4, 80, 5], ['hip-thrust', 3, 60, 10], ['plank', 3, 0, 60]] },
    { name: 'Full body', type: 'force', pref: 5, ex: [['back-squat', 3, 60, 8], ['bench', 3, 50, 8], ['pullups', 3, 0, 6]] },
    { name: 'Cardio léger', type: 'run', pref: 2, ex: [['run', 1, 5, 0]] },
    { name: 'Mobilité', type: 'force', pref: 6, ex: [['mobility', 1, 0, 900]] },
    { name: 'Bras + gainage', type: 'force', pref: 2, ex: [['pushups', 3, 0, 20], ['plank', 4, 0, 60]] },
    { name: 'Cardio léger', type: 'run', pref: 6, ex: [['run', 1, 5, 0]] },
    { name: 'Mobilité', type: 'force', pref: 3, ex: [['mobility', 1, 0, 900]] }
  ]
};

/** Dépense estimée d'une séance (kcal) selon son type et le poids */
export function sessionKcal(session, weight) {
  if (!session) return 0;
  const km = (session.ex || []).filter((e) => ['run', 'interval', 'trail'].includes(e[0])).reduce((s, e) => s + e[1] * e[2], 0);
  if (km > 0 && session.type !== 'hyrox') return Math.round(weight * km * (session.type === 'trail' ? 1.1 : 0.9));
  if (session.type === 'hyrox') return Math.round(weight * 10);
  return Math.round(weight * 6); // force / mobilité
}
