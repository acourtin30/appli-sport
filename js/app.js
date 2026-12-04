// Point d'entrée : navigation, rendu des écrans, gestion des actions

import * as store from './store.js';
import onboarding from './views/onboarding.js';
import home from './views/home.js';
import session from './views/session.js';
import planning from './views/planning.js';
import nutrition from './views/nutrition.js';
import progress from './views/progress.js';
import library from './views/library.js';
import settings from './views/settings.js';
import { icon } from './views/ui.js';

const ROUTES = {
  '': home, bienvenue: onboarding, seance: session, planning, nutrition,
  progres: progress, exercices: library, reglages: settings
};

const TABS = [
  ['', 'home', 'Accueil'],
  ['planning', 'calendar', 'Planning'],
  ['nutrition', 'nutrition', 'Nutrition'],
  ['progres', 'chart', 'Progrès']
];

// État d'interface (non sauvegardé) partagé avec les écrans
export const ui = {};

const root = document.getElementById('app');
let current = null;
let currentName = '';
let params = new URLSearchParams();

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?');
  return { name: path || '', params: new URLSearchParams(q || '') };
}

export function go(path) {
  location.hash = '#/' + path;
}

function render() {
  const s = store.get();
  let { name, params: p } = parseHash();
  if (!s.profile || !s.objective) {
    if (name !== 'bienvenue') name = 'bienvenue';
  }
  const view = ROUTES[name] || home;
  if (view !== current) {
    current?.onLeave?.();
    current = view;
    currentName = name;
    window.scrollTo(0, 0);
  }
  params = p;
  const showTabs = !view.fullscreen;
  const scrollY = window.scrollY;
  root.innerHTML = `
    <main class="screen ${showTabs ? 'with-tabs' : ''}">${view.render(s, params, ui)}</main>
    ${showTabs ? tabbar(name) : ''}`;
  window.scrollTo(0, scrollY);
  view.onRender?.(root, s, params, ui);
}

function tabbar(active) {
  const s = store.get();
  const activeTab = TABS.some((t) => t[0] === active) ? active : null;
  return `<nav class="tabbar" aria-label="Navigation principale">
    ${TABS.slice(0, 2).map((t) => tab(t, activeTab)).join('')}
    <a class="tab-start" href="#/seance" aria-label="${s.active ? 'Reprendre la séance' : 'Démarrer une séance'}">${icon(s.active ? 'play' : 'plus', 22)}</a>
    ${TABS.slice(2).map((t) => tab(t, activeTab)).join('')}
  </nav>`;
}

function tab([path, ic, label], active) {
  const on = path === active;
  return `<a class="tab ${on ? 'on' : ''}" href="#/${path}" ${on ? 'aria-current="page"' : ''}>${icon(ic, 22)}<span>${label}</span></a>`;
}

// Délégation des événements vers l'écran courant
root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || !root.contains(el)) return;
  const fn = current?.actions?.[el.dataset.action];
  if (fn) {
    e.preventDefault();
    fn(el, { store, ui, params, go, rerender: render, event: e });
  }
});

['input', 'change'].forEach((type) => {
  root.addEventListener(type, (e) => {
    const el = e.target.closest(`[data-${type}]`);
    if (!el) return;
    const fn = current?.actions?.[el.dataset[type]];
    if (fn) fn(el, { store, ui, params, go, rerender: render, event: e });
  });
});

root.addEventListener('submit', (e) => {
  const el = e.target.closest('[data-submit]');
  if (!el) return;
  e.preventDefault();
  const fn = current?.actions?.[el.dataset.submit];
  if (fn) fn(el, { store, ui, params, go, rerender: render, event: e });
});

// Petits messages éphémères
export function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}
window.addEventListener('toast', (e) => toast(e.detail));

window.addEventListener('hashchange', render);
store.subscribe(() => render());
export const rerender = render;
render();

// Mode hors ligne
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
