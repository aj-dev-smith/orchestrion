/* ============================================================
   LEG 4, LOOM → NIGHT STREET: THE LAMPLIGHTER. Dusk to a wet midnight, 15.9 s, g minor → A flat.
   An iron fire escape goes down through the low cloud. Its flights are as long as the notes are, so the tune can be read off
   the stairs; at every landing the marble runs into a sounding post and is thrown back the other way, and every post it
   strikes lights a lamp. Six gas lanterns, one after another, inside the cloud, in g minor. Then a long sweep out
   through the floor of the cloud into the rain, and the same tune again half a tone up, in neon.
   (The g minor tune's fifth note, E flat, is the first note of the A flat one.)
   ============================================================ */
import * as THREE from 'three';
import { RM, arc, rail, railFrames, through, spline, makePath, tune, camera, add, sub, mul, len, norm, lerp, smooth, clamp, facing, beside, into, outOfDoor, rim, stroke, dot, midiOf } from './path.js';
import { doorIn, doorOut } from './plan.js';
import { bedState } from './sound.js';
import { CLIMATES } from './climates.js';
import { Slots, T4, railGeo, struckBar, barLen, truss, cock, torus, lathe, cyl, ball, rod, pipe, box, glowMat, halo } from './kit.js';

const P = 15.9, T_IN = 13.5, Z = 30, SEA_ = [251, 281, .74, .022];
const GAS = 0xffa640, PINK = 0xff2f86, CYAN = 0x22d2ff, AMBER = 0xffae2a, VIOLET = 0x9b5cff, GREEN = 0x3dffa0;
const NIGHT = { ...CLIMATES.midnight, rain: .62 };
function solve(){
  const out = { ...doorOut(4), which: 'out' }, door = { ...doorIn(5), which: 'in' }, A = tune('G3', 2.0, { minor: true }), B = tune('G#3', 8.5);
  const zig = (x, y) => [[0, 0], [6.4, 3.6], [4.2, 4.9], [8.4, 7.4], [4.2, 9.9], [16.4, 16.1]].map(([a, b]) => [x + a, y - b, Z]);
  const PA = zig(-19.6, 280.6), PB = zig(2.0, 250.2); PB[5] = [18.6, 234.2, 27.6];
  const leave = outOfDoor(rim(out, 0, -.55), .55, [6.0, -.6, 1.6], .4), a = leave.at(.95), cut = [], pieces = [leave];
  const first = rail(.95, through([a.p, [-18.3, 282.2, 29.4], PA[0]], { t0: a.v }), { v0: len(a.v), T: A[0].t - .95 }); pieces.push(first);
  const flight = (p, q, t0, T) => { if (T < .3) return arc(t0, p, q, T); const m = mul(add(p, q), .5), L = len(sub(q, p)); return rail(t0, through([p, add(m, [0, -.10 * T, 0]), q]), { v0: L / T * .95, T }); };
  for (let i = 0; i < 5; i++) pieces.push(flight(PA[i], PA[i + 1], A[i].t, A[i + 1].t - A[i].t));
  // the sweep: back along the wall, out over the drop, round, and in under itself
  const [x5, y5] = PA[5], dive = rail(A[5].t, spline([PA[5], [x5 - 5.01, y5 - 4.27, Z + 3.21], [x5 - 2.63, y5 - 7.09, Z + 9.06], [x5 + 10.05, y5 - 11.12, Z + 7.08], [x5 + 9.17, y5 - 13.41, Z + 1.77], PB[0]], { t0: [-1, -.3, 0], t1: [-1, -.10, 0] }), { v0: 8.6, T: B[0].t - A[5].t, v1: 11, tail: .2 }); pieces.push(dive);
  for (let i = 0; i < 5; i++) pieces.push(flight(PB[i], PB[i + 1], B[i].t, B[i + 1].t - B[i].t));
  const enter = into(door, T_IN, { side: 1.91, up: 1.87, out: 3.16, T: .46 }), T2 = enter.t0 - B[5].t; pieces.push(rail(B[5].t, spline([PB[5], [18.59, 232.42, 25.62], [17.52, 230.91, 23.83], enter.A], { t0: [.29, -.94, -1], t1: enter.v0 }), { v0: 8.2, T: T2, v1: len(enter.v0), brake: [0, 1], tail: .35 }), enter);
  const path = makePath(pieces, P), V = [.76, .82, .72, .72, .84, .76];
  const posts = [...A, ...B].map((q, i) => { const p = path.at(q.t).p, k = pieces.findIndex(z => Math.abs(z.t0 - q.t) < 1e-6), n = norm(sub(pieces[k].at(q.t).v, pieces[k - 1].at(q.t).v)); return { ...q, ...stroke(-dot(pieces[k - 1].at(q.t).v, n), dot(pieces[k].at(q.t).v, n)), i, n, c: sub(p, mul(n, RM)), p: sub(p, mul(n, RM)), m: p, vel: V[i % 6], neon: i > 5 }; });
  const strikes = [...posts.map(q => ({ ...q, voice: q.neon ? 'grand' : 'marimba', vel: q.vel * (q.neon ? .95 : .9) })), ...posts.map(q => ({ ...q, voice: 'vibes', vel: q.vel * (q.neon ? .55 : .62) })),
    ...posts.map(q => ({ t: q.t + .03, voice: 'click', f: q.neon ? 5200 : 900, d: q.neon ? .02 : .05, hard: q.neon ? .9 : .25, vel: q.neon ? .10 : .12, p: q.m, kind: 'ice', echo: .5 })),
    ...[[2, 'G2', .34], [2, 'D3', .18], [4, 'D#2', .34], [4, 'A#2', .18], [5.5, 'G2', .22], [6.5, 'C3', .26], [7.5, 'D#2', .30], [8.5, 'G#2', .36], [8.5, 'D#3', .18], [9.5, 'D#3', .18], [10.5, 'F2', .34], [10.5, 'C3', .18], [12, 'D#2', .26], [12, 'A#2', .18], [T_IN, 'G#2', .3], [T_IN, 'D#3', .18]].map(([t, note, vel]) => ({ t, voice: 'bass', note, vel, kind: 'tower', echo: .45 }))];
  const near = beside(path, [0, 0, 0], .5), slow = beside(path, [0, 0, 0], 1.1);
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.05, eye: facing(out, 11.5, 5.0, 3.4), aim: facing(out, 0, .2, -.8), fov: 42, roll: -.20 }, { t: 2.5, eye: t => add(slow(t), [3.6, 4.2, 14]), aim: beside(path, [1.2, -1.2, 0], .9), fov: 43 }, { t: 4.2, eye: t => add(slow(t), [4.6, 2.4, 13.5]), aim: beside(path, [1.0, -.5, 0], .9), fov: 44 },
    { t: 5.6, eye: t => add(slow(t), [5.0, 4.6, 13]), aim: beside(path, [-.4, -.7, 0], .6), fov: 46 }, { t: 7.0, eye: t => add(slow(t), [5.5, 5.4, 14.5]), aim: beside(path, [.4, -.6, 0], .5), fov: 47 }, { t: 8.4, eye: t => add(slow(t), [6.5, 2.4, 15]), aim: beside(path, [.6, -.6, 0], .7), fov: 46 }, { t: 10.2, eye: t => add(slow(t), [3.0, -.2, 15.5]), aim: beside(path, [1.2, -.3, 0], 1.0), fov: 45 }, { t: 11.7, eye: t => add(slow(t), [-3.5, 1.4, 17]), aim: beside(path, [-.7, -.9, 0], .8), fov: 44 },
    { t: 13.2, eye: facing(door, 12.0, 5.0, 2.6), aim: facing(door, 0, .5, .1), fov: 42, roll: -.16 }, { t: 14.4, eye: facing(door, 6.4, 1.0, .7), aim: facing(door, 0), fov: 40, roll: -.40 }, { t: P, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  const wet = t => smooth(6.2, 8, t);
  return { P, path, strikes, cam, doorA: out, doorB: door, posts, rails: pieces.filter(q => q.kind === 'rail'), PA, PB, deck: [430, 548], lowSea: SEA_, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(T_IN - 1.1, T_IN - .15, t)], climate: [[0, 'dusk'], [1.4, 'dusk'], [6.4, NIGHT], [P, NIGHT]],
    look: t => ({ trail: .12, heat: .12 * smooth(3.5, 5.5, t) * (1 - smooth(9, 11, t)), shadow: 34, focus: add(near(t), [0, -1, -3]), glow: 1 + .8 * smooth(2.5, 4, t) * (1 - smooth(6.5, 8, t)), light: 1.4 + 1.4 * smooth(4, 6, t) * (1 - smooth(8.6, 9.6, t)), bloom: .06 + .05 * smooth(3, 7, t) }), bed: bedState(path, { extra: t => ({ rain: .9 * wet(t) }) }), wet: .24, sleepers: .04 };
}

