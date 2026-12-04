// Planning : cycle complet + semaine détaillée

import { iso, addDays, mondayOf, fmtShort, DAYS_SHORT, esc, num } from '../util.js';
import { describe, allSessions, PHASE_LABEL } from '../plan.js';
import { startWorkout } from '../workout.js';
import { icon, tone } from './ui.js';

function exLine(s, [id, sets, a, b], exById) {
  const ex = exById(id);
  if (!ex) return '';
  let v = '';
  if (ex.measure === 'run') v = sets > 1 ? `${sets} × ${a < 1 ? num(a * 1000) + ' m' : num(a, 1) + ' km'}` : `${num(a, 1)} km`;
  else if (ex.measure === 'wr') v = `${sets} × ${b}${a ? ' · ' + num(a, 1) + ' kg' : ''}`;
  else if (ex.measure === 'wd') v = `${sets} × ${b} m · ${num(a)} kg`;
  else if (ex.measure === 'dt') v = `${sets} × ${num(a)} m`;
  else if (ex.measure === 'r') v = `${sets} × ${b}`;
  else if (ex.measure === 't') v = `${sets} × ${b >= 60 ? Math.round(b / 60) + ' min' : b + ' s'}`;
  return `<li><span>${esc(ex.name)}</span><span class="sub">${v}</span></li>`;
}

export default {
  render(s, params, ui) {
    const today = iso();
    const weeks = s.plan?.weeks || [];
    const curIdx = Math.max(0, weeks.findIndex((w) => w.monday === mondayOf(today)));
    if (ui.planWeek === undefined || ui.planWeek >= weeks.length) ui.planWeek = curIdx;
    const w = weeks[ui.planWeek];
    const exById = (id) => s.exercises.find((e) => e.id === id);

    const phases = weeks.map((x, i) => `<i class="ph ph-${x.phase} ${i === ui.planWeek ? 'sel' : ''} ${i === curIdx ? 'now' : ''}" title="S${i + 1}"></i>`).join('');

    let days = '';
    if (w) {
      days = DAYS_SHORT.map((l, i) => {
        const date = addDays(w.monday, i);
        const items = w.sessions.filter((x) => x.date === date);
        const isToday = date === today;
        if (!items.length) {
          return `<div class="list-row"><span class="list-day ${isToday ? 'accent' : ''}">${l}<br><small>${date.slice(8)}</small></span><i class="bar-v tone-none"></i><span class="sub">${date < today ? '—' : 'Repos'}</span></div>`;
        }
        return items.map((x) => {
          const open = ui.planOpen === x.id;
          return `<div class="plan-item ${open ? 'open' : ''}">
            <button type="button" class="list-row tap" data-action="toggle" data-id="${x.id}" aria-expanded="${open}">
              <span class="list-day ${isToday ? 'accent' : ''}">${l}<br><small>${date.slice(8)}</small></span>
              <i class="bar-v ${tone(x.type)}"></i>
              <span class="grow ${x.done ? 'sub strike' : ''}"><strong>${esc(x.name)}</strong><br><span class="sub small">${x.slot ? x.slot + ' · ' : ''}${describe(x)}</span></span>
              <span class="small ${x.done ? 'accent' : 'sub'}">${x.done ? 'Fait' : isToday ? 'Auj.' : ''}</span>
            </button>
            ${open ? `<div class="plan-detail">
              ${x.ex.length ? `<ul class="ex-list">${x.ex.map((e) => exLine(x, e, exById)).join('')}</ul>` : '<p class="sub small">Jour de l’épreuve. Bonne course !</p>'}
              ${!x.done && x.type !== 'race' && date >= today ? `<button type="button" class="btn primary block" data-action="start" data-id="${x.id}">${icon('play', 14)} Démarrer cette séance</button>` : ''}
            </div>` : ''}
          </div>`;
        }).join('');
      }).join('');
    }

    return `
      <header class="head">
        <div class="head-row">
          <p class="eyebrow">${esc(s.objective.event)} · ${fmtShort(s.objective.date)}</p>
          <div class="grow"></div>
          <a class="btn ghost small-btn" href="#/bienvenue?objectif=1">${icon('plus', 14)} Objectif</a>
        </div>
        <h1 class="title">Planning</h1>
      </header>

      ${weeks.length ? `
      <section class="card">
        <div class="phases">${phases}</div>
        <div class="row-between small sub"><span>S1</span><span>${weeks.length} semaines</span></div>
      </section>

      <div class="week-nav">
        <button type="button" class="icon-btn" aria-label="Semaine précédente" data-action="week" data-d="-1" ${ui.planWeek <= 0 ? 'disabled' : ''}>${icon('back', 18)}</button>
        <div class="center">
          <strong>${fmtShort(w.monday)} – ${fmtShort(addDays(w.monday, 6))}</strong><br>
          <span class="sub small">Semaine ${w.index + 1} · ${PHASE_LABEL[w.phase]}</span>
        </div>
        <button type="button" class="icon-btn" aria-label="Semaine suivante" data-action="week" data-d="1" ${ui.planWeek >= weeks.length - 1 ? 'disabled' : ''}>${icon('next', 18)}</button>
      </div>
      <div class="list">${days}</div>` : '<p class="sub">Aucun plan. Crée un objectif pour en générer un.</p>'}`;
  },
  actions: {
    week(el, { ui, rerender }) { ui.planWeek += +el.dataset.d; ui.planOpen = null; rerender(); },
    toggle(el, { ui, rerender }) { ui.planOpen = ui.planOpen === el.dataset.id ? null : el.dataset.id; rerender(); },
    start(el, { store, go }) {
      const s = store.get();
      if (s.active && !confirm('Une séance est déjà en cours. La remplacer ?')) return go('seance');
      startWorkout(store, allSessions(s.plan).find((x) => x.id === el.dataset.id));
      go('seance');
    }
  }
};
