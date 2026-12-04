// Petites fonctions utilitaires partagées

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const pad = (n) => String(n).padStart(2, '0');

/** Date locale -> 'YYYY-MM-DD' */
export function iso(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' -> Date locale à midi (évite les soucis de fuseau) */
export function parse(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

/** Lundi de la semaine d'une date (0 = lundi … 6 = dimanche) */
export const dow = (s) => (parse(s).getDay() + 6) % 7;
export const mondayOf = (s) => addDays(s, -dow(s));

export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

export const DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const DAYS_LONG = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function fmtLong(s) {
  const d = parse(s);
  return `${DAYS_LONG[dow(s)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function fmtShort(s) {
  const d = parse(s);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}
export function fmtDate(s) {
  const d = parse(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Nombre au format français : 2 590 / 77,5 */
export function num(v, dec = 0) {
  if (v === null || v === undefined || isNaN(v)) return '—';
  return Number(v).toLocaleString('fr-FR', { maximumFractionDigits: dec, minimumFractionDigits: 0 });
}

/** '77,5' ou '77.5' -> 77.5 */
export function toNum(s) {
  if (typeof s === 'number') return s;
  const v = parseFloat(String(s).replace(',', '.'));
  return isNaN(v) ? 0 : v;
}

export function mmss(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${pad(sec % 60)}`;
}

export function hhmmss(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  return h ? `${h}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}` : mmss(sec);
}

/** Échappe le texte saisi par l'utilisateur avant de l'insérer dans le HTML */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