/* six signs, bent from glass tube: points in the sign's own plane, about 3 u across */
const ringPts = (r, n = 40, a0 = 0, a1 = 6.2832, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const star = (R, r) => Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
const SIGNS = [
  [[PINK, [[-1.5, .75], [.35, .75], [.35, 1.35], [1.7, 0], [.35, -1.35], [.35, -.75], [-1.5, -.75], [-1.5, .75]], 1], [AMBER, [[-1.0, 0], [.95, 0]], 1]],
  [[CYAN, star(1.65, .72), 1], [PINK, star(1.0, .44), 1]],
  [[PINK, [[-1.7, 0], ...ringPts(1.7, 24, Math.PI, 0).slice(1), [1.7, 0], [1.13, .28], [.57, 0], [0, .28], [-.57, 0], [-1.13, .28], [-1.7, 0]]], [CYAN, [[0, 1.75], [0, -1.3], [-.12, -1.62], [-.45, -1.7], [-.72, -1.45]]]],
  [[AMBER, ringPts(.52, 24, 0, 6.2832, -.75, -1.15)], [AMBER, [[-.25, -1.1], [-.25, 1.5], [1.35, 1.05], [1.35, -.75]], 1], [AMBER, ringPts(.52, 24, 0, 6.2832, .85, -.8)], [PINK, [[-.25, .95], [1.35, .5]], 1]],
  [[VIOLET, [...ringPts(1.6, 30, .75, 5.53), ...ringPts(1.24, 24, 4.95, 1.33, .82, 0)]], [CYAN, star(.42, .17).map(p => [p[0] + 1.1, p[1] + .1]), 1]],
  [[AMBER, ringPts(1.35, 48)], [PINK, ringPts(1.75, 48)], [CYAN, [[-.55, .25], [0, -.55], [.55, .25]], 1], [CYAN, [[0, .8], [0, -.5]], 1]],
];
export default { n: 4, title: 'The lamplighter', solve, tower: { from: 190, to: 330, worlds: [4, 5] },
  build({ metals, S, tex, AIR }){
    const G0 = new THREE.Group(), st = new Slots(), ups = [], M = metals, lit = q => t => { const u = t - q.t; if (u < 0) return 0; if (q.neon) return u < .07 ? 1 : u < .13 ? .15 : u < .21 ? .9 : u < .25 ? .3 : 1 + .5 * Math.exp(-(u - .25) * 5); return (1 - Math.exp(-u * 26)) * (1 + 1.6 * Math.exp(-u * 5)) * (1 + .05 * Math.sin(t * 21 + q.i * 2) * Math.sin(t * 13.1 + q.i)); };
    S.rails.forEach(R => st.merge(railGeo(railFrames(R), { slot: 'steel', tie: 'iron', pitch: .8, open: R.L > 30 })));
    // the flights: a stringer behind each, with its balusters and a hand-rail
    const stairs = (Q, z) => { for (let i = 0; i < 5; i++){ const a = Q[i], b = Q[i + 1], L = len(sub(b, a)), T = norm(sub(b, a)), n = Math.max(2, Math.round(L / 1.15)), lo = p => [p[0], p[1] - .95, z(p)], hi = p => [p[0], p[1] + 1.55, z(p)];
      const s = Math.min(.8, L * .15), a1 = add(a, mul(T, s)), b1 = add(b, mul(T, -s)); st.add('iron', rod(lo(a1), lo(b1), .13)).add('iron', rod(hi(a1), hi(b1), .075)); for (let k = 0; k <= n; k++){ const p = add(a1, mul(sub(b1, a1), k / n)); st.add('iron', rod(lo(p), hi(p), k % n ? .035 : .07)); }
      for (let k = 0; k < L / .55; k++){ const p = add(a, mul(T, .3 + k * .55)); st.add('iron', box(.34, .05, .75), T4(p[0], p[1] - .80, p[2] - .55)); } } };
    stairs(S.PA, () => Z - .95); stairs(S.PB, p => p[2] - .95);
    // the landings, the posts, the lamps
    const lamps = S.posts.map(q => { const s = Math.sign(-q.n[0]) || 1, on = lit(q), b = struckBar(M, q, { L: barLen(midiOf(q.note), q.neon ? 3.2 : 3.4), w: .8, d: .24, along: [0, 1, 0], slot: q.neon ? 'steel' : 'brass', trim: 'blued', amp: q.amp }); G0.add(b.group); ups.push(b.update);
      const f = b.foot, y = q.m[1]; st.add('iron', cyl(.13, 6.4, 12), T4(f[0], y + 1.0, f[2])).add('iron', rod([f[0], y - .9, f[2]], [f[0], y - .9, q.m[2]], .06)).add('brass', torus(.17, .05, 20, 7), T4(f[0], y + 3.4, f[2], Math.PI / 2)).add('brass', torus(.17, .05, 20, 7), T4(f[0], y - 1.6, f[2], Math.PI / 2)); for (let k = -2; k <= 2; k++) st.add('iron', box(1.5, .05, .10), T4(f[0] - s * .75, y - 1.05, f[2] + k * .3 - .3)); st.add('iron', box(.08, .10, 1.5), T4(f[0], y - 1.1, f[2] - .3)).add('iron', box(.08, .10, 1.5), T4(f[0] - s * 1.5, y - 1.1, f[2] - .3));
      if (!q.neon){ const c = [f[0] + s * .0, y + 4.9, f[2]], m = glowMat(GAS, 1), h = halo(tex, GAS, 1, 7), h2 = halo(tex, GAS, .3, 22); const g = new THREE.Mesh(lathe([[.0, -.42], [.26, -.40], [.42, .40], [.0, .42]], 6), m); g.position.set(...c); h.position.set(...c); h2.position.set(...c); G0.add(g, h, h2); st.add('iron', lathe([[.0, 1.15], [.07, 1.0], [.10, .85], [.56, .56], [.58, .48], [.0, .48]], 6), T4(...c)).add('iron', lathe([[.13, -.95], [.13, -.62], [.34, -.50], [.34, -.42], [0, -.42]], 6), T4(...c)); for (let k = 0; k < 6; k++){ const an = k / 6 * Math.PI * 2; st.add('iron', rod([c[0] + Math.sin(an) * .31, c[1] - .44, c[2] + Math.cos(an) * .31], [c[0] + Math.sin(an) * .50, c[1] + .5, c[2] + Math.cos(an) * .50], .025, 5)); }
        return { q, c, col: [1, .52, .16], k: 1, update(t){ const v = on(t); m.color.set(GAS).multiplyScalar(.10 + 9 * v); h.material.color.set(GAS).multiplyScalar(1.1 * v); h2.material.color.set(GAS).multiplyScalar(.20 * v); return v; } }; }
      const k = q.i - 6, c = [f[0] + s * (k === 5 ? .4 : 1.5), y + (k === 5 ? 5.2 : 4.4), f[2] + .1], tubes = SIGNS[k].map(([col, pts, sharp]) => { const m = glowMat(col, 1), P3 = pts.map(p => [p[0], p[1], 0]); const g = new Slots(); if (sharp) for (let i = 0; i + 1 < P3.length; i++) g.add('m', rod(P3[i], P3[i + 1], .075, 8)).add('m', ball(.075, 8), T4(...P3[i + 1])); else g.add('m', pipe(P3, .075, { n: P3.length * 3, k: 8 })); const h = new THREE.Group(); const w = g.mesh({ m }, { cast: false, recv: false }); h.add(w); h.position.set(...c); G0.add(h); return [m, new THREE.Color(col)]; });
      const h = halo(tex, SIGNS[k][0][0], 1, 10); h.position.set(c[0], c[1], c[2] - .3); G0.add(h); st.add('iron', torus(2.05, .06, 48, 6), T4(c[0], c[1], c[2] - .32)).add('iron', rod([f[0], c[1] - 1.2, f[2]], [c[0], c[1] - 1.2, c[2] - .32], .06)).add('iron', rod([f[0], c[1] + .9, f[2]], [c[0], c[1] + .9, c[2] - .32], .06)).add('iron', rod([f[0], y + 4, f[2]], [f[0], c[1] + 1.2, f[2]], .09)).add('iron', rod([c[0] - 2, c[1], c[2] - .32], [c[0] + 2, c[1], c[2] - .32], .04));
      const cc = new THREE.Color(SIGNS[k][0][0]); return { q, c, col: [cc.r, cc.g, cc.b], k: .8, update(t){ const v = on(t); for (const [m, col] of tubes) m.color.copy(col).multiplyScalar(.035 + 7 * v); h.material.color.copy(cc).multiplyScalar(.55 * v); return v; } }; });
    // the masts that carry it all, stayed to the cage
    const mast = (x, y0, y1, z) => { for (const d of [-.6, .6]) st.add('iron', rod([x + d, y0, z], [x + d, y1, z], .12)); for (let y = y0, k = 0; y + 1.2 < y1; y += 1.2, k++) st.add('iron', rod([x + (k % 2 ? -.6 : .6), y, z], [x + (k % 2 ? .6 : -.6), y + 1.2, z], .05)); };
    mast(-13.2, 262, 282, Z - 1.7); mast(-6.4, 260, 271, Z - 1.7); mast(7.9, 230.5, 254, Z - 1.7); mast(14, 231, 240, Z - 2.0);
    const hang = (b, r = 11.6, d = 3) => { const L = Math.hypot(b[0], b[2]); cock(st, [b[0] * r / L, b[1] - d, b[2] * r / L], b, { deep: 6, slot: 'bronze' }); }; hang([-13.2, 266.5, Z - 1.7]); hang([-6.4, 263, Z - 1.7]); hang([7.9, 246.5, Z - 1.7]); hang([14, 238.6, Z - 2], 13, -1);
    { const F = railFrames(S.rails.find(R => Math.abs(R.t0 - S.posts[5].t) < 1e-6)); for (const u of [.36, .62]){ const f = F[Math.round(u * (F.length - 1))], p = add(f.p, mul(f.U, -.9)); hang(p, 11.6, 4); } }
    G0.add(st.mesh(M));
    const lights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 34, 2); G0.add(l); return l; });
    return { group: G0, update(t){ ups.forEach(f => f(t)); const v = lamps.map(l => l.update(t)); lights.forEach((l, j) => { let i = -1; for (let k = j; k < 12; k += 4) if (t >= lamps[k].q.t) i = k; if (i < 0){ l.intensity = 0; return; } const L = lamps[i], nx = lamps[i + 4]; l.position.set(L.c[0], L.c[1] - .4, L.c[2] + 1.2); l.color.setRGB(...L.col); l.intensity = 190 * v[i] * L.k * (nx ? 1 - smooth(nx.q.t - .5, nx.q.t - .02, t) : 1); });
      lamps.forEach((l, i) => { if (i > 6 && t < l.q.t - 1) return; AIR.uLamp.value[i % 7].set(...l.c, 1.5 * v[i]); AIR.uLampCol.value[i % 7].setRGB(...l.col); }); AIR.uLamp.value[7].set(...S.path.at(t).p, 1.0 + .7 * smooth(3.5, 5.5, t) * (1 - smooth(8.4, 9.4, t))); AIR.uLampCol.value[7].setRGB(1, .55, .16); AIR.uLampN.value = 8; } };
  } };
