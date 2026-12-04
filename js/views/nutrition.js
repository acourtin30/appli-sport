// Nutrition : besoins du jour selon la séance prévue

import { iso, addDays, DAYS_SHORT, dow, num, toNum, esc } from '../util.js';
import { allSessions } from '../plan.js';
import { dailyNeeds, timingTips, NUTRI_GOALS } from '../nutrition.js';
import { icon, segmented } from './ui.js';

export default {
  render(s, params, ui) {
    const today = iso();
    if (!ui.nutriDay) ui.nutriDay = today;
    const days = Array.from({ length: 3 }, (_, i) => addDays(today, i));
    const sessions = allSessions(s.plan).filter((x) => x.date === ui.nutriDay);
    const n = dailyNeeds(s.profile, sessions);
    const pc = (x) => Math.round((x / n.total) * 100);
    const kg = (x) => num(x / s.profile.weight, 1);
    const tips = timingTips(s.profile, sessions);
    const sesLabel = sessions.length ? sessions.map((x) => x.name).join(' + ') : 'Repos';

    return `
      <header class="head">
        <p class="eyebrow">${s.profile.height} cm · ${s.profile.age} ans</p>
        <h1 class="title">Nutrition</h1>
      </header>

      <div class="tabs-text" role="group">${days.map((d, i) => {
        const on = d === ui.nutriDay;
        return `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${on}" data-action="day" data-d="${d}">${i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : DAYS_SHORT[dow(d)]}</button>`;
      }).join('')}</div>

      <section class="nutri-hero">
        <span class="hero-num">${num(Math.round(n.total / 10) * 10)}</span>
        <span class="sub">kcal · ${esc(sesLabel)}</span>
      </section>

      <div class="macro-bar"><i style="width:${pc(n.p * 4)}%" class="m-p"></i><i style="width:${pc(n.g * 4)}%" class="m-g"></i><i style="width:${pc(n.l * 9)}%" class="m-l"></i></div>
      <section class="stats3">
        <div><span class="stat-num">${n.p}<small> g</small></span><span class="sub small"><i class="dot m-p"></i>Protéines</span><span class="sub small">${kg(n.p)} g/kg</span></div>
        <div><span class="stat-num">${n.g}<small> g</small></span><span class="sub small"><i class="dot m-g"></i>Glucides</span><span class="sub small">${kg(n.g)} g/kg</span></div>
        <div><span class="stat-num">${n.l}<small> g</small></span><span class="sub small"><i class="dot m-l"></i>Lipides</span><span class="sub small">${kg(n.l)} g/kg</span></div>
      </section>

      <section class="card">
        <div class="row-between"><span class="sub">Poids</span>
          <div class="stepper">
            <button type="button" aria-label="Retirer 0,1 kg" data-action="w" data-d="-0.1">${icon('minus')}</button>
            <span class="stepper-val">${num(s.profile.weight, 1)}<small> kg</small></span>
            <button type="button" aria-label="Ajouter 0,1 kg" data-action="w" data-d="0.1">${icon('plus')}</button>
          </div>
        </div>
        <div class="field">${segmented(Object.entries(NUTRI_GOALS).map(([k, g]) => [k, g.short]), s.profile.nutriGoal, 'goal')}</div>
      </section>

      <details class="card details">
        <summary>Comment c’est calculé</summary>
        <div class="calc">
          <div class="row-between"><span class="sub">Métabolisme de base</span><span>${num(n.bmr)}</span></div>
          <div class="row-between"><span class="sub">Activité quotidienne</span><span>+${num(n.neat)}</span></div>
          <div class="row-between"><span class="sub">Séance(s)</span><span>+${num(n.sport)}</span></div>
          <div class="row-between"><span class="sub">Objectif</span><span>${n.adj > 0 ? '+' : n.adj < 0 ? '−' : ''}${num(Math.abs(n.adj))}</span></div>
          <p class="hint">Point de départ à ajuster : en prise de masse, vise environ +0,25 kg par semaine sur ta moyenne hebdo. Si rien ne bouge en 2 semaines, ajoute ~150 kcal par jour.</p>
        </div>
      </details>

      <p class="eyebrow">Autour de la séance</p>
      <div class="list">${tips.map(([w, t]) => `<div class="list-row"><span class="tip-when accent">${w}</span><span>${t}</span></div>`).join('')}</div>`;
  },
  actions: {
    day(el, { ui, rerender }) { ui.nutriDay = el.dataset.d; rerender(); },
    w(el, { store }) {
      store.update((s) => {
        const v = Math.round((s.profile.weight + toNum(el.dataset.d)) * 10) / 10;
        s.profile.weight = Math.max(30, v);
        const t = iso();
        const last = s.weights[s.weights.length - 1];
        if (last && last.date === t) last.kg = s.profile.weight; else s.weights.push({ date: t, kg: s.profile.weight });
      });
    },
    goal(el, { store }) { store.update((s) => { s.profile.nutriGoal = el.dataset.k; }); }
  }
};
