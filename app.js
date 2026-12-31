import { NAMES, DESC, METHODS, GRAMS, secs, plan, isTogether, due, confirm, shift, progress, fmt, clamp } from './logic.js';
import { alarm } from './alarm.js';
import { egg } from './egg.js';

const app = document.getElementById('app'), $ = s => app.querySelector(s), KEY = 'eieruhr-v2';
const S = { n: [0, 0, 2, 0, 0], size: 'M', cold: true, m: 'boil', together: true, fine: 0, favs: [], run: null, hint: true };
const valid = o => o && Array.isArray(o.n) && o.n.length === 5 && o.n.every(x => Number.isInteger(x) && x >= 0 && x <= 12) && GRAMS[o.size] && METHODS[o.m];
try { const o = JSON.parse(localStorage.getItem(KEY)); if (valid(o)) { Object.assign(S, o); S.favs = S.favs.filter(valid); } } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const pick = o => ({ n: [...o.n], size: o.size, cold: o.cold, m: o.m, together: o.together, fine: o.fine });

const total = () => S.n.reduce((a, b) => a + b, 0), kinds = () => S.n.filter(Boolean).length;
const label = e => `${e.n} × ${NAMES[e.d]}`, names = l => l.map(label).join(' und ');
const sum = o => o.n.map((n, d) => n ? `${n} × ${NAMES[d]}` : '').filter(Boolean).join(', ');
const li = a => a.map(t => `<li>${t}</li>`).join('');
const clock = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

const STEPS = ['eier', 'kochen', 'start'];
const step = () => Math.max(0, STEPS.indexOf(location.hash.slice(1)));
const goto = i => { if (i === step()) draw(true); else location.hash = STEPS[i]; };
let shown = '', installEvent = null;
const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

const opts = (key, list, cls = '', n = list.length) => `<div class="opts ${cls}" style="--n:${n}">${list.map(([v, a, b]) => `<button data-set="${key}" data-v="${v}" aria-pressed="${String(S[key]) === String(v)}">${a}${b ? `<small>${b}</small>` : ''}</button>`).join('')}</div>`;
const bar = (next, dis) => `<div class="bar">${step() ? '<button class="back" data-act="back">Zurück</button>' : ''}<button class="go" data-act="next" ${dis ? 'disabled' : ''}>${next}</button></div>`;
const head = t => `<div class="steps" role="img" aria-label="Schritt ${step() + 1} von 3">${[0, 1, 2].map(i => `<i class="${i <= step() ? 'on' : ''}"></i>`).join('')}</div><div class="view"><h1 tabindex="-1">${t}</h1>`;

