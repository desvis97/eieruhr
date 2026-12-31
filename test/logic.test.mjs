import test from 'node:test'; import assert from 'node:assert/strict';
import { secs, plan, confirm, shift, due, progress, GRAMS, METHODS } from '../logic.js';
const o = { n: [0, 1, 2, 0, 1], size: 'M', cold: true, m: 'boil', together: true, fine: 0 };
test('Garzeit steigt mit Gargrad und Größe', () => {
  for (const m in METHODS) for (const cold of [true, false]) {
    for (const size in GRAMS) for (let d = 1; d < 5; d++) assert(secs(d, { ...o, m, cold, size }) > secs(d - 1, { ...o, m, cold, size }));
    for (let d = 0; d < 5; d++) assert(secs(d, { ...o, m, cold, size: 'XL' }) > secs(d, { ...o, m, cold, size: 'S' }));
  }
});
test('gleichzeitig: gleiches Ende, volle Garzeit', () => {
  const p = plan(o), T = p[0].end;
  for (const e of p) { assert.equal(e.end, T); assert.equal(e.end - e.at, e.s); }
  assert.equal(p[0].d, 4); assert.deepEqual(p.map(e => e.st), [1, 0, 0]);
});
test('kalt aufsetzen: alle von Anfang an drin', () => assert(plan({ ...o, m: 'cold' }).every(e => e.at === 0 && e.st === 1)));
test('spät eingelegt behält Garzeit', () => {
  const p = plan(o), t = p[1].at + 40; confirm(p, t);
  assert.equal(p[1].end, t + p[1].s); assert.equal(p[1].st, 1);
});
test('Verschieben nie in die Vergangenheit', () => { const p = plan(o), t = p[1].at - 5; shift(p, -15, t); assert(p.every(e => due(e) > t)); });
test('Fortschritt erreicht den Gargrad', () => { for (let d = 0; d < 5; d++) assert(Math.abs(progress(secs(d, o), o) - d) < .1); });
