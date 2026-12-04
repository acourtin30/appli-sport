// Premier lancement / nouvel objectif : profil, objectif, disponibilités, volume

import { SPORTS, SLOTS, POOLS } from '../data.js';
import { NUTRI_GOALS } from '../nutrition.js';
import { layoutWeek, slotCount, weeksUntil, phaseOf, generatePlan } from '../plan.js';
import { iso, addDays, esc, toNum, DAYS_SHORT, clamp } from '../util.js';
import { icon, tone, segmented } from './ui.js';

const TITLES = ['Ton profil', 'Ton objectif', 'Tes disponibilités', 'Ton volume'];
const TYPE_NAME = { hyrox: 'Hyrox', run: 'course', trail: 'trail', force: 'force' };

function draft(s, params, ui) {
  const key = params.get('objectif') ? 'obj' : 'first';
  if (!ui.ob || ui.ob.key !== key) {
    const o = s.objective;
    ui.ob = {
      key,
      step: s.profile ? 1 : 0,
      profile: s.profile ? { ...s.profile } : { name: '', sex: 'h', age: 25, height: 175, weight: 70, nutriGoal: 'keep' },
      sport: o?.sport || 'hyrox',
      event: o?.event || 'Hyrox',
      date: o?.date && o.date > iso() ? o.date : addDays(iso(), 70),
      target: o?.target ?? '1:15:00',
      avail: o?.avail ? o.avail.map((d) => [...d]) : [['soir'], ['soir'], ['soir'], ['soir'], [], ['matin'], ['matin']],
      perWeek: o?.perWeek || 5
    };
  }
  return ui.ob;
}

function stepProfile(d) {
  const p = d.profile;
  const field = (k, label, val, attrs = '') =>
    `<label class="field"><span>${label}</span><input ${attrs} value="${esc(val)}" data-input="pf" data-k="${k}"></label>`;
  return `
    ${field('name', 'Prénom', p.name, 'type="text" autocomplete="given-name" placeholder="Ton prénom"')}
    <div class="field"><span>Sexe</span>${segmented([['h', 'Homme'], ['f', 'Femme']], p.sex, 'pfSex')}</div>
    <div class="grid3">
      ${field('age', 'Âge', p.age, 'type="number" inputmode="numeric" min="12" max="99"')}
      ${field('height', 'Taille (cm)', p.height, 'type="number" inputmode="numeric" min="120" max="230"')}
      ${field('weight', 'Poids (kg)', p.weight, 'type="number" inputmode="decimal" step="0.1" min="30" max="250"')}
    </div>
    <div class="field"><span>Objectif nutrition</span>${segmented(Object.entries(NUTRI_GOALS).map(([k, g]) => [k, g.short]), p.nutriGoal, 'pfGoal')}</div>
    <p class="hint">Sert uniquement à estimer tes besoins. Tout reste sur ton téléphone.</p>`;
}

function stepObjective(d) {
  const weeks = weeksUntil(d.date);
  return `
    <div class="field"><span>Sport</span>
      <div class="grid2">${Object.entries(SPORTS).map(([k, sp]) => `
        <button type="button" class="choice ${d.sport === k ? 'on' : ''}" aria-pressed="${d.sport === k}" data-action="sport" data-k="${k}">
          <strong>${sp.label}</strong><small>${sp.sub}</small></button>`).join('')}
      </div>
    </div>
    <label class="field"><span>Épreuve</span><input type="text" value="${esc(d.event)}" data-input="obj" data-k="event" placeholder="Ex. Hyrox Toulouse"></label>
    <div class="grid2">
      <label class="field"><span>Date</span><input type="date" min="${addDays(iso(), 7)}" value="${d.date}" data-change="objDate"></label>
      <label class="field"><span>Cible (optionnel)</span><input type="text" value="${esc(d.target)}" data-input="obj" data-k="target" placeholder="1:15:00"></label>
    </div>
    <div class="row-card"><span class="sub">Temps de préparation</span><strong class="accent big-num">${weeks} sem.</strong></div>`;
}

