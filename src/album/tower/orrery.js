/* THE ORRERY'S PLANETS (world 9, legs 8 and 9): seven worlds of metal on seven long arms round the stem, each turning at its
   own even speed: angle = its start + rate × t, so a leg puts them where they are out of the marble's way. The arms run under
   the great rings (y 846 to 858) and rise to their planets at the end. */
import * as THREE from 'three';
import { Slots, T4, torus, lathe, cyl, ball, box, pipe } from './kit.js';
import { WORLDS } from './plan.js';

/** a ball turned in belts of different metals: [[from°, to°, slot], …] by latitude */
function belts(S, R, L){ for (const [a, b, slot] of L){ const p = []; for (let i = 0; i <= 8; i++){ const q = (a + (b - a) * i / 8) * Math.PI / 180; p.push([Math.cos(q) * R, Math.sin(q) * R]); } S.add(slot, lathe(p, 72)); } return S; }
const PLANETS = [   // orbit, height of the arm, size, how it is made
  [27, 858, .9, (S, r) => S.add('steel', ball(r, 32)).add('gold', torus(r * 1.02, .05, 48, 6), T4(0, 0, 0, 1.2))],
  [32, 856, 1.5, (S, r) => belts(S, r, [[-90, -40, 'enamel'], [-40, 30, 'gold'], [30, 90, 'enamel']])],
  [38, 854, 1.7, (S, r) => { S.add('blued', ball(r, 40)); for (const [a, b, q] of [[.4, .5, .62], [2.2, -.2, .5], [3.6, .7, .45], [5.0, -.6, .4]]) S.add('verdigris', ball(r * q, 20), T4(Math.cos(a) * Math.cos(b) * r * .62, Math.sin(b) * r * .62, Math.sin(a) * Math.cos(b) * r * .62)); S.add('steel', ball(.42, 20), T4(r * 1.9, .5, 0)).add('brass', torus(r * 1.9, .03, 64, 5), T4(0, .1, 0, Math.PI / 2 - .25)); }],
  [45, 852, 1.2, (S, r) => S.add('copper', ball(r, 36)).add('enamel', ball(r * .36, 20), T4(0, r * .72, 0))],
  [58, 850, 5.2, (S, r) => belts(S, r, [[-90, -58, 'bronze'], [-58, -38, 'enamel'], [-38, -24, 'copper'], [-24, -6, 'enamel'], [-6, 12, 'copper'], [12, 20, 'gold'], [20, 36, 'enamel'], [36, 52, 'copper'], [52, 90, 'bronze']]).add('ruby', ball(1.0, 24), T4(r * .84, -r * .30, r * .32))],
  [74, 848, 3.9, (S, r) => { belts(S, r, [[-90, -30, 'brass'], [-30, 14, 'gold'], [14, 90, 'brass']]); for (const [q, w, k] of [[1.45, .28, 'gold'], [1.66, .16, 'enamel'], [1.92, .34, 'brass'], [2.18, .10, 'gold']]) S.add(k, torus(r * q, w, 120, 6), T4(0, 0, 0, Math.PI / 2 - .42, .2, 0, 1, 1, .16)); }],
  [90, 846, 2.4, (S, r) => S.add('glass', ball(r * 1.05, 32)).add('steel', ball(r, 40)).add('blued', torus(r * 1.5, .06, 80, 6), T4(0, 0, 0, .3))],
];
/** at: seven bearings (degrees) at t 0 · rate: how fast the first goes, degrees a second (the far ones go slower) */
export function makePlanets(metals, { at, rate = 5 }){
  const G = new THREE.Group(), y0 = WORLDS[9].y, arms = PLANETS.map(([r, h, size, make], i) => { const a = new THREE.Group(), S = new Slots(), p = new Slots(), q = new THREE.Group(); make(p, size); q.add(p.mesh(metals)); q.position.set(0, y0 - size * .2, r); a.add(q);
    const top = y0 - size * 1.2; S.add('brass', cyl(.95, 1.1, 36), T4(0, h, 0)).add('gold', torus(.95, .10, 40, 8), T4(0, h + .5, 0, Math.PI / 2)).add('blued', cyl(.52, 1.3, 24), T4(0, h, -3.4, 0)).add('brass', box(.42, .5, r + 2.6), T4(0, h, r / 2 - 1.8)).add('bronze', box(.16, .9, r - 3), T4(0, h - .5, r / 2)).add('brass', pipe([[0, h, r - .6], [0, h + .3, r], [0, h + 2, r], [0, top, r]], .17 + size * .02, { n: 24, k: 10 })).add('gold', torus(size * .34, .08, 28, 8), T4(0, top + .1, r, Math.PI / 2)); a.add(S.mesh(metals)); G.add(a); return a; });
  const stem = new Slots().add('brass', cyl(.8, 22, 28), T4(0, 850, 0)).add('gold', ball(1.3, 28), T4(0, 838, 0)).add('gold', lathe([[0, -4], [.3, -2.4], [1.1, -1.2], [.5, 0]], 28), T4(0, 838, 0)); G.add(stem.mesh(metals));
  return { group: G, update(t){ arms.forEach((a, i) => { a.rotation.y = (at[i] + rate * Math.pow(27 / PLANETS[i][0], 1.5) * t) * Math.PI / 180; }); } };
}
