// Calcul des besoins nutritionnels du jour

import { sessionKcal } from './data.js';

export const NUTRI_GOALS = {
  cut: { label: 'Sèche', short: 'Sèche', kcal: -300, protein: 2.0 },
  keep: { label: 'Maintien', short: 'Maintien', kcal: 0, protein: 1.6 },
  gain: { label: 'Prise de masse', short: 'Masse', kcal: 250, protein: 1.8 }
};

/**
 * profile : { sex, age, height, weight, nutriGoal }
 * sessions : séances prévues ce jour-là
 */
export function dailyNeeds(profile, sessions = []) {
  const w = profile.weight, h = profile.height, a = profile.age;
  const goal = NUTRI_GOALS[profile.nutriGoal] || NUTRI_GOALS.keep;
  // Mifflin-St Jeor
  const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (profile.sex === 'f' ? -161 : 5));
  const neat = Math.round(bmr * 0.4);
  const sport = sessions.filter((s) => s.type !== 'race').reduce((t, s) => t + sessionKcal(s, w), 0)
    + sessions.filter((s) => s.type === 'race').reduce((t) => t + Math.round(w * 12), 0);
  const total = bmr + neat + sport + goal.kcal;
  const p = Math.round(w * goal.protein);
  const l = Math.round(w * (goal.kcal < 0 ? 0.9 : 1.1));
  const g = Math.max(0, Math.round((total - p * 4 - l * 9) / 4));
  return { bmr, neat, sport, adj: goal.kcal, total, p, l, g };
}

/** Conseils simples autour des séances du jour */
export function timingTips(profile, sessions) {
  const w = profile.weight;
  const types = sessions.map((s) => s.type);
  const long = sessions.some((s) => (s.ex || []).some((e) => ['run', 'trail'].includes(e[0]) && e[1] * e[2] >= 12));
  if (!sessions.length) {
    return [
      ['Journée', 'Protéines réparties sur 3 à 4 repas d’environ 30 g.'],
      ['Soir', 'Glucides complets si une séance est prévue demain.']
    ];
  }
  const tips = [['Avant', `2 à 3 h avant : repas riche en glucides, environ ${Math.round(w * (long ? 1.5 : 1))} g, peu de fibres.`]];
  if (long || types.includes('race')) tips.push(['Pendant', '30 à 60 g de glucides par heure au-delà de 75 min d’effort.']);
  tips.push(['Après', `Dans l’heure : 25 à 30 g de protéines et environ ${Math.round(w * (long ? 1.2 : 0.8))} g de glucides.`]);
  return tips;
}
