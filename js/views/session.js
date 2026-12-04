// Séance : saisie série par série, minuteur de repos

import { iso, esc, hhmmss, mmss, toNum, mondayOf, addDays, dow, DAYS_SHORT } from '../util.js';
import * as store from '../store.js';
import { allSessions, describe } from '../plan.js';
import { startWorkout, finishWorkout, cancelWorkout, fieldsFor } from '../workout.js';
import { icon, tone, fmtVal, unitLabel, parseTime } from './ui.js';

const REST = { wr: 120, wd: 90, dt: 90, run: 90, r: 60, t: 45 };
let timer = null;

function curPos(w) {
  const e = w.exercises[w.cur];
  if (!e) return { e: null, si: -1 };
  const si = e.sets.findIndex((x) => !x.done);
  return { e, si };
}

function chooser(s) {
  const today = iso();
  const sessions = allSessions(s.plan);
  const end = addDays(mondayOf(today), 7);
  const todays = sessions.filter((x) => x.date === today && !x.done && x.type !== 'race');
  const later = sessions.filter((x) => x.date > today && x.date < end && !x.done && x.type !== 'race');
  const row = (x, label) => `
    <button type="button" class="list-row tap" data-action="start" data-id="${x.id}">
      <span class="list-day">${label}</span><i class="bar-v ${tone(x.type)}"></i>
      <span class="grow"><strong>${esc(x.name)}</strong><br><span class="sub small">${describe(x)}</span></span>
      ${icon('next', 16)}
    </button>`;
  return `
    <header class="head">
      <div class="head-row"><a class="icon-btn" href="#/" aria-label="Retour">${icon('back', 18)}</a></div>
      <h1 class="title">Démarrer une séance</h1>
    </header>
    ${todays.length ? `<p class="eyebrow">Aujourd’hui</p><div class="list">${todays.map((x) => row(x, 'Auj.')).join('')}</div>` : ''}
    ${later.length ? `<p class="eyebrow">Plus tard cette semaine</p><div class="list">${later.map((x) => row(x, DAYS_SHORT[dow(x.date)])).join('')}</div>` : ''}
    <button type="button" class="btn light block" data-action="free">Séance libre</button>
    <p class="hint center">Une séance libre démarre vide : ajoute tes exercices depuis la bibliothèque.</p>`;
}

function stepper(field, value, label) {
  const isTime = field.kind === 'time';
  const shown = isTime ? mmss(value || 0) : String(value ?? 0).replace('.', ',');
  return `<div class="big-stepper">
    <button type="button" class="round-btn" aria-label="Diminuer ${label}" data-action="step" data-k="${field.k}" data-d="-1">${icon('minus', 20)}</button>
    <label class="big-val">
      <input class="big-input ${String(shown).length > 5 ? 'long' : ''}" type="text" inputmode="${isTime ? 'text' : 'decimal'}" value="${shown}" data-change="setVal" data-k="${field.k}" data-kind="${field.kind}" aria-label="${label}">
      <span class="sub small">${unitLabel(field.kind)}</span>
    </label>
    <button type="button" class="round-btn" aria-label="Augmenter ${label}" data-action="step" data-k="${field.k}" data-d="1">${icon('plus', 20)}</button>
  </div>`;
}

