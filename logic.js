// Garzeiten und Ablaufplanung. Keine Browser-Abhängigkeiten, siehe test/logic.test.mjs.
export const NAMES = ['Flüssig', 'Weich', 'Wachsweich', 'Schnittfest', 'Hart'];
export const DESC = ['Dotter läuft', 'Flüssig mit festem Rand', 'Cremig wie Honig', 'Fest, Mitte noch saftig', 'Durchgehend fest'];
export const GRAMS = { S: 50, M: 58, L: 68, XL: 76 };
export const METHODS = {
  boil: ['Kochendes Wasser', 'Eier kommen ins sprudelnde Wasser'],
  cold: ['Kalt aufsetzen', 'Eier und Wasser zusammen erhitzen'],
  steam: ['Dampf', 'Topf mit Einsatz oder Eierkocher'],
  poach: ['Pochiert', 'Ohne Schale im heißen Wasser'],
};
const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Wärmeleitung in einer Kugel (Formel nach C. Williams). Die Zieltemperaturen sind auf
// übliche Küchenzeiten geeicht: Größe M aus dem Kühlschrank braucht 4:30 bis 10:00.
const CORE = [62.8, 67.9, 74.4, 79.5, 83.6];
const core = d => { const i = Math.min(3, Math.floor(d)); return lerp(CORE[i], CORE[i + 1], d - i); };
const boil = (d, g, t0) => 27.1 * g ** (2 / 3) * Math.log(.76 * (100 - t0) / (100 - core(d)));

/** Garzeit in Sekunden. o: {size, cold, m, fine}; bei m='cold' ab dem Sprudeln. */
export function secs(d, o) {
  const g = GRAMS[o.size], c = boil(d, g, 4), r = o.cold ? 0 : c - boil(d, g, 20);
  const s = o.m === 'boil' ? c - r : o.m === 'steam' ? (c - r) * 1.08
    : o.m === 'cold' ? c - 135 * (g / 58) ** (2 / 3) - r / 3 : c * .65 - r / 2;
  return Math.max(60, Math.round((s + (o.fine || 0)) / 5) * 5);
}

/** Beim kalten Aufsetzen liegen alle Eier von Anfang an im Topf. */
export const isTogether = o => o.together && o.m !== 'cold';

/** Plan je Sorte in Sekunden ab Start: at = einlegen, end = herausnehmen. */
export function plan(o) {
  const rows = o.n.map((n, d) => ({ d, n, s: secs(d, o) })).filter(r => r.n > 0);
  const T = Math.max(...rows.map(r => r.s)), tog = isTogether(o);
  return rows.map(r => ({ ...r, at: tog ? T - r.s : 0, end: tog ? T : r.s, st: tog && r.s < T ? 0 : 1 }))
    .sort((a, b) => a.at - b.at || a.end - b.end);
}

/** Zeitpunkt des nächsten Handgriffs. st: 0 = wartet, 1 = im Topf, 2 = draußen. */
export const due = e => e.st === 0 ? e.at : e.st === 1 ? e.end : Infinity;

/** Fällige Eier bestätigen. Spät eingelegte Eier bekommen ihre volle Garzeit. */
export function confirm(eggs, t) {
  for (const e of eggs) {
    if (due(e) > t) continue;
    if (e.st === 0) { if (t - e.at > 20) { e.at = t; e.end = t + e.s; } e.st = 1; } else e.st = 2;
  }
}

/** Restzeit für alle offenen Eier verschieben, ohne etwas in die Vergangenheit zu legen. */
export function shift(eggs, a, t) {
  const open = eggs.filter(e => e.st < 2);
  a = Math.max(a, Math.min(0, Math.max(...open.map(e => t + 1 - due(e)))));
  for (const e of open) { e.end += a; if (e.st === 0) e.at += a; }
}

/** Gargrad (-1 roh bis 4 hart) nach t Sekunden im Topf. */
export function progress(t, o) {
  const z = secs(0, o);
  if (t < z) return -1 + Math.max(0, t) / z;
  let d = 0;
  while (d < 4 && secs(Math.min(4, d + .05), o) <= t) d += .05;
  return Math.min(4, d);
}

export const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
