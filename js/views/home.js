// Accueil

import { iso, fmtLong, daysBetween, mondayOf, addDays, DAYS_SHORT, esc, num, dow } from '../util.js';
import { describe, weekOf, allSessions, PHASE_LABEL } from '../plan.js';
import { startWorkout, weekStats } from '../workout.js';
import { icon, tone } from './ui.js';

export default {
  render(s) {
    const today = iso();
    const o = s.objective;
    const days = Math.max(0, daysBetween(today, o.date));
    const weeks = s.plan?.weeks || [];
    const wk = weekOf(s.plan, today);
    const wIndex = wk ? wk.index : -1;
    const progress = weeks.length ? Math.min(100, Math.round(((wIndex + 1) / weeks.length) * 100)) : 0;
    const monday = mondayOf(today);
    const sessions = allSessions(s.plan);
    const todays = sessions.filter((x) => x.date === today);
    const pending = todays.filter((x) => !x.done);
    const next = sessions.find((x) => x.date > today && !x.done);
    const st = weekStats(s, monday, (id) => s.exercises.find((e) => e.id === id));
    const name = s.profile?.name ? `Bonjour ${esc(s.profile.name)}` : 'Bonjour';

    const strip = DAYS_SHORT.map((l, i) => {
      const date = addDays(monday, i);
      const items = sessions.filter((x) => x.date === date);
      const isToday = date === today;
      const done = items.length && items.every((x) => x.done);
      return `<div class="strip-day ${isToday ? 'today' : ''}">
        <span>${l[0]}</span>
        ${items.length ? `<i class="dot ${done ? 'done' : tone(items[0].type)}"></i>` : '<i class="dot ring"></i>'}
      </div>`;
    }).join('');

    const todayBlock = pending.length
      ? pending.map((x) => `
        <div class="card today-card">
          <div>
            <p class="sub small">Aujourd’hui${x.slot ? ' · ' + x.slot : ''}</p>
            <p class="today-name">${esc(x.name)}</p>
            <p class="sub">${describe(x)}</p>
          </div>
          ${x.type === 'race' ? '' : `<button type="button" class="btn primary round" data-action="start" data-id="${x.id}">${icon('play', 14)} Démarrer</button>`}
        </div>`).join('')
      : `<div class="card today-card">
          <div>
            <p class="sub small">Aujourd’hui</p>
            <p class="today-name">${todays.length ? 'Séance faite' : 'Repos'}</p>
            ${next ? `<p class="sub">Ensuite · ${DAYS_SHORT[dow(next.date)]} · ${esc(next.name)} · ${describe(next)}</p>` : ''}
          </div>
          <a class="btn ghost round" href="#/seance">Séance libre</a>
        </div>`;

    return `
      <header class="head">
        <div class="head-row">
          <p class="eyebrow">${fmtLong(today)}</p>
          <div class="grow"></div>
          <a class="icon-btn" href="#/reglages" aria-label="Réglages">${icon('gear', 18)}</a>
        </div>
        <h1 class="title">${name}</h1>
      </header>

      ${s.active ? `<a class="banner" href="#/seance"><span>Séance en cours · ${esc(s.active.name)}</span><strong>Reprendre</strong></a>` : ''}

      <section class="countdown">
        <div class="cd-main">
          <span class="cd-num">${days}</span>
          <div class="cd-text">
            <span>jour${days > 1 ? 's' : ''} avant</span>
            <strong>${esc(o.event)}</strong>
          </div>
        </div>
        <div class="line"><i style="width:${progress}%"></i></div>
        <div class="row-between small sub">
          <span>${wk ? `Semaine ${wIndex + 1} / ${weeks.length} · ${PHASE_LABEL[wk.phase]}` : 'Plan à générer'}</span>
          <span>${o.target ? 'Cible ' + esc(o.target) : ''}</span>
        </div>
      </section>

      <section>
        <p class="eyebrow">Cette semaine</p>
        <div class="strip">${strip}</div>
      </section>

      ${todayBlock}

      <section class="stats3">
        <div><span class="stat-num">${st.done}<small> / ${st.planned}</small></span><span class="sub small">Séances</span></div>
        <div><span class="stat-num">${num(st.km, 1)}<small> km</small></span><span class="sub small">Course</span></div>
        <div><span class="stat-num">${num(st.tonnage / 1000, 1)}<small> t</small></span><span class="sub small">Tonnage</span></div>
      </section>`;
  },
  actions: {
    start(el, { store, go }) {
      const s = store.get();
      if (s.active && !confirm('Une séance est déjà en cours. La remplacer ?')) return go('seance');
      const ses = allSessions(s.plan).find((x) => x.id === el.dataset.id);
      startWorkout(store, ses);
      go('seance');
    }
  }
};