const VIEWS = [
  () => head('Wie viele Eier, und wie weich?') +
    S.n.map((n, d) => `<div class="kind ${n ? 'on' : ''}">${egg(d)}<div><b>${NAMES[d]}</b><small>${DESC[d]}</small></div><div class="cnt"><button data-dec="${d}" aria-label="Weniger ${NAMES[d]}" ${n ? '' : 'disabled'}>−</button><span>${n}</span><button data-inc="${d}" aria-label="Mehr ${NAMES[d]}" ${n > 11 ? 'disabled' : ''}>+</button></div></div>`).join('') +
    (S.favs.length ? `<h2>Favoriten</h2><div class="favs">${S.favs.map((f, i) => `<div class="fav"><button data-fav="${i}">${sum(f)}<small>${METHODS[f.m][0]}, Größe ${f.size}</small></button><button data-unfav="${i}" aria-label="Favorit löschen">×</button></div>`).join('')}</div>` : '') +
    (!installed && S.hint ? `<div class="state"><span style="flex:1">${ios ? 'Als App installieren: in Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.' : installEvent ? 'Eieruhr als App auf dem Home-Bildschirm ablegen.' : 'Als App installieren: im Browser-Menü „Zum Startbildschirm hinzufügen“ wählen.'}</span>${installEvent ? '<button data-act="install">Installieren</button>' : ''}<button data-act="nohint" style="background:none;color:inherit;padding:0 6px" aria-label="Hinweis schließen">×</button></div>` : '') +
    '</div>' + bar(total() ? `Weiter mit ${total()} ${total() === 1 ? 'Ei' : 'Eiern'}` : 'Wähle mindestens ein Ei', !total()),
  () => head('Wie kochst du sie?') +
    opts('m', Object.entries(METHODS).map(([k, v]) => [k, ...v]), 'big', 2) +
    '<h2>Eier kommen aus</h2>' + opts('cold', [[true, 'Kühlschrank'], [false, 'Raumtemperatur']]) +
    '<h2>Größe</h2>' + opts('size', [['S', 'S', 'bis 53 g'], ['M', 'M', '53–63 g'], ['L', 'L', '63–73 g'], ['XL', 'XL', 'ab 73 g']]) +
    '<p class="note">Die Größe steht auf der Packung. Im Zweifel M.</p></div>' + bar('Weiter'),
  () => {
    const p = plan(S), T = Math.max(...p.map(e => e.end)), first = p.filter(e => e.st === 1), tog = isTogether(S);
    return head(kinds() < 2 ? `${fmt(T)} Minuten` : tog ? `Alle fertig nach ${fmt(T)}` : `Fertig nach ${fmt(p[0].end)} bis ${fmt(T)}`) +
      `<div class="plan">${lanes(p, T)}</div>` +
      (kinds() > 1 ? (S.m === 'cold' ? '<p class="note" style="margin-top:4px">Beim kalten Aufsetzen liegen alle Eier von Anfang an im Topf, deshalb werden sie nacheinander fertig. Für gleichzeitig fertige Eier wähle eine andere Zubereitung.</p>'
        : opts('together', [[true, 'Gleichzeitig fertig', 'nacheinander einlegen'], [false, 'Nacheinander fertig', 'zusammen einlegen']])) : '') +
      `<h2>Vorher</h2><ul class="tips">${li(PREP[S.m])}</ul>` +
      `<h2>Zu weich oder zu hart geworden?</h2><div class="fine"><button data-fine="-15" aria-label="15 Sekunden kürzer">−15 s</button><b>${S.fine ? (S.fine > 0 ? '+' : '−') + Math.abs(S.fine) + ' s' : 'normal'}</b><button data-fine="15" aria-label="15 Sekunden länger">+15 s</button></div>` +
      '<h2>Ton</h2><div class="fine"><button data-act="test">Alarm anhören</button><button data-act="save">Als Favorit speichern</button></div>' +
      '<p class="note">Stell die Medienlautstärke laut. Zeiten sind Richtwerte bis etwa 500 m Höhe. Für Schwangere, Kleinkinder, Ältere und Immungeschwächte Eier immer ganz hart kochen.</p></div>' +
      bar(S.m === 'cold' ? 'Herd ist an' : kinds() > 1 && tog ? `${names(first)} drin: Start` : first.reduce((a, e) => a + e.n, 0) === 1 ? 'Ei ist drin: Start' : 'Eier sind drin: Start');
  },
];
const PREP = {
  boil: ['Wasser aufkochen, bis es sprudelt.', 'Eier vorsichtig mit dem Löffel einlegen. Sie sollen ganz bedeckt sein.'],
  cold: ['Eier im Topf gut mit kaltem Wasser bedecken.', 'Herd auf volle Stufe. Die Zeit läuft erst ab dem Sprudeln.'],
  steam: ['Etwa 2 cm Wasser im Topf mit Einsatz aufkochen.', 'Eier hinein, Deckel drauf. Beim elektrischen Eierkocher gilt der Messbecher, die Zeit ist dann nur ein Anhalt.'],
  poach: ['Wasser mit einem Schuss Essig leise sieden lassen.', 'Eier einzeln in Tassen aufschlagen und hineingleiten lassen.'],
};
const lanes = (p, T, t = -1) => p.map(e => {
  const pc = x => clamp(x / T * 100, 0, 100), d = due(e) - t, now = t >= 0;
  const txt = !now ? (e.at ? `einlegen nach ${fmt(e.at)}` : `${fmt(e.s)} im Topf`) : e.st === 2 ? 'fertig' : d <= 0 ? (e.st ? 'jetzt raus' : 'jetzt rein') : (e.st ? 'raus in ' : 'rein in ') + fmt(d);
  return `<div class="lane"><div><span>${label(e)}</span><span>${txt}</span></div><div class="track"><i style="left:${pc(e.at)}%;width:${pc(e.end - e.at)}%"></i>${now && e.st ? `<i style="left:${pc(e.at)}%;width:${pc(Math.min(t, e.end) - e.at)}%"></i>` : ''}</div></div>`;
}).join('');

