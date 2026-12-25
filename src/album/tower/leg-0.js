/* ============================================================
   LEG 0, THE PROLOGUE: THE STAR THAT FALLS. First light, 16 s, D major.
   One star does not fade as the sky pales, because it is the marble, at rest at the top of its arc. It falls 5 s
   (181 u) down the tower's own axis, through the O of ONE, into nine copper rings (an even brake, 1 s), and is set
   down in the gold cup on the very tip at rest. That click lets the great movement go. The cup's gate lifts; the marble
   runs the gutter round the spire past six bells (its tune, whole, for the first time) and in at the clock's jewel.
   ============================================================ */
import * as THREE from 'three';
import { dot, G, RM, BEAT, fall, carried, rail, railFrames, spline, makePath, tune, camera, polar, add, sub, mul, len, norm, into, lerp, clamp, smooth, smoother, facing, round, beside, midiOf } from './path.js';
import { CUP, STAR_Y, BRAKE_H, WORLDS, doorIn } from './plan.js';
import { CLIMATES, mixClimate } from './climates.js';
import { again, Slots, T4, basis, railGeo, bellGeo, arm, torus, lathe, cyl, pipe, ball, box, cut } from './kit.js';
import { letter } from './title.js';

const P = 16, T_CUP = 6, T_GATE = 7.0, T_IN = 14.1, VB = 5 * G;                                     // it meets the rings at 72.5 u/s
const RINGS = Array.from({ length: 9 }, (_, i) => CUP[1] + BRAKE_H - 1.5 - i * 3.9), RING_R = i => lerp(1.55, 4.6, ((8 - i) / 8) ** 1.3);           // a bell mouth of copper, narrowing to the cup
const O_T = 2.5, O_Y = STAR_Y - G * O_T * O_T / 2, CAP = 30;
/** the cup takes the weight: it dips on its spring and is home again before the gate */
const dip = u => u <= 0 ? 0 : -.20 * (1 - Math.cos(15 * u)) * Math.exp(-6.2 * u) * smooth(1, .85, u);
/** the title is whole from 1.6 s; the O bows as the marble goes through (its rim is out of the way at 1.99 and 2.92 s, when the marble passes it) */
const bow = t => (48 * smoother(1.72, 2.24, t) * (1 - smoother(2.76, 3.24, t)) + (t > 3.24 ? 5 * Math.exp(-(t - 3.24) * 2.4) * Math.sin((t - 3.24) * -6) : 0)) * Math.PI / 180;

