// Bibliothèque d'exercices (consultation, ajout, sélection pendant une séance)

import { CATEGORIES, MEASURES } from '../data.js';
import { esc, uid } from '../util.js';
import { lastSetsFor } from '../store.js';
import { icon } from './ui.js';

export default {
  fullscreen: true,
  render(s, params, ui) {
    const pick = params.get('pick') && s.active;
    const f = ui.libFilter || 'Tous';
    const q = (ui.libQuery || '').toLowerCase();
    const list = s.exercises
      .filter((e) => (f === 'Tous' || e.cat === f) && e.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    const form = ui.libForm;

    return `
      <header class="head">
        <div class="head-row">
          <a class="icon-btn" href="${pick ? '#/seance' : '#/reglages'}" aria-label="Retour">${icon('back', 18)}</a>
          <div class="grow"></div>
          <button type="button" class="icon-btn" aria-label="Créer un exercice" data-action="openForm">${icon('plus', 18)}</button>
        </div>
        <h1 class="title">${pick ? 'Ajouter un exercice' : 'Exercices'}</h1>
      </header>

      ${form ? `
      <form class="card" data-submit="save">
        <label class="field"><span>Nom</span><input type="text" name="name" required placeholder="Ex. Fentes marchées" value="${esc(form.name || '')}"></label>
        <label class="field"><span>Catégorie</span>
          <select name="cat">${CATEGORIES.map((c) => `<option ${c === (form.cat || 'Force') ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="field"><span>Mesure</span>
          <select name="measure">${Object.entries(MEASURES).map(([k, m]) => `<option value="${k}">${m.label}</option>`).join('')}</select></label>
        <div class="row-gap"><button type="button" class="btn ghost" data-action="closeForm">Annuler</button><button class="btn primary grow">Ajouter</button></div>
      </form>` : ''}

      <label class="search">${icon('search', 16)}<input type="search" placeholder="Rechercher" value="${esc(ui.libQuery || '')}" data-input="query" aria-label="Rechercher un exercice"></label>
      <div class="chips scroll">${['Tous', ...CATEGORIES].map((c) => `<button type="button" class="chip ${c === f ? 'on' : ''}" aria-pressed="${c === f}" data-action="filter" data-k="${c}">${c}</button>`).join('')}</div>

      <div class="list" data-list>${list.map((e) => {
        const last = lastSetsFor(e.id);
        const meta = `${e.cat} · ${MEASURES[e.measure]?.label || ''}`;
        return `<div class="list-row">
          ${pick ? `<button type="button" class="grow row-btn" data-action="add" data-id="${e.id}"><span>${esc(e.name)}</span><br><span class="sub small">${meta}</span></button>${icon('plus', 16)}`
            : `<span class="grow">${esc(e.name)}<br><span class="sub small">${meta}${last ? ' · dernière fois le ' + last.date.slice(8) + '/' + last.date.slice(5, 7) : ''}</span></span>
               ${e.custom ? `<button type="button" class="icon-btn" aria-label="Supprimer ${esc(e.name)}" data-action="del" data-id="${e.id}">${icon('trash', 16)}</button>` : ''}`}
        </div>`;
      }).join('') || '<p class="sub">Aucun exercice trouvé.</p>'}</div>`;
  },
  actions: {
    query(el, { ui, rerender }) {
      ui.libQuery = el.value;
      const pos = el.selectionStart;
      rerender();
      const input = document.querySelector('.search input');
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    },
    filter(el, { ui, rerender }) { ui.libFilter = el.dataset.k; rerender(); },
    openForm(el, { ui, rerender }) { ui.libForm = {}; rerender(); },
    closeForm(el, { ui, rerender }) { ui.libForm = null; rerender(); },
    save(form, { ui, store, rerender }) {
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      store.update((s) => { s.exercises.push({ id: 'c-' + uid(), name, cat: fd.get('cat'), measure: fd.get('measure'), custom: true }); }, { silent: true });
      ui.libForm = null;
      window.dispatchEvent(new CustomEvent('toast', { detail: `${name} ajouté` }));
      rerender();
    },
    del(el, { store }) {
      if (!confirm('Supprimer cet exercice de la bibliothèque ?')) return;
      store.update((s) => { s.exercises = s.exercises.filter((e) => e.id !== el.dataset.id); });
    },
    add(el, { store, go }) {
      const id = el.dataset.id;
      const last = store.lastSetsFor(id);
      const ex = store.exById(id);
      const def = { wr: [20, 10], wd: [20, 25], dt: [500, 0], run: [5, 0], r: [0, 10], t: [0, 60] }[ex.measure] || [0, 0];
      const sets = last ? last.sets.map((x) => ({ a: x.a, b: x.b, done: false })) : Array.from({ length: 3 }, () => ({ a: def[0], b: def[1], done: false }));
      store.update((s) => {
        if (!s.active) return;
        s.active.exercises.push({ exId: id, sets });
        s.active.cur = s.active.exercises.length - 1;
        s.active.restUntil = null;
      }, { silent: true });
      go('seance');
    }
  }
};