function stepAvail(d) {
  return `
    <p class="hint">Active tes jours libres et choisis les créneaux. Deux créneaux le même jour = deux séances possibles.</p>
    <div class="days">${DAYS_SHORT.map((l, i) => {
      const on = d.avail[i].length > 0;
      return `<div class="day-row ${on ? 'on' : ''}">
        <button type="button" class="day-toggle" aria-pressed="${on}" data-action="dayToggle" data-i="${i}">
          <span class="box">${on ? icon('check', 12, 3) : ''}</span>${l}</button>
        <div class="slots">${SLOTS.map(([k, label]) => {
          const sel = d.avail[i].includes(k);
          return `<button type="button" class="chip ${sel ? 'on' : ''}" aria-pressed="${sel}" data-action="slot" data-i="${i}" data-k="${k}">${label}</button>`;
        }).join('')}</div>
      </div>`;
    }).join('')}</div>
    <div class="row-line"><span class="sub">Créneaux disponibles</span><strong>${slotCount(d.avail)} / semaine</strong></div>`;
}

function stepVolume(d) {
  const max = slotCount(d.avail);
  d.perWeek = clamp(d.perWeek, Math.min(2, max), max);
  const pool = POOLS[d.sport];
  const layout = layoutWeek(d.sport, d.avail, d.perWeek);
  const counts = {};
  pool.slice(0, d.perWeek).forEach((t) => { counts[t.type] = (counts[t.type] || 0) + 1; });
  const weeks = weeksUntil(d.date);
  const shown = Math.min(weeks, 16);
  const bars = Array.from({ length: shown }, (_, i) => phaseOf(weeks - shown + i, weeks));
  const vmax = Math.max(...bars.map((b) => b.load));
  return `
    <div class="card">
      <div class="row-between">
        <div><strong>Séances par semaine</strong><p class="sub small">max ${max} · selon tes créneaux</p></div>
        <div class="stepper">
          <button type="button" aria-label="Une séance de moins" data-action="perWeek" data-d="-1">${icon('minus')}</button>
          <span class="stepper-val">${d.perWeek}</span>
          <button type="button" aria-label="Une séance de plus" data-action="perWeek" data-d="1">${icon('plus')}</button>
        </div>
      </div>
      <div class="chips">${Object.entries(counts).map(([t, c]) => `<span class="tag"><i class="dot ${tone(t)}"></i>${c} ${TYPE_NAME[t]}</span>`).join('')}</div>
      <p class="sub small">≈ ${Math.round(d.perWeek * 1.1 * 10) / 10} h d’entraînement par semaine</p>
    </div>
    <p class="eyebrow">Semaine type</p>
    <div class="list">${DAYS_SHORT.map((l, i) => {
      const items = layout.filter((x) => x.day === i);
      const off = !d.avail[i].length;
      const label = items.length
        ? items.map((x) => `${x.slot[0].toUpperCase() + x.slot.slice(1)} · ${esc(pool[x.poolIndex].name)}`).join(' + ')
        : off ? 'Indisponible' : 'Repos';
      return `<div class="list-row"><span class="list-day ${off ? 'muted' : ''}">${l}</span>
        <i class="bar-v ${items.length ? tone(pool[items[0].poolIndex].type) : 'tone-none'}"></i>
        <span class="${items.length ? '' : 'sub'}">${label}</span></div>`;
    }).join('')}</div>
    <div class="card">
      <div class="row-between small"><span class="sub">Charge sur ${weeks} semaines</span><span class="sub">décharge toutes les 4 sem.</span></div>
      <div class="bars">${bars.map((b) => `<i style="height:${Math.round((b.load / vmax) * 100)}%" class="${b.phase === 'race' ? 'b-accent' : b.phase === 'build' ? 'b-mid' : 'b-low'}"></i>`).join('')}</div>
    </div>`;
}

