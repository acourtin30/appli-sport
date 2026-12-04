// Réglages : profil, bibliothèque, sauvegarde, historique

import { esc, toNum, fmtShort, hhmmss, iso } from '../util.js';
import { workoutTotals } from '../workout.js';
import { exportJSON, importJSON, reset } from '../store.js';
import { icon, segmented } from './ui.js';

export default {
  fullscreen: true,
  render(s) {
    const p = s.profile;
    const exById = (id) => s.exercises.find((e) => e.id === id);
    const hist = s.workouts.slice(-15).reverse();
    return `
      <header class="head">
        <div class="head-row"><a class="icon-btn" href="#/" aria-label="Retour">${icon('back', 18)}</a></div>
        <h1 class="title">Réglages</h1>
      </header>

      <p class="eyebrow">Profil</p>
      <section class="card">
        <label class="field"><span>Prénom</span><input type="text" value="${esc(p.name)}" data-change="pf" data-k="name"></label>
        <div class="field"><span>Sexe</span>${segmented([['h', 'Homme'], ['f', 'Femme']], p.sex, 'sex')}</div>
        <div class="grid3">
          <label class="field"><span>Âge</span><input type="number" inputmode="numeric" value="${p.age}" data-change="pf" data-k="age"></label>
          <label class="field"><span>Taille</span><input type="number" inputmode="numeric" value="${p.height}" data-change="pf" data-k="height"></label>
          <label class="field"><span>Poids</span><input type="number" inputmode="decimal" step="0.1" value="${p.weight}" data-change="pf" data-k="weight"></label>
        </div>
      </section>

      <p class="eyebrow">Entraînement</p>
      <div class="list">
        <a class="list-row tap" href="#/exercices"><span class="grow">Bibliothèque d’exercices</span><span class="sub small">${s.exercises.length}</span>${icon('next', 16)}</a>
        <a class="list-row tap" href="#/bienvenue?objectif=1"><span class="grow">Nouvel objectif / refaire le plan</span>${icon('next', 16)}</a>
      </div>

      <p class="eyebrow">Sauvegarde</p>
      <p class="hint">Tes données restent sur ce téléphone. Exporte-les régulièrement : vider le cache du navigateur les efface.</p>
      <div class="row-gap">
        <button type="button" class="btn light grow" data-action="export">Exporter</button>
        <label class="btn ghost grow">Importer<input type="file" accept="application/json,.json" data-change="import" hidden></label>
      </div>

      <p class="eyebrow">Historique</p>
      ${hist.length ? `<div class="list">${hist.map((w) => {
        const t = workoutTotals(w, exById);
        const dur = w.endedAt ? hhmmss((w.endedAt - w.startedAt) / 1000) : '';
        const extra = [t.km ? `${t.km.toFixed(1).replace('.', ',')} km` : '', t.tonnage ? `${Math.round(t.tonnage)} kg` : '', dur].filter(Boolean).join(' · ');
        return `<div class="list-row"><span class="list-day">${fmtShort(w.date)}</span><span class="grow">${esc(w.name)}<br><span class="sub small">${extra}</span></span>
          <button type="button" class="icon-btn" aria-label="Supprimer la séance" data-action="delW" data-id="${w.id}">${icon('trash', 16)}</button></div>`;
      }).join('')}</div>` : '<p class="sub">Aucune séance enregistrée.</p>'}

      <button type="button" class="btn danger block" data-action="reset">Tout effacer</button>
      <p class="hint center">Appli sport · V1</p>`;
  },
  actions: {
    pf(el, { store }) {
      const k = el.dataset.k;
      store.update((s) => {
        s.profile[k] = k === 'name' ? el.value.trim() : toNum(el.value);
        if (k === 'weight') s.weights.push({ date: iso(), kg: s.profile.weight });
      });
    },
    sex(el, { store }) { store.update((s) => { s.profile.sex = el.dataset.k; }); },
    export() { exportJSON(); },
    async import(el) {
      const file = el.files?.[0];
      if (!file) return;
      if (!confirm('Remplacer toutes les données actuelles par ce fichier ?')) return;
      try {
        await importJSON(file);
        window.dispatchEvent(new CustomEvent('toast', { detail: 'Données importées' }));
      } catch (e) {
        window.dispatchEvent(new CustomEvent('toast', { detail: 'Fichier invalide' }));
      }
    },
    delW(el, { store }) {
      if (!confirm('Supprimer cette séance de l’historique ?')) return;
      store.update((s) => {
        s.workouts = s.workouts.filter((w) => w.id !== el.dataset.id);
        s.plan?.weeks.forEach((wk) => wk.sessions.forEach((x) => { if (x.workoutId === el.dataset.id) { x.done = false; x.workoutId = null; } }));
      });
    },
    reset(el, { go }) {
      if (!confirm('Effacer toutes tes données ? Pense à exporter avant.')) return;
      if (!confirm('Vraiment tout effacer ?')) return;
      reset();
      go('bienvenue');
    }
  }
};