function draw(focus) {
  if (S.run) return drawRun();
  if (step() && !total()) return goto(0);
  const key = 'step' + step(), a = document.activeElement?.closest?.('#app button'), sel = a && [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${x.value}"]`).join('');
  app.innerHTML = VIEWS[step()]();
  if (focus || shown !== key) { scrollTo(0, 0); if (shown) $('h1').focus({ preventScroll: true }); } else if (sel) $(sel)?.focus({ preventScroll: true });
  shown = key; document.title = 'Eieruhr'; keep();
}

/* Laufender Timer */
let lock = null, armed = 0, buzz = 0;
const now = () => (Date.now() - S.run.t0) / 1000;
async function wake() { try { if (S.run && !lock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } } catch { lock = null; } }
function arm() {
  const r = S.run, t = now(), ev = [];
  for (const e of r.eggs) { if (e.st === 0) ev.push({ t: e.at - t }); if (e.st < 2) ev.push({ t: e.end - t }); }
  if (ev.length) alarm.set(ev).then(media); else alarm.stop();
}
function media() {
  if (!('mediaSession' in navigator) || !S.run?.t0) return;
  const open = S.run.eggs.filter(e => e.st < 2).sort((a, b) => due(a) - due(b)), e = open[0];
  try {
    navigator.mediaSession.metadata = e ? new MediaMetadata({ title: `${label(e)}: ${clock(S.run.t0 + due(e) * 1000)} ${e.st ? 'raus' : 'rein'}`, artist: 'Eieruhr läuft', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }) : null;
    // Pause auf dem Sperrbildschirm darf den Alarm nicht abschalten.
    navigator.mediaSession.setActionHandler('pause', () => alarm.resume());
    navigator.mediaSession.setActionHandler('play', () => alarm.resume());
    for (const a of ['seekto', 'seekforward', 'seekbackward', 'stop']) navigator.mediaSession.setActionHandler(a, () => alarm.sync());
  } catch {}
}
function start() {
  S.run = { o: pick(S), eggs: plan(S), t0: S.m === 'cold' ? 0 : Date.now() };
  if (S.run.t0) arm();
  wake(); keep(); draw(); scrollTo(0, 0);
}
const AFTER = {
  soft: ['Etwa 30 Sekunden kalt abschrecken, dann gart der Dotter nicht weiter.', 'Sofort essen.'],
  hard: ['1 bis 2 Minuten in kaltes Wasser legen.', 'Am dicken Ende anklopfen und unter Wasser pellen.', 'Zum Aufheben nicht abschrecken: mit heiler Schale im Kühlschrank etwa zwei Wochen haltbar.'],
  poach: ['Mit der Schaumkelle herausheben und abtropfen lassen.', 'Gleich servieren, erst am Tisch salzen.'],
};
const after = (o, l) => o.m === 'poach' ? AFTER.poach : [...l.some(e => e.d < 3) ? AFTER.soft : [], ...l.some(e => e.d > 2) ? AFTER.hard : []];

function drawRun() {
  shown = 'run';
  app.innerHTML = `<div class="top"><b>Eieruhr</b><button data-act="cancel" id="cancel">Abbrechen</button></div>
<div class="view"><div class="hero"><div class="pic"></div><p class="say" aria-live="assertive"></p><p class="time" role="timer"></p><p class="sub"></p></div>
<div class="state" id="sound"></div><div id="lanes"></div>
<div class="fine" id="adj"><button data-adj="-15">−15 s</button><b>Restzeit</b><button data-adj="15">+15 s</button></div>
<h2 id="th">Tipp</h2><ul class="tips" id="tips"></ul></div><div class="bar" id="rb"><button class="go" data-act="ok"></button></div>`;
  tick();
}
const put = (s, h) => { const e = $(s); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
function tick() {
  const r = S.run; if (!r || shown !== 'run') return;
  const wait = !r.t0, t = wait ? 0 : now(), open = r.eggs.filter(e => e.st < 2).sort((a, b) => due(a) - due(b));
  const fin = !open.length, hot = wait ? [] : open.filter(e => due(e) <= t), ins = hot.filter(e => !e.st), outs = hot.filter(e => e.st);
  const n = hot[0] || open[0] || r.eggs.at(-1), left = due(n) - t, same = open.filter(e => due(e) === due(n) && e.st === n.st);
  $('.hero').classList.toggle('due', !!hot.length);
  const p = fin || (hot.length && n.st) || !n.st ? n.d : wait ? -1 : Math.min(n.d, progress(t - n.at, r.o));
  put('.pic', egg(Math.round(p * 20) / 20).replace(/clip-\d+/g, 'clip'));
  put('.say', fin ? 'Guten Appetit!' : wait ? 'Tippe, sobald das Wasser sprudelt' : hot.length ? [ins.length && `Jetzt rein: ${names(ins)}`, outs.length && `Jetzt raus: ${names(outs)}`].filter(Boolean).join('<br>') : `${names(same)} ${n.st ? 'raus' : 'rein'} in`);
  put('.time', fin ? 'Fertig' : wait ? 'Warten' : fmt(left));
  put('.sub', fin ? '' : wait ? `Danach ${fmt(Math.max(...r.eggs.map(e => e.end)))} Minuten` : hot.length ? (left < -5 ? `seit ${fmt(-left)} fällig` : '') : `um ${clock(r.t0 + due(n) * 1000)} Uhr`);
  put('#lanes', lanes(r.eggs, Math.max(...r.eggs.map(e => e.end)), t));
  $('#adj').hidden = wait || fin || !!hot.length;
  const ok = alarm.active;
  $('#sound').hidden = wait || fin; $('#sound').classList.toggle('bad', !ok);
  put('#sound', ok ? '<span>Alarm läuft, auch wenn du den Bildschirm sperrst. App nicht schließen und keine Musik oder Videos starten.</span>' : '<span style="flex:1">Der Alarm ist stumm, zum Beispiel weil etwas anderes abgespielt wurde.</span><button data-act="sound">Einschalten</button>');
  put('#tips', li(fin ? after(r.o, r.eggs) : wait ? ['Mit Deckel geht es schneller.'] : outs.length ? after(r.o, outs) : ins.length ? ['Vorsichtig zu den anderen Eiern legen. Der Topf bleibt auf dem Herd.'] : !n.st ? ['Leg die nächsten Eier schon bereit.', 'Merk dir, welche Eier zuerst drin waren, oder markiere sie mit Bleistift.'] : r.o.m === 'poach' ? ['Wasser nur sieden, nicht sprudeln lassen.', 'Schaumkelle bereitlegen.'] : r.o.m === 'steam' ? ['Deckel geschlossen halten.', 'Schüssel mit kaltem Wasser bereitstellen.'] : ['Hitze etwas reduzieren, es soll leicht weitersprudeln.', 'Schüssel mit kaltem Wasser bereitstellen.']));
  put('#th', fin || outs.length ? 'So geht es weiter' : 'Tipp');
  $('#rb').hidden = !(fin || wait || hot.length);
  put('#rb .go', fin ? 'Neue Eier kochen' : wait ? 'Es sprudelt: Zeit starten' : ins.length && outs.length ? 'Erledigt' : ins.length ? 'Sind drin' : 'Sind raus');
  $('#cancel').hidden = fin; put('#cancel', Date.now() < armed ? 'Wirklich abbrechen?' : 'Abbrechen');
  document.title = hot.length ? 'Jetzt! Eieruhr' : fin || wait ? 'Eieruhr' : `${fmt(left)} Eieruhr`;
  if (hot.length && Date.now() - buzz > 1600) { buzz = Date.now(); try { navigator.vibrate?.([200, 100, 200]); } catch {} }
}
function finish() { S.run = null; armed = 0; alarm.stop(); lock?.release().catch(() => {}); if (navigator.mediaSession) navigator.mediaSession.metadata = null; history.replaceState(null, '', '#eier'); draw(true); }

const ACT = {
  back: () => goto(step() - 1),
  next: () => step() < 2 ? goto(step() + 1) : start(),
  test: () => alarm.test(),
  save() {
    const f = pick(S);
    if (S.favs.some(x => JSON.stringify(x) === JSON.stringify(f))) return toast('Ist schon ein Favorit');
    S.favs.unshift(f); keep(); toast('Favorit gespeichert');
  },
  nohint() { S.hint = false; draw(); },
  async install() { installEvent.prompt(); await installEvent.userChoice; installEvent = null; draw(); },
  ok() {
    const r = S.run;
    if (!r.t0) r.t0 = Date.now(); else if (r.eggs.every(e => e.st === 2)) return finish(); else confirm(r.eggs, now());
    arm(); wake(); keep(); tick();
  },
  cancel() { if (Date.now() < armed) finish(); else { armed = Date.now() + 4000; tick(); } },
  sound() { arm(); tick(); },
};
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.act) return ACT[d.act]();
  if (d.inc) S.n[d.inc]++; else if (d.dec) S.n[d.dec]--;
  else if (d.set) S[d.set] = d.v === 'true' ? true : d.v === 'false' ? false : d.v;
  else if (d.fine) S.fine = clamp(S.fine + +d.fine, -90, 90);
  else if (d.fav) { Object.assign(S, pick(S.favs[d.fav])); return goto(2); }
  else if (d.unfav) { const i = +d.unfav, [f] = S.favs.splice(i, 1); toast('Favorit gelöscht', () => { S.favs.splice(i, 0, f); keep(); if (!S.run) draw(); }); }
  else if (d.adj) { shift(S.run.eggs, +d.adj, now()); arm(); keep(); return tick(); }
  draw();
});
let tt;
function toast(t, undo) {
  const b = document.getElementById('toast'); b.hidden = false; b.firstElementChild.textContent = t; b.lastElementChild.hidden = !undo;
  b.lastElementChild.onclick = () => { b.hidden = true; undo(); }; clearTimeout(tt); tt = setTimeout(() => { b.hidden = true; }, 5000);
}
addEventListener('hashchange', () => { if (!S.run) draw(); });
addEventListener('visibilitychange', () => { if (!document.hidden && S.run) { wake(); alarm.resume().then(() => alarm.sync()); tick(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (!S.run && !step()) draw(); });
setInterval(() => { tick(); if (S.run?.t0) alarm.sync(); }, 500);
draw();
if (S.run?.t0 && S.run.eggs.some(e => e.st < 2)) { arm(); wake(); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
