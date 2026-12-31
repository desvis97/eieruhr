import { clamp, NAMES } from './logic.js';
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
const YOLK = ['#ff8f00', '#ff9705', '#ffa114', '#ffb52e', '#ffd05c', '#ffe28c'];
const O = 'M100 8C148 8 186 88 186 150C186 206 148 242 100 242C52 242 14 206 14 150C14 88 52 8 100 8Z';
let uid = 0;
/** Eiquerschnitt als SVG. p: -1 roh bis 4 hart. */
export function egg(p) {
  const id = 'clip-' + (++uid), x = clamp(p + 1, 0, 5), i = Math.min(4, Math.floor(x)), y = mix(YOLK[i], YOLK[i + 1], x - i);
  const w = clamp(p + 1, 0, 1), wet = clamp(1 - p / 3.3, 0, 1), run = clamp(1.5 - p, 0, 1) * w;
  return `<svg viewBox="0 0 200 250" role="img" aria-label="Ei im Querschnitt, ${p < 0 ? 'noch roh' : NAMES[Math.round(p)].toLowerCase()}"><clipPath id="${id}"><path d="${O}"/></clipPath>
<path d="${O}" fill="#c98f52"/><g clip-path="url(#${id})"><path d="${O}" transform="translate(5 6) scale(.95)" fill="${mix('#eed893', '#e9e4d8', w)}"/><path d="${O}" transform="translate(4 4) scale(.93)" fill="${mix('#fbeec2', '#ffffff', w)}"/></g>
<circle cx="99" cy="152" r="57" fill="#f3dfa0" opacity="${clamp(.9 - p * .8, 0, .9)}"/>
<circle cx="99" cy="152" r="50" fill="${mix(y, '#d98200', .28)}"/><circle cx="97" cy="149" r="47" fill="${y}"/>
<circle cx="98" cy="151" r="${44 * wet}" fill="${mix(y, '#ff7a00', .5)}"/>
<path d="M112 186C116 204 112 215 121 221C131 226 137 217 134 206C132 197 137 190 138 176Z" fill="${mix(y, '#ff7a00', .35)}" opacity="${run}"/>
<path d="M66 140C69 125 80 115 95 113" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="${.25 + .6 * wet}"/></svg>`;
}