export default {
  fullscreen: true,
  render(s, params, ui) {
    const d = draft(s, params, ui);
    const first = d.key === 'first';
    const steps = first && !s.profile ? [0, 1, 2, 3] : [1, 2, 3];
    if (!first && d.step === 0) d.step = 1;
    const pos = steps.indexOf(d.step);
    const body = [stepProfile, stepObjective, stepAvail, stepVolume][d.step](d);
    const canClose = !!(s.profile && s.objective);
    const nextLabel = d.step === 3 ? 'Créer mon plan' : d.step === 2 && !slotCount(d.avail) ? 'Choisis au moins un créneau' : 'Suivant';
    return `
      <div class="flow">
        <header class="head">
          <div class="head-row">
            ${canClose ? `<a class="icon-btn" href="#/planning" aria-label="Fermer">${icon('close', 18)}</a>` : '<span class="brand">Appli sport</span>'}
            <div class="grow"></div>
            <span class="sub small">Étape ${pos + 1} / ${steps.length}</span>
          </div>
          <div class="progress-steps">${steps.map((_, i) => `<i class="${i <= pos ? 'on' : ''}"></i>`).join('')}</div>
          <h1 class="title">${TITLES[d.step]}</h1>
        </header>
        <div class="flow-body">${body}</div>
        <footer class="flow-foot">
          ${pos > 0 ? '<button type="button" class="btn ghost" data-action="back">Retour</button>' : ''}
          <button type="button" class="btn ${d.step === 3 ? 'primary' : 'light'} grow" data-action="next">${nextLabel}</button>
        </footer>
      </div>`;
  },
  actions: {
    pf(el, { ui }) {
      const k = el.dataset.k;
      ui.ob.profile[k] = k === 'name' ? el.value : toNum(el.value);
    },
    pfSex(el, { ui, rerender }) { ui.ob.profile.sex = el.dataset.k; rerender(); },
    pfGoal(el, { ui, rerender }) { ui.ob.profile.nutriGoal = el.dataset.k; rerender(); },
    sport(el, { ui, rerender }) {
      const k = el.dataset.k, d = ui.ob;
      const prev = SPORTS[d.sport];
      if (!d.event || d.event === prev.defaultEvent) d.event = SPORTS[k].defaultEvent;
      if (!d.target || d.target === prev.defaultTarget) d.target = SPORTS[k].defaultTarget;
      d.sport = k;
      rerender();
    },
    obj(el, { ui }) { ui.ob[el.dataset.k] = el.value; },
    objDate(el, { ui, rerender }) { if (el.value) { ui.ob.date = el.value; rerender(); } },
    dayToggle(el, { ui, rerender }) {
      const i = +el.dataset.i, a = ui.ob.avail;
      a[i] = a[i].length ? [] : ['soir'];
      rerender();
    },
    slot(el, { ui, rerender }) {
      const i = +el.dataset.i, k = el.dataset.k, a = ui.ob.avail;
      a[i] = a[i].includes(k) ? a[i].filter((x) => x !== k) : [...a[i], k];
      rerender();
    },
    perWeek(el, { ui, rerender }) { ui.ob.perWeek += +el.dataset.d; rerender(); },
    back(el, { ui, store, rerender }) {
      const steps = !store.get().profile ? [0, 1, 2, 3] : [1, 2, 3];
      const pos = steps.indexOf(ui.ob.step);
      ui.ob.step = steps[Math.max(0, pos - 1)];
      rerender();
    },
    next(el, { ui, store, go, rerender }) {
      const d = ui.ob;
      if (d.step === 0) {
        const p = d.profile;
        if (!p.age || !p.height || !p.weight) return window.dispatchEvent(new CustomEvent('toast', { detail: 'Complète âge, taille et poids.' }));
      }
      if (d.step === 1 && (!d.date || d.date <= iso())) return window.dispatchEvent(new CustomEvent('toast', { detail: 'Choisis une date à venir.' }));
      if (d.step === 2 && !slotCount(d.avail)) return;
      if (d.step < 3) { d.step++; window.scrollTo(0, 0); return rerender(); }
      // Création du plan
      const objective = {
        sport: d.sport, event: d.event.trim() || SPORTS[d.sport].defaultEvent, date: d.date,
        target: d.target.trim(), avail: d.avail, perWeek: d.perWeek, createdAt: iso()
      };
      const plan = generatePlan(objective);
      store.update((s) => {
        if (!s.profile) {
          s.profile = { ...d.profile, name: d.profile.name.trim() };
          s.weights.push({ date: iso(), kg: d.profile.weight });
        }
        s.objective = objective;
        s.plan = plan;
      }, { silent: true });
      ui.ob = null;
      window.dispatchEvent(new CustomEvent('toast', { detail: `Plan créé : ${plan.weeks.length} semaines` }));
      go('');
    }
  }
};
