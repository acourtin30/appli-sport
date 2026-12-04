// Progrès : volume par semaine, records, poids

import { iso, addDays, mondayOf, num, fmtShort, esc } from '../util.js';
import { weekStats, records } from '../workout.js';
import { segmented } from './ui.js';

const METRICS = { sessions: ['Séances', ''], km: ['Course', 'km'], tonnage: ['Tonnage', 't'] };

export default {
  render(s, params, ui) {
    const m = ui.metric || 'sessions';
    const exById = (id) => s.exercises.find((e) => e.id === id);
    const thisMonday = mondayOf(iso());
    const weeks = Array.from({ length: 8 }, (_, i) => addDays(thisMonday, (i - 7) * 7));
    const vals = weeks.map((w) => {
      const st = weekStats(s, w, exById);
      return m === 'sessions' ? st.done : m === 'km' ? st.km : st.tonnage / 1000;
    });
    const max = Math.max(...vals, 0.001);
    const cur = vals[7], prev = vals[6];
    const delta = prev ? Math.round(((cur - prev) / prev) * 100) : null;
    const recs = records(s, exById).slice(0, 8);
    const ws = s.weights.slice(-12);
    const wmin = Math.min(...ws.map((x) => x.kg)), wmax = Math.max(...ws.map((x) => x.kg));
    const spark = ws.length > 1 ? ws.map((x, i) => {
      const xx = (i / (ws.length - 1)) * 100;
      const yy = wmax === wmin ? 50 : 90 - ((x.kg - wmin) / (wmax - wmin)) * 80;
      return `${xx.toFixed(1)},${yy.toFixed(1)}`;
    }).join(' ') : '';

    return `
      <header class="head"><p class="eyebrow">8 dernières semaines</p><h1 class="title">Progrès</h1></header>
      ${segmented(Object.entries(METRICS).map(([k, v]) => [k, v[0]]), m, 'metric')}
      <section class="card">
        <div class="row-between">
          <div><p class="sub small">Cette semaine</p><span class="hero-num mid">${num(cur, 1)}<small> ${METRICS[m][1]}</small></span></div>
          ${delta !== null ? `<span class="accent small">${delta >= 0 ? '+' : ''}${delta} % vs S-1</span>` : ''}
        </div>
        <div class="bars tall">${vals.map((v, i) => `<i style="height:${Math.max(2, Math.round((v / max) * 100))}%" class="${i === 7 ? 'b-accent' : 'b-mid'}" title="${fmtShort(weeks[i])}"></i>`).join('')}</div>
        <div class="row-between small sub"><span>${fmtShort(weeks[0])}</span><span>Cette semaine</span></div>
      </section>

      <p class="eyebrow">Records</p>
      ${recs.length ? `<div class="list">${recs.map((r) => `<div class="list-row"><span class="grow">${esc(r.name)}<br><span class="sub small">${fmtShort(r.date)}</span></span><strong>${esc(r.label)}</strong></div>`).join('')}</div>`
        : '<p class="sub">Tes records apparaîtront après tes premières séances.</p>'}

      <p class="eyebrow">Poids</p>
      <section class="card">
        <div class="row-between"><span class="hero-num mid">${num(s.profile.weight, 1)}<small> kg</small></span>
          ${ws.length > 1 ? `<span class="sub small">${num(ws[ws.length - 1].kg - ws[0].kg, 1)} kg depuis le ${fmtShort(ws[0].date)}</span>` : ''}</div>
        ${spark ? `<svg class="spark" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Évolution du poids"><polyline points="${spark}" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>` : '<p class="sub small">Mets à jour ton poids dans Nutrition pour suivre la courbe.</p>'}
      </section>`;
  },
  actions: {
    metric(el, { ui, rerender }) { ui.metric = el.dataset.k; rerender(); }
  }
};
