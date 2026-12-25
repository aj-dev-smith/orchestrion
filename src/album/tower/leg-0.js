/* ============================================================
   LEG 0, THE PROLOGUE: THE STAR THAT FALLS. First light, 16 s, D major.
   One star does not fade as the sky pales, because it is the marble, at rest at the top of its arc. It falls 5 s
   (181 u) down the tower's own axis, through the O of ONE, into nine copper rings (an even brake, 1 s), and is set
   down in the gold cup on the very tip at rest. That click lets the great movement go. The cup's gate lifts; the marble
   runs the gutter round the spire past six bells (its tune, whole, for the first time) and in at the clock's jewel.
   ============================================================ */
import * as THREE from 'three';
import { dot, G, RM, BEAT, fall, carried, hold, rail, railFrames, through, makePath, tune, camera, polar, add, sub, mul, len, norm, into, lerp, clamp, smooth, smoother, facing, round, beside, midiOf } from './path.js';
import { CUP, STAR_Y, BRAKE_H, WORLDS, doorIn } from './plan.js';
import { CLIMATES, mixClimate } from './climates.js';
import { again, Slots, T4, basis, railGeo, bellGeo, arm, torus, lathe, cyl, pipe, ball, box, cut } from './kit.js';
import { letter } from './title.js';

const P = 16, T_CUP = 6, T_GATE = 7.0, T_IN = 14.1, VB = 5 * G;                                     // it meets the rings at 72.5 u/s
const RINGS = Array.from({ length: 9 }, (_, i) => CUP[1] + BRAKE_H - 1.5 - i * 3.9);
const O_T = 2.5, O_Y = STAR_Y - G * O_T * O_T / 2, CAP = 33;