function activeView(s, w) {
  const ex = (id) => s.exercises.find((e) => e.id === id);
  const { e, si } = curPos(w);
  const resting = w.restUntil && w.restUntil > Date.now();
  const doneSets = w.exercises.reduce((t, x) => t + x.sets.filter((y) => y.done).length, 0);
  const allSets = w.exercises.reduce((t, x) => t + x.sets.length, 0);

  let focus = '';
  if (!w.exercises.length) {
    focus = `<div class="focus empty-focus"><p class="sub">Aucun exercice pour l’instant.</p>
      <a class="btn light" href="#/exercices?pick=1">${icon('plus', 16)} Ajouter un exercice</a></div>`;
  } else if (resting) {
    const nxt = si >= 0 ? `${esc(ex(e.exId)?.name)} · série ${si + 1}` : 'exercice suivant';
    focus = `<div class="focus rest">
      <p class="eyebrow">Repos</p>
      <span class="rest-num" data-rest>${mmss((w.restUntil - Date.now()) / 1000)}</span>
      <p class="sub">Ensuite · ${nxt}</p>
      <div class="row-gap">
        <button type="button" class="btn ghost" data-action="rest" data-d="-15">−15 s</button>
        <button type="button" class="btn ghost" data-action="rest" data-d="15">+15 s</button>
      </div>
      <button type="button" class="btn light block" data-action="skipRest">Passer le repos</button>
    </div>`;
  } else if (si < 0 && !w.exercises.some((x) => x.sets.some((y) => !y.done))) {
    focus = `<div class="focus empty-focus"><h2 class="ex-name">Séance complète</h2>
      <p class="sub">${doneSets} série${doneSets > 1 ? 's' : ''} validée${doneSets > 1 ? 's' : ''}. Ajoute un exercice ou termine.</p>
      <button type="button" class="btn primary block" data-action="finish">Terminer la séance</button></div>`;
  } else if (si < 0) {
    focus = `<div class="focus"><h2 class="ex-name">${esc(ex(e.exId)?.name || '')}</h2>
      <p class="sub">Toutes les séries sont faites.</p>
      <div class="row-gap"><button type="button" class="btn ghost" data-action="addSet">${icon('plus', 16)} Série</button>
      <button type="button" class="btn light" data-action="nextEx">Exercice suivant</button></div></div>`;
  } else {
    const exo = ex(e.exId);
    const set = e.sets[si];
    const fields = fieldsFor(exo);
    focus = `<div class="focus">
      <h2 class="ex-name">${esc(exo?.name || 'Exercice')}</h2>
      <p class="sub">Série ${si + 1} sur ${e.sets.length}</p>
      <div class="steppers">${fields.map((f) => stepper(f, set[f.k], unitLabel(f.kind))).join('')}</div>
      <div class="set-dots" aria-hidden="true">${e.sets.map((x, i) => `<i class="${x.done ? 'done' : i === si ? 'cur' : ''}"></i>`).join('')}</div>
      <button type="button" class="btn primary block" data-action="validate">Valider la série</button>
      <div class="row-gap center small">
        <button type="button" class="link" data-action="addSet">+ Série</button>
        <button type="button" class="link" data-action="removeSet">− Série</button>
        <button type="button" class="link" data-action="removeEx">Retirer l’exercice</button>
      </div>
    </div>`;
  }

  const list = w.exercises.map((x, i) => {
    const exo = ex(x.exId);
    const d = x.sets.filter((y) => y.done).length;
    const complete = d === x.sets.length;
    return `<button type="button" class="list-row tap ${i === w.cur ? 'cur' : ''}" data-action="pick" data-i="${i}">
      <span class="grow ${complete ? 'sub' : ''}">${esc(exo?.name || '?')}</span>
      <span class="small ${complete ? 'accent' : 'sub'}">${complete ? 'Fait' : `${d} / ${x.sets.length}`}</span>
    </button>`;
  }).join('');

  return `
    <header class="head">
      <div class="head-row">
        <button type="button" class="icon-btn" aria-label="Annuler la séance" data-action="cancel">${icon('close', 18)}</button>
        <div class="grow center"><span class="clock" data-clock>${hhmmss((Date.now() - w.startedAt) / 1000)}</span><br><span class="sub small">${doneSets} / ${allSets} séries</span></div>
        <button type="button" class="btn ghost small-btn" data-action="finish">Terminer</button>
      </div>
      <p class="eyebrow">${esc(w.name)}</p>
    </header>
    ${focus}
    ${w.exercises.length ? `<p class="eyebrow">Exercices</p><div class="list">${list}</div>` : ''}
    <a class="btn ghost block" href="#/exercices?pick=1">${icon('plus', 16)} Ajouter un exercice</a>`;
}

function mutate(store, fn) {
  store.update((s) => { if (s.active) fn(s.active, s); });
}

