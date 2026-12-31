// Alarm als durchlaufende Tonspur: kaum hörbarer Grundton, dann Klingeln zum richtigen Zeitpunkt.
// Handys lassen laufende Medien auch bei gesperrtem Bildschirm weiterspielen, während sie
// normale JavaScript-Timer anhalten. Deshalb steckt die ganze Zeitplanung in der Audiodatei.
const RATE = 8000, RING = 180;

/** events: [{t, end}] in Sekunden ab jetzt; vor t gibt es einen kurzen Hinweiston. */
export function buildTrack(events) {
  const len = Math.ceil((Math.max(0, ...events.map(e => e.t)) + RING) * RATE);
  const buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf), pcm = new Int16Array(buf, 44);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, len * 2, true);
  // 40 Hz sehr leise: auf Handylautsprechern unhörbar, hält die Wiedergabe aber aktiv.
  for (let i = 0; i < 200; i++) pcm[i] = Math.round(24 * Math.sin(2 * Math.PI * i / 200));
  for (let n = 200; n < len; n *= 2) pcm.copyWithin(n, 0, Math.min(n, len - n));
  const tone = (at, f, dur, vol) => {
    const a = Math.round(at * RATE), n = Math.round(dur * RATE);
    for (let i = 0; i < n && a + i < len; i++) if (a + i >= 0) {
      const p = 2 * Math.PI * f * i / RATE, env = Math.min(1, i / 60, (n - i) / 400);
      pcm[a + i] = 32000 * vol * env * (.78 * Math.sin(p) + .22 * Math.sin(3 * p));
    }
  };
  for (const e of events) {
    if (e.t > 25) tone(e.t - 20, 660, .25, .35);
    for (let t = Math.max(0, e.t); t < e.t + RING; t += 1.6)
      [880, 1109, 1319].forEach((f, i) => tone(t + i * .2, f, .18, .95));
  }
  return new Blob([buf], { type: 'audio/wav' });
}

const el = new Audio();
el.preload = 'auto';
let url = null, zero = 0, on = false;
const expected = () => (Date.now() - zero) / 1000;

async function play() {
  try { await el.play(); } catch { return false; }
  sync(); return true;
}
/** Position an die echte Uhr angleichen, etwa nach einem Anruf. */
function sync() {
  const x = expected();
  if (on && el.duration && x < el.duration && Math.abs(el.currentTime - x) > .7) el.currentTime = x;
}
export const alarm = {
  /** Muss aus einem Tippen heraus aufgerufen werden. */
  set(events) {
    if (url) URL.revokeObjectURL(url);
    zero = Date.now(); on = true;
    el.src = url = URL.createObjectURL(buildTrack(events));
    return play();
  },
  stop() { on = false; el.pause(); },
  resume() { return on && el.paused && !el.ended ? play() : Promise.resolve(!el.paused); },
  sync,
  get active() { return on && !el.paused && !el.ended; },
  get ended() { return on && el.ended; },
  test() { if (!on) { el.src = URL.createObjectURL(buildTrack([{ t: 0 }])); el.play().catch(() => {}); setTimeout(() => { if (!on) el.pause(); }, 1500); } },
};