function solve(){
  const door = { ...doorIn(1), which: 'in' }, top = CUP[1], yT = WORLDS[1].y + WORLDS[1].h / 2;
  const spire = y => { const h = y - yT, T = [[0, 17.8], [1.2, 16.4], [3.8, 13.5], [7, 10.2], [11.5, 7.4], [17, 4.6], [22.5, 2.2], [31, 1.2]]; let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; return lerp(T[i][1], T[i + 1][1], clamp((h - T[i][0]) / (T[i + 1][0] - T[i][0]))); };
  // the gutter: a little over one turn down the spire, opening as it opens, then square into the door
  const B0 = -20, pts = [CUP, add(CUP, polar(B0, .95, -.28)), add(CUP, polar(B0, 1.9, -1.0))], N = 20; for (let i = 1; i <= N; i++){ const u = i / N * .97, y = top - 1.9 - 29.6 * Math.pow(u, 1.12); pts.push(polar(B0 + 400 * Math.pow(u, .84), spire(y) + 2.8 + 4.6 * smooth(.62, .97, u), y)); }
  const enter = into(door, T_IN, { side: -4.4, up: 1.9, out: 2.9, T: .44 }); pts.push(add(enter.A, mul(enter.v0, -.16)), enter.A);
  const y5 = STAR_Y - 12.5 * G, down = fall(0, [0, STAR_Y, 0], [0, 0, 0], 5), brake = carried(5, T_CUP, t => { const u = t - 5; return [0, y5 - VB * u + VB * u * u / 2, 0]; }, 'brake'), run = rail(T_GATE, through(pts, { t1: enter.v0 }), { v0: 1.2, T: enter.t0 - T_GATE, v1: len(enter.v0), brake: [.10, 1], tail: .16 });
  const path = makePath([down, brake, hold(T_CUP, T_GATE, CUP), run, enter], P), F = railFrames(run);
  // the glide in: from a mile off, under the title, to the cup, round the spire with it, and in at the door
  const mar = beside(path, [0, 0, 0], .4), C1 = [0, CUP[1] - 4, 0];
  const cam = camera([
    { t: 0, eye: [38, 606, 920], aim: [150, 652, 0], fov: 30, stop: true }, { t: 2.3, eye: [36, 608, 842], aim: [142, 656, 0], fov: 30 }, { t: 3.9, eye: [30, 616, 560], aim: [74, 662, 0], fov: 31 }, { t: 5.15, eye: [24, 620, 210], aim: [10, 634, 0], fov: 34 }, { t: 6.15, eye: [15, 616.5, 47], aim: [.5, CUP[1] + 1.2, 0], fov: 36 }, { t: 7.2, eye: [5.5, 617.6, 15.5], aim: [0, CUP[1] - .4, 0], fov: 36 },
    { t: 8.9, eye: round(path, { dr: 12, dy: 5.6, ddeg: 22, w: .9 }), aim: beside(path, [0, -.6, 0], .5), fov: 40 }, { t: 10.6, eye: round(path, { dr: 13.5, dy: 5.8, ddeg: 20, w: .9 }), aim: beside(path, [0, -.8, 0], .5), fov: 42 }, { t: 12.4, eye: round(path, { dr: 16, dy: 5.0, ddeg: 14, w: .8 }), aim: beside(path, [0, -.6, 0], .5), fov: 42 },
    { t: 14.0, eye: facing(door, 13, 3.4, 1.5), aim: facing(door, 0, 0, .1), fov: 41 }, { t: 15.2, eye: facing(door, 5.6, .5, .25), aim: facing(door, 0), fov: 40 }, { t: 16, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  const at = t => path.at(t), bells = tune('D4', 8.5).map(({ t, note }, i) => { const p = at(t).p, s = run.s(t), f = F.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a), v = at(t).v, q = norm([v[2], 0, -v[0]]), inn = dot(q, sub(cam(t).eye, p)) < 0 ? q : mul(q, -1);   // (it hangs on the side away from the eye)
    return { t, note, voice: 'handbells', vel: [.72, .8, .74, .7, .82, .66][i], n: mul(inn, -1), inn, p: add(p, mul(inn, RM)), c: p, r: .62 * Math.pow(2, (74 - midiOf(note)) / 24), f }; });
  const passes = RINGS.map((y, i) => ({ t: 5 + (1 - Math.sqrt(1 - 2 * (y5 - y) / VB)), y, i })), GL = ['D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6', 'E6'];
  const strikes = [{ t: O_T, voice: 'bowls', note: 'D3', vel: .5, p: [0, O_Y, 0], kind: 'field' }, { t: O_T, voice: 'handbells', note: 'A5', vel: .16, p: [0, O_Y, 0], kind: 'field' },
    ...passes.map(q => ({ t: q.t, voice: 'handbells', note: GL[q.i], vel: .10 + .02 * q.i, p: [0, q.y, 0], kind: 'field', echo: .7 })),
    { t: T_CUP, voice: 'click', f: 1480, d: .10, hard: .4, vel: .5, p: add(CUP, [0, -RM, 0]), kind: 'rest' }, { t: T_CUP, voice: 'bells', note: 'D4', vel: .30, p: add(CUP, [0, -RM, 0]), kind: 'rest' }, { t: T_CUP, voice: 'bass', note: 'D2', vel: .5, p: add(CUP, [0, -RM, 0]), kind: 'rest' },
    { t: T_GATE, voice: 'click', f: 2300, d: .04, hard: .5, vel: .22, p: add(CUP, [0, -RM, 0]), kind: 'rest' }, ...bells,
    // under the tune, the great wheels' pins ring the low tubes: I, then vi
    ...[[8.5, 'D3', .30], [8.5, 'A3', .18], [10.5, 'B2', .30], [10.5, 'F#3', .18], [12.5, 'G2', .3], [12.5, 'D3', .2], [13.5, 'A2', .26], [13.5, 'E3', .16]].map(([t, note, vel]) => ({ t, voice: 'bells', note, vel, kind: 'tower', echo: .6 })),
    ...Array.from({ length: 19 }, (_, i) => ({ t: T_CUP + .5 + i * .5, voice: 'click', f: i % 2 ? 620 : 760, d: .03, hard: .3, vel: .13 * smooth(0, 3, i), kind: 'tower', p: [0, WORLDS[1].y, 0], echo: .5 }))];
  return { P, path, strikes, cam, doorA: null, doorB: door, bells, run, F, passes, petals: [null, t => smooth(12.9, 14.0, t)],
    climate: [[0, 'firstlight'], [5, mixClimate(CLIMATES.firstlight, CLIMATES.sunrise, .22)], [16, mixClimate(CLIMATES.firstlight, CLIMATES.sunrise, .72)]], beats: t => t < T_CUP ? 0 : (t - T_CUP) / BEAT,
    look: t => ({ trail: .12, glow: lerp(1.5, 1, smooth(3, 6, t)), shadow: lerp(90, 32, smooth(5, 8, t)), shafts: .4, fade: 1 }), heap: .34, wet: .22, sleepers: .035, mar };
}
export default { n: 0, title: 'The star that falls', solve, tower: { from: 440, to: 640, worlds: [1, 2] },
  build({ metals, S, tex }){
    const G0 = new THREE.Group(), st = new Slots(), top = CUP[1];
    // the cup, its spout and gate
    st.add('gold', lathe([[.0, -.62], [.42, -.56], [.70, -.28], [.78, -.12], [.85, -.12], [.83, -.22], [.74, -.40], [.46, -.70], [.16, -.80], [.10, -1.3], [.36, -1.5]], 48), T4(0, top, 0));
    st.merge(railGeo(S.F, { open: true,  from: .012, shod: [.12, .9] }));
    // the rings of the brake, on three thin masts
    for (const y of RINGS) st.add('copper', torus(2.15, .17, 72, 12), T4(0, y, 0, Math.PI / 2)).add('copper', torus(1.75, .08, 72, 8), T4(0, y, 0, Math.PI / 2)); for (let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2 + 1.39, x = Math.sin(a) * 2.35, z = Math.cos(a) * 2.35; st.add('bronze', cyl(.07, BRAKE_H + 6, 8), T4(x, top + BRAKE_H / 2 - 1.5, z)).add('gold', ball(.17, 14), T4(x, top + BRAKE_H + 1.6, z)).add('bronze', pipe([[x, top - 4.4, z], [x * .9, top - 5.5, z * .9], [x * .4, top - 7, z * .4]], .07, { n: 10, k: 7 })); for (const y of RINGS) st.add('bronze', box(.05, .05, .3), T4(x * .96, y, z * .96, 0, a, 0)); }
    // the gutter's stays
    for (let i = 6; i < S.F.length - 26; i += 22){ const f = S.F[i], p = add(f.p, mul(f.U, -.85)), r = Math.hypot(p[0], p[2]); if (r > 2.4) arm(st, p, [p[0] * (r - 2.6) / r, p[1] - 1.6, p[2] * (r - 2.6) / r], .09, 'bronze'); }
    G0.add(st.mesh(metals));
    // six bells, each hung so that its lip is where the marble is on its beat
    const swings = S.bells.map(b => { const g = new THREE.Group(), y = 1.66 * b.r, hub = add(b.p, add(mul(b.inn, b.r), [0, y + .48 * b.r, 0])), q = bellGeo(b.r).mesh(metals); q.position.y = -.48 * b.r; g.add(q); g.position.set(...hub); G0.add(g); const s = new Slots(), r = Math.hypot(hub[0], hub[2]); const over = Math.hypot(hub[0] + b.inn[0], hub[2] + b.inn[2]) > r; s.add('iron', pipe(over ? [hub, add(hub, [0, .5, 0]), add(add(hub, mul(b.inn, -.9)), [0, 1.15, 0]), add(add(hub, mul(b.inn, -2.6)), [0, .7, 0]), add(add(hub, mul(b.inn, -3.6)), [0, -1.2, 0])] : [hub, add(hub, [0, .35, 0]), add(add(hub, mul(b.inn, .9)), [0, .5, 0]), add(add(hub, mul(b.inn, Math.min(2.4, r - .5))), [0, -.4, 0])], .065, { n: 18, k: 7 })); G0.add(s.mesh(metals)); const ax = new THREE.Vector3(b.inn[2], 0, -b.inn[0]).normalize(); return t => { const u = t - b.t; g.quaternion.setFromAxisAngle(ax, u > 0 ? -.34 * Math.exp(-u * 1.15) * Math.sin(u * 7.2) : 0); }; });
    // ONE MARBLE: the O is a hoop on two pins; it lies down for the marble and swings shut behind it
    const type = { transparent: true, emissive: 0xffb060 };
    const words = new THREE.Group(), L = []; let x = 0; for (const [i, ch] of [...'ONE MARBLE'].entries()){ if (ch === ' '){ x += CAP * .95; continue; } const g = letter(ch, CAP), m = new THREE.Mesh(g.geo, again(metals.gold, type)); if (ch === 'O'){ m.position.set(0, O_Y, 0); x = CAP * .5; } else m.position.set(x, O_Y - CAP / 2, 0); m.userData.matte = 'hide'; m.userData.i = i; x += (ch === 'O' ? 0 : g.w) + CAP * .60; L.push(m); words.add(m); } G0.add(words);
    return { group: G0, update(t){ swings.forEach(f => f(t));
      const u = t - O_T, lie = smoother(O_T - 1.05, O_T - .16, t), a = u < .10 ? lie * Math.PI / 2 : Math.PI / 2 * Math.exp(-(u - .10) * 1.5) * Math.cos((u - .10) * 4.2); L[0].rotation.x = a;
      const out = smooth(5.0, 6.1, t); words.visible = t < 6.2; for (const m of L){ const i = m.userData.i, inn = smooth(.55 + i * .10, 1.75 + i * .10, t), hit = Math.max(0, t - O_T - i * .055), fl = t > O_T + i * .055 ? Math.exp(-hit * 1.7) : 0; m.material.opacity = inn * (1 - out); m.material.emissiveIntensity = .34 + 1.5 * fl; } } };
  } };