function solve(){
  const door = { ...doorIn(1), which: 'in' }, top = CUP[1], yT = WORLDS[1].y + WORLDS[1].h / 2;
  const spire = y => { const h = y - yT, T = [[0, 17.8], [1.2, 16.4], [3.8, 13.5], [7, 10.2], [11.5, 7.4], [17, 4.6], [22.5, 2.2], [31, 1.2]]; let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; return lerp(T[i][1], T[i + 1][1], clamp((h - T[i][0]) / (T[i + 1][0] - T[i][0]))); };
  // the gutter: a little over one turn down the spire, opening as it opens, then square into the door
  const wide = y => { let a = 0; for (let k = -4; k <= 4; k++) a += spire(y + k) / 9; return a; };
  const B0 = 15, pts = [CUP, add(CUP, polar(B0, .95, -.28)), add(CUP, polar(B0, 1.9, -1.0))]; for (let i = 5; i <= 20; i += 3){ const u = i / 20 * .97, y = top - 1.9 - 29.6 * Math.pow(u, 1.12); pts.push(polar(B0 + 360 * Math.pow(u, .95), wide(y) + 2.8 + 1.5 * smooth(0, .2, u) + 3.1 * smooth(.62, .97, u), y)); }
  const enter = into(door, T_IN, { side: -5.2, up: 2.0, out: 3.0, T: .44 }); pts.push([11.94, 578.83, 24.73], enter.A);
  const y5 = STAR_Y - 12.5 * G, down = fall(0, [0, STAR_Y, 0], [0, 0, 0], 5), brake = carried(5, T_CUP, t => { const u = t - 5; return [0, y5 - VB * u + VB * u * u / 2, 0]; }, 'brake'), run = rail(T_GATE, spline(pts, { t0: sub(pts[1], pts[0]), t1: enter.v0 }), { v0: 1.2, T: enter.t0 - T_GATE, v1: len(enter.v0), brake: [.10, 1], tail: .16 });
  const path = makePath([down, brake, carried(T_CUP, T_GATE, t => add(CUP, [0, dip(t - T_CUP), 0]), 'hold'), run, enter], P), F = railFrames(run);
  // the glide in: from a mile off, under the title, to the cup, round the spire with it, and in at the door
  const mar = beside(path, [0, 0, 0], .4), C1 = [0, CUP[1] - 4, 0];
  const cam = camera([
    { t: 0, eye: [38, 606, 920], aim: [150, 652, 0], fov: 30, stop: true }, { t: 1.6, eye: [46, 612, 790], aim: [166, 678, 0], fov: 31 }, { t: 3.9, eye: [40, 618, 640], aim: [168, 690, 0], fov: 33, flow: .35 }, { t: 4.6, eye: [26, 614, 220], aim: [58, 654, 0], fov: 40, flow: 1 }, { t: 5.1, eye: [21, 613, 66], aim: [0, 634, 0], fov: 46, flow: 1 }, { t: 6.0, eye: [11, 616.6, 27], aim: [.3, CUP[1] + 3.2, 0], fov: 40 }, { t: 7.2, eye: [6.5, 617.4, 15.0], aim: [0, CUP[1] - .4, 0], fov: 36 },
    { t: 8.9, eye: round(path, { dr: 12, dy: 5.6, ddeg: 22, w: .9 }), aim: beside(path, [0, -.6, 0], .5), fov: 40 }, { t: 10.6, eye: round(path, { dr: 13.5, dy: 5.8, ddeg: 20, w: .9 }), aim: beside(path, [0, -.8, 0], .5), fov: 42 }, { t: 12.4, eye: round(path, { dr: 16, dy: 5.0, ddeg: 14, w: .8 }), aim: beside(path, [0, -.6, 0], .5), fov: 42 },
    { t: 14.0, eye: facing(door, 13, 3.4, 1.5), aim: facing(door, 0, 0, .1), fov: 41 }, { t: 15.2, eye: facing(door, 5.6, .5, .25), aim: facing(door, 0), fov: 40 }, { t: 16, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  const at = t => path.at(t), bells = tune('D4', 8.5).map(({ t, note }, i) => { const p = at(t).p, s = run.s(t), f = F.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a), v = at(t).v, q = norm([v[2], 0, -v[0]]), inn = dot(q, sub(cam(t).eye, p)) < 0 ? q : mul(q, -1);   // (it hangs on the side away from the eye)
    return { t, note, voice: 'handbells', vel: [.72, .8, .74, .7, .82, .66][i], n: mul(inn, -1), inn, p: add(p, mul(inn, RM)), c: p, r: .62 * Math.pow(2, (74 - midiOf(note)) / 24), f }; });
  const passes = RINGS.map((y, i) => ({ t: 5 + (1 - Math.sqrt(1 - 2 * (y5 - y) / VB)), y, i })), GL = ['D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6', 'E6'];
  const strikes = [{ t: O_T, voice: 'bowls', note: 'D3', vel: .9, gain: 2.2, echo: .7, p: [0, O_Y, 0], kind: 'field' }, { t: O_T, voice: 'handbells', note: 'A5', vel: .35, gain: 1.8, echo: .7, p: [0, O_Y, 0], kind: 'field' }, { t: O_T, voice: 'handbells', note: 'D4', vel: .24, gain: 1.8, echo: .7, p: [0, O_Y, 0], kind: 'field' },
    ...passes.map(q => ({ t: q.t, voice: 'handbells', note: GL[q.i], vel: .25 + .034 * q.i, p: [0, q.y, 0], kind: 'field', echo: .7 })),
    { t: T_CUP, voice: 'click', f: 1480, d: .10, hard: .4, vel: .5, p: add(CUP, [0, -RM, 0]), kind: 'rest' }, { t: T_CUP, voice: 'bells8', note: 'D4', vel: .30, p: add(CUP, [0, -RM, 0]), kind: 'rest' }, { t: T_CUP, voice: 'bass', note: 'D2', vel: .5, p: add(CUP, [0, -RM, 0]), kind: 'rest' },
    { t: T_GATE, voice: 'click', f: 2300, d: .04, hard: .5, vel: .22, p: add(CUP, [0, -RM, 0]), kind: 'rest' }, ...bells,
    // under the tune, the great wheels' pins ring the low tubes: I, then vi
    ...[[8.5, 'D3', .30], [8.5, 'A3', .18], [10.5, 'B2', .30], [10.5, 'F#3', .18], [12.5, 'G2', .3], [12.5, 'D3', .2], [13.5, 'A2', .26], [13.5, 'E3', .16]].map(([t, note, vel]) => ({ t, voice: 'bells8', note, vel, kind: 'tower', echo: .6 })),
    ...Array.from({ length: 19 }, (_, i) => ({ t: T_CUP + .5 + i * .5, voice: 'click', f: i % 2 ? 620 : 760, d: .03, hard: .3, vel: .13 * smooth(0, 3, i), kind: 'tower', p: [0, WORLDS[1].y, 0], echo: .5 }))];
  return { P, path, strikes, cam, doorA: null, doorB: door, bells, run, F, passes, spire, bedOpts: { still: () => .16 }, petals: [null, t => smooth(12.9, 14.0, t)],
    climate: [[0, 'firstlight'], [5, mixClimate(CLIMATES.firstlight, CLIMATES.sunrise, .22)], [16, mixClimate(CLIMATES.firstlight, CLIMATES.sunrise, .72)]], beats: t => t < T_CUP ? 0 : (t - T_CUP) / BEAT,
    look: t => ({ trail: .12, glow: lerp(1.5, 1, smooth(3, 6, t)), shadow: lerp(90, 32, smooth(5, 8, t)), shafts: .4, fade: 1 }), heap: .34, wet: .22, sleepers: .035, mar };
}
export default { n: 0, title: 'The star that falls', solve, tower: { from: 440, to: 640, worlds: [1, 2] },
  build({ metals, S, tex }){
    const G0 = new THREE.Group(), st = new Slots(), top = CUP[1];
    // the cup, its spout and gate
    const cup = new Slots().add('gold', lathe([[.0, -.62], [.42, -.56], [.70, -.28], [.78, -.12], [.85, -.12], [.83, -.22], [.74, -.40], [.46, -.70], [.16, -.80], [.10, -1.3], [.36, -1.5]], 48)).mesh(metals); G0.add(cup); st.add('steel', lathe([[.17, -1.75], [.17, -.95], [.13, -.9]], 20), T4(0, top, 0));
    st.merge(railGeo(S.F, { open: true,  from: .012, shod: [.12, .9] }));
    // the rings of the brake, on three thin masts
    // each ring takes its share of the fall as heat: it flashes when the marble goes through, and cools
    const hot = S.passes.map(q => { const r = RING_R(q.i), m = again(metals.copper, { emissive: 0xff5a14, emissiveIntensity: 0 }), g = new THREE.Group(), s = new Slots().add('hot', torus(r, .30, 96, 14), T4(0, q.y, 0, Math.PI / 2)).add('hot', torus(r - .42, .11, 96, 8), T4(0, q.y, 0, Math.PI / 2)).add('gold', torus(r + .30, .07, 96, 8), T4(0, q.y + .2, 0, Math.PI / 2)); g.add(s.mesh({ ...metals, hot: m })); G0.add(g); return t => { const u = t - q.t; m.emissiveIntensity = u < 0 ? .5 * Math.exp(u * 26) : 9 * Math.exp(-u / .16) + .9 * Math.exp(-u / .7); }; });
    for (let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2 + 1.39, at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], leg = [...S.passes.map(q => at(RING_R(q.i) + .42, q.y)).reverse()]; leg.push(at(RING_R(0) + .62, RINGS[0] + 2.4)); st.add('bronze', pipe([at(.7, top - 7), at(1.5, top - 4.5), at(1.9, top - 1), ...leg], .13, { n: 60, k: 9 })).add('gold', ball(.26, 14), T4(...leg[leg.length - 1])); for (const q of S.passes) st.add('gold', ball(.19, 12), T4(...at(RING_R(q.i) + .42, q.y))); }
    // the gutter's stays
    for (let i = 6; i < S.F.length - 26; i += 22){ const f = S.F[i], p = add(f.p, mul(f.U, -.85)), r = Math.hypot(p[0], p[2]), q = S.spire(p[1] - 1.6) - .1; if (r > q + .8) arm(st, p, [p[0] * q / r, p[1] - 1.6, p[2] * q / r], .09, 'bronze'); }
    G0.add(st.mesh(metals));
    // six bells, each hung so that its lip is where the marble is on its beat
    const swings = S.bells.map(b => { const g = new THREE.Group(), y = 1.66 * b.r, hub = add(b.p, add(mul(b.inn, b.r), [0, y + .48 * b.r, 0])), q = bellGeo(b.r).mesh(metals); q.position.y = -.48 * b.r; g.add(q); g.position.set(...hub); G0.add(g); const s = new Slots(), r = Math.hypot(hub[0], hub[2]); const over = Math.hypot(hub[0] + b.inn[0], hub[2] + b.inn[2]) > r; s.add('iron', pipe(over ? [hub, add(hub, [0, .5, 0]), add(add(hub, mul(b.inn, -.9)), [0, 1.15, 0]), add(add(hub, mul(b.inn, -2.6)), [0, .7, 0]), add(add(hub, mul(b.inn, -3.6)), [0, -1.2, 0])] : [hub, add(hub, [0, .35, 0]), add(add(hub, mul(b.inn, .9)), [0, .5, 0]), add(add(hub, mul(b.inn, Math.min(2.4, r - .5))), [0, -.4, 0])], .065, { n: 18, k: 7 })); G0.add(s.mesh(metals)); const ax = new THREE.Vector3(b.inn[2], 0, -b.inn[0]).normalize(); return t => { const u = t - b.t; g.quaternion.setFromAxisAngle(ax, u > 0 ? -.34 * Math.exp(-u * 1.15) * Math.sin(u * 7.2) : 0); }; });
    // ONE MARBLE: the O is a hoop on two pins; it lies down for the marble and swings shut behind it
    const type = { transparent: true, emissive: 0xffb060 };
    const words = new THREE.Group(), L = []; let x = 0; for (const [i, ch] of [...'ONE MARBLE'].entries()){ if (ch === ' '){ x += CAP * .95; continue; } const g = letter(ch, CAP), m = new THREE.Mesh(g.geo, again(metals.gold, type)); if (ch === 'O'){ m.position.set(0, O_Y, 0); x = CAP * .5; } else m.position.set(x, O_Y - CAP / 2, 0); m.userData.matte = 'hide'; m.userData.i = i; x += (ch === 'O' ? 0 : g.w) + CAP * .60; L.push(m); words.add(m); } { const c = S.cam(2.8), e = new THREE.Vector3(...c.eye), w = new THREE.Matrix4().lookAt(e, new THREE.Vector3(...c.aim), new THREE.Vector3(0, 1, 0)); words.quaternion.setFromRotationMatrix(w); words.position.set(0, O_Y, 0); for (const m of L) m.position.y -= O_Y; } G0.add(words);   // (it stands square to the eye: a level line)
    return { group: G0, cup, update(t){ swings.forEach(f => f(t)); hot.forEach(f => f(t)); cup.position.y = top + dip(t - T_CUP); L[0].rotation.x = bow(t);
      const out = smooth(3.9, 4.28, t); words.visible = t < 4.45; for (const m of L){ const i = m.userData.i, inn = smooth(.30 + i * .055, 1.10 + i * .055, t), hit = Math.max(0, t - O_T - i * .055), fl = t > O_T + i * .055 ? Math.exp(-hit * 1.7) : 0; m.material.opacity = inn * (1 - out); m.material.emissiveIntensity = .34 + 1.5 * fl; } } };
  } };
