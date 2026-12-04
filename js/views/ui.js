// Composants d'interface partagés

import { TYPE_TONE, UNIT } from '../data.js';
import { mmss, num, esc } from '../util.js';

const P = {
  home: '<path d="M4 11l8-6 8 6v8.5a.5.5 0 01-.5.5H15v-6H9v6H4.5a.5.5 0 01-.5-.5z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  nutrition: '<path d="M12 7c-2-2-6-1.5-6.5 2.5C5 14 8 20 10.5 20c1 0 1-.6 1.5-.6s.5.6 1.5.6C16 20 19 14 18.5 9.5 18 5.5 14 5 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M3 20h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  dumbbell: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'
};

export function icon(name, size = 20, stroke = 1.6) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}

export const tone = (type) => 'tone-' + (TYPE_TONE[type] || (type === 'race' ? 'accent' : 'none'));

/** Valeur affichée selon son type */
export function fmtVal(kind, v) {
  if (kind === 'time') return mmss(v || 0);
  if (kind === 'km') return num(v, 2);
  if (kind === 'kg') return num(v, 2);
  return num(v);
}

export function unitLabel(kind) {
  return UNIT[kind] || '';
}

/** 'm:ss' ou secondes -> secondes */
export function parseTime(s) {
  s = String(s).trim();
  if (!s) return 0;
  if (s.includes(':')) {
    const parts = s.split(':').map((x) => parseInt(x, 10) || 0);
    return parts.reduce((t, x) => t * 60 + x, 0);
  }
  return parseFloat(s.replace(',', '.')) || 0;
}

export function header(title, { sub = '', left = '', right = '' } = {}) {
  return `<header class="head">
    <div class="head-row">${left}<div class="grow"></div>${right}</div>
    ${sub ? `<p class="eyebrow">${esc(sub)}</p>` : ''}
    <h1 class="title">${esc(title)}</h1>
  </header>`;
}

export function segmented(items, current, action) {
  return `<div class="seg" role="group">${items.map(([k, label]) =>
    `<button type="button" class="${k === current ? 'on' : ''}" aria-pressed="${k === current}" data-action="${action}" data-k="${k}">${esc(label)}</button>`).join('')}</div>`;
}

export function empty(text, cta = '') {
  return `<div class="empty"><p>${esc(text)}</p>${cta}</div>`;
}