export default {
  fullscreen: true,
  render(s) {
    return s.active ? activeView(s, s.active) : chooser(s);
  },
  onRender(root, s, params, ui) {
    clearInterval(timer);
    if (!s.active) return;
    timer = setInterval(() => {
      const w = s.active;
      if (!w) return clearInterval(timer);
      const c = root.querySelector('[data-clock]');
      if (c) c.textContent = hhmmss((Date.now() - w.startedAt) / 1000);
      const r = root.querySelector('[data-rest]');
      if (r && w.restUntil) {
        const left = (w.restUntil - Date.now()) / 1000;
        if (left <= 0) {
          navigator.vibrate?.([200, 100, 200]);
          store.update((st) => { if (st.active) st.active.restUntil = null; });
        } else r.textContent = mmss(left);
      }
    }, 500);
  },
  onLeave() { clearInterval(timer); },
  actions: {
    start(el, { store, rerender }) {
      const ses = allSessions(store.get().plan).find((x) => x.id === el.dataset.id);
      startWorkout(store, ses);
      rerender();
    },
    free(el, { store, rerender }) { startWorkout(store, null); rerender(); },
    step(el, { store }) {
      mutate(store, (w, s) => {
        const { e, si } = curPos(w);
        if (!e || si < 0) return;
        const f = fieldsFor(s.exercises.find((x) => x.id === e.exId)).find((x) => x.k === el.dataset.k);
        const v = (e.sets[si][f.k] || 0) + f.step * +el.dataset.d;
        e.sets[si][f.k] = Math.max(0, Math.round(v * 100) / 100);
      });
    },
    setVal(el, { store }) {
      mutate(store, (w) => {
        const { e, si } = curPos(w);
        if (!e || si < 0) return;
        const v = el.dataset.kind === 'time' ? parseTime(el.value) : toNum(el.value);
        e.sets[si][el.dataset.k] = Math.max(0, v);
      });
    },
    validate(el, { store }) {
      mutate(store, (w, s) => {
        const { e, si } = curPos(w);
        if (!e || si < 0) return;
        const set = e.sets[si];
        set.done = true;
        // Reporte les valeurs sur les séries suivantes non faites
        e.sets.slice(si + 1).forEach((x) => { if (!x.done) { x.a = set.a; x.b = set.b; } });
        const exo = s.exercises.find((x) => x.id === e.exId);
        const moreHere = e.sets.some((x) => !x.done);
        if (!moreHere) {
          const nextI = w.exercises.findIndex((x, i) => i > w.cur && x.sets.some((y) => !y.done));
          const anyI = nextI >= 0 ? nextI : w.exercises.findIndex((x) => x.sets.some((y) => !y.done));
          if (anyI >= 0) w.cur = anyI;
        }
        const anyLeft = w.exercises.some((x) => x.sets.some((y) => !y.done));
        w.restUntil = anyLeft ? Date.now() + (REST[exo?.measure] || 90) * 1000 : null;
      });
      navigator.vibrate?.(30);
    },
    rest(el, { store }) { mutate(store, (w) => { if (w.restUntil) w.restUntil = Math.max(Date.now() + 1000, w.restUntil + +el.dataset.d * 1000); }); },
    skipRest(el, { store }) { mutate(store, (w) => { w.restUntil = null; }); },
    addSet(el, { store }) {
      mutate(store, (w) => {
        const e = w.exercises[w.cur];
        if (!e) return;
        const last = e.sets[e.sets.length - 1] || { a: 0, b: 0 };
        e.sets.push({ a: last.a, b: last.b, done: false });
      });
    },
    removeSet(el, { store }) {
      mutate(store, (w) => {
        const e = w.exercises[w.cur];
        if (!e) return;
        const i = e.sets.map((x) => x.done).lastIndexOf(false);
        if (i >= 0 && e.sets.length > 1) e.sets.splice(i, 1);
      });
    },
    removeEx(el, { store }) {
      if (!confirm('Retirer cet exercice de la séance ?')) return;
      mutate(store, (w) => { w.exercises.splice(w.cur, 1); w.cur = Math.max(0, Math.min(w.cur, w.exercises.length - 1)); });
    },
    nextEx(el, { store }) {
      mutate(store, (w) => {
        const i = w.exercises.findIndex((x) => x.sets.some((y) => !y.done));
        w.cur = i >= 0 ? i : Math.min(w.cur + 1, w.exercises.length - 1);
      });
    },
    pick(el, { store }) { mutate(store, (w) => { w.cur = +el.dataset.i; w.restUntil = null; }); },
    finish(el, { store, go }) {
      const w = store.get().active;
      const done = w.exercises.some((x) => x.sets.some((y) => y.done));
      if (!done) {
        if (confirm('Aucune série validée. Abandonner la séance ?')) { cancelWorkout(store); go(''); }
        return;
      }
      finishWorkout(store);
      window.dispatchEvent(new CustomEvent('toast', { detail: 'Séance enregistrée' }));
      go('');
    },
    cancel(el, { store, go }) {
      if (!confirm('Annuler la séance ? Les séries saisies seront perdues.')) return;
      cancelWorkout(store);
      go('');
    }
  }
};
