/* ============================================================
   LEG 10, THE RETURN: HOME, AND THE LAST SHOT IS THE FIRST. 15 s, D.
   Out of the clock into full morning, down a short gutter to the foot of a golden screw that leans on the spire: as it
   turns, its thread carries the marble up past six bells (its tune, for the last time in the open) and throws it off the
   top, one small lob, into the cup it started from. A breath. Then the nine copper rings give back what they took: leg 0,
   exactly backwards (the same path, the same rings, the same eye), one second of push and five of free flight, while the
   morning runs back to first light, until it hangs at rest among the stars at the top of its arc. That frame is frame 0
   of leg 0: the album is a ring.
   ============================================================ */
import * as THREE from 'three';
import { G, RM, BEAT, fall, hold, carried, rail, railFrames, makePath, tune, camera, add, sub, mul, dot, len, norm, cross, clamp, lerp, smooth, facing, outOfDoor, midiOf, polar } from './path.js';
import { doorOut, CUP } from './plan.js';
import LEG0 from './leg-0.js';
import { Slots, T4, railGeo, bellGeo, arm, cock, torus, lathe, cyl, pipe, ball, rod } from './kit.js';

const P = 15, TL = P - 6, T_FOOT = 2.6, HOP = .8, T_CUP = TL - .6, T_TOP = T_CUP - HOP, CLIMB = T_TOP - T_FOOT, VE = 9, RAMP = .9, BEAR = -78, PITCH = 3.4, CORE = .42, WING = 1.62;
const area = (x, r) => { const q = x / r; return q <= 0 ? 0 : q < 1 ? r * (q ** 3 - q ** 4 / 2) : r / 2 + x - r; };
function solve(){
  const S0 = LEG0.solve(), out = { ...doorOut(10), which: 'out' }, foot = polar(BEAR, 34.5, 558.6);
  // the screw's line: its top is where a thing leaving it at VE along it falls into the cup HOP s later
  let top = CUP; for (let i = 0; i < 60; i++){ const u = norm(sub(top, foot)); top = sub(CUP, add(mul(u, VE * HOP), [0, -G * HOP * HOP / 2, 0])); }
  const u = norm(sub(top, foot)), L = len(sub(top, foot)), late = CLIMB - RAMP, vm = (L - VE * area(RAMP, RAMP)) / (area(CLIMB, RAMP) - area(RAMP, RAMP));
  const sAt = t => { const x = clamp(t - T_FOOT, 0, CLIMB); return vm * area(x, RAMP) - (vm - VE) * area(x - late, RAMP); };
  const leave = outOfDoor(out, .6, [7.6, -4.2, .4], .42), a = leave.at(1.02), way = norm(sub(foot, a.p)), end = norm([way[0] * .55 - .1, -.24, way[2] - .25]), v1 = 6.5, h = 6, stroke = (A, x, B, y) => q => { const w = 1 - q; return [0, 1, 2].map(i => w * w * w * A[i] + 3 * w * w * q * (A[i] + x[i]) + 3 * w * q * q * (B[i] - y[i]) + q * q * q * B[i]); };
  const run = rail(1.02, stroke(a.p, mul(norm(a.v), h), foot, mul(end, h)), { v0: len(a.v), T: T_FOOT - 1.02, brake: [.1, 1] });
  const lift = carried(T_FOOT, T_TOP, t => add(foot, mul(u, sAt(t))), 'screw'), lob = fall(T_TOP, top, mul(u, VE), HOP);
  const y5 = S0.path.at(5).p[1], VB = 5 * G, push = carried(TL, TL + 1, t => { const x = t - TL; return [0, CUP[1] + VB * x * x / 2, 0]; }, 'rings'), star = fall(TL + 1, [0, y5, 0], [0, VB, 0], 5);
  const path = makePath([leave, run, lift, lob, hold(T_CUP, TL, CUP), push, star], P), at = t => path.at(t).p;
  const side = norm(cross([0, 1, 0], u)), low = norm(sub([0, 1, 0], mul(u, dot([0, 1, 0], u)))), VEL = [.78, .86, .76, .76, .9, .84];      // low: from the shaft to the marble, which lies ON the leaning shaft
  const bells = tune('D4', 3.5).map((q, i) => { const s = i % 2 ? 1 : -1, c = at(q.t), n = mul(side, -s), p = sub(c, mul(n, RM)); return { ...q, voice: 'handbells', vel: VEL[i], n, p, c, out: mul(side, s), r: .74 * Math.pow(2, (74 - midiOf(q.note)) / 24) }; });
  const under = (t, x) => ({ t, p: add(at(t), [0, -RM, 0]), n: [0, 1, 0], kind: 'rest', ...x }), turns = []; for (let k = 1; k * PITCH < L; k++){ let lo = T_FOOT, hi = T_TOP; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; sAt(m) < k * PITCH ? lo = m : hi = m; } turns.push(under(lo, { voice: 'click', f: 560 + 40 * (k % 2), d: .03, hard: .3, vel: .10 })); }
  const rings = S0.strikes.filter(s => s.kind === 'field' && s.t > 5 && s.t < 6).map(s => ({ ...s, t: P - s.t, vel: s.vel * 1.9, echo: .8 }));
  const strikes = [under(T_FOOT, { voice: 'click', f: 1200, d: .08, hard: .4, vel: .36, kind: 'cup' }), ...turns, ...bells, ...bells.map(q => ({ ...q, voice: 'bells', vel: q.vel * .5 })), ...bells.map(q => ({ ...q, voice: 'vibes', vel: q.vel * .34 })),
    under(T_CUP, { voice: 'click', f: 1480, d: .10, hard: .4, vel: .5 }), under(T_CUP, { voice: 'bells', note: 'D4', vel: .44 }), under(T_CUP, { voice: 'handbells', note: 'A4', vel: .3 }),
    under(TL, { voice: 'click', f: 2300, d: .04, hard: .5, vel: .3 }), under(TL, { voice: 'bowls', note: 'D3', vel: .8, echo: .8 }), under(TL, { voice: 'bowls', note: 'A3', vel: .5, echo: .8 }), under(TL, { voice: 'bowls', note: 'F#4', vel: .34, echo: .8 }), ...rings,
    ...[[3.5, 'D2', .46], [5.5, 'B1', .44], [T_CUP, 'A1', .42], [TL, 'D2', .56]].map(([t, note, vel]) => ({ t, voice: 'bass', note, vel, kind: 'tower', echo: .5 })),
    ...[[3.5, 'D3', .36], [3.5, 'A3', .24], [3.5, 'F#3', .2], [5.5, 'B2', .34], [5.5, 'F#3', .24], [5.5, 'D3', .18], [7, 'G2', .34], [7, 'D3', .24], [7, 'B3', .18], [T_CUP, 'A2', .30], [T_CUP, 'E3', .2], [TL, 'D3', .4], [TL, 'A3', .26], [TL, 'D2', .3]].map(([t, note, vel]) => ({ t, voice: 'bells', note, vel, kind: 'tower', echo: .6 }))];
  const near = d => t => add(path.soft(Math.min(t, TL), .5), d), back = t => S0.cam(clamp(P - t, 0, 6)), O = polar(BEAR + 24, 1, 0), R = polar(BEAR + 114, 1, 0), view = (o, r, y) => add(add(mul(O, o), mul(R, r)), [0, y, 0]);
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 13, 3.4, 1.8), aim: facing(out, 0, -2.0, -1.0), fov: 42 }, { t: 2.4, eye: near(view(17, 6, 4.5)), aim: near(view(-1, -.5, 1.2)), fov: 44 }, { t: 3.8, eye: near(view(17, 4, 1.0)), aim: near(view(-2, .5, 2.6)), fov: 46 },
    { t: 5.6, eye: near(view(20, -1, -1)), aim: near(view(-3, .8, 2.6)), fov: 47 }, { t: 7.2, eye: near(view(18, 1.0, 3.0)), aim: near(view(-1, 1.0, .4)), fov: 45 }, { t: 8.7, eye: [9, 618.4, 22], aim: [0, CUP[1] + .4, 0], fov: 40 }, { t: 9.5, eye: [13, 612, 38], aim: [0, CUP[1] + 11, 0], fov: 46 },
    { t: 10.7, eye: t => back(t).eye, aim: t => back(t).aim, fov: t => back(t).fov }, { t: 11.6, eye: t => back(t).eye, aim: t => back(t).aim, fov: t => back(t).fov, stop: true }, { t: P, eye: t => back(t).eye, aim: t => back(t).aim, fov: t => back(t).fov, stop: true }]);
  return { P, path, strikes, cam, doorA: out, doorB: null, S0, run, F: railFrames(run), foot, top, u, L, side, low, sAt, bells, clock: -P, heap: .34, petals: [t => 1 - smooth(1.7, 2.6, t), null],
    climate: [[0, 'day'], [TL - .4, 'day'], [TL + 3.2, 'sunrise'], [P, 'firstlight']], beats: t => (t - P) / BEAT,
    look: t => t > TL ? S0.look(P - t) : { trail: .12, glow: 1.1, shadow: lerp(40, S0.look(6).shadow, smooth(7, TL, t)), shafts: lerp(.3, .4, smooth(7, TL, t)) }, wet: .24, echo: 4.6, sleepers: .04 };
}
export default { n: 10, title: 'The return', solve, tower: { from: 440, to: 640, worlds: [1, 2] },
  build(K){
    const { metals, S, tower } = K, G0 = new THREE.Group(), st = new Slots(), ups = []; tower.drums[10] = tower.drums[1];                     // (world 10 is world 1 come round: the same clock)
    const first = LEG0.build({ ...K, S: S.S0 }); first.update(0); G0.add(first.group);               // everything leg 0 has on the spire, as it stands in its first frame
    const V3 = a => new THREE.Vector3(...a), off = CORE + RM + .02, axis = s => add(add(S.foot, mul(S.u, s)), mul(S.low, -off)), ring = s => new THREE.Matrix4().makeBasis(V3(S.side), V3(cross(S.u, S.side)), V3(S.u)).setPosition(...axis(s));
    st.merge(railGeo(S.F, { slot: 'gold', tie: 'brass', open: true }));
    // the screw: a shaft and one long thread, the thread's edge bound in gold
    const s0 = -3.2, s1 = S.L + .5, scr = new THREE.Group(), sc = new Slots(), N = Math.round((s1 - s0) / PITCH * 40), pos = [], idx = [], edge = []; for (let i = 0; i <= N; i++){ const y = s0 + (s1 - s0) * i / N, a = y / PITCH * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const z of [-.05, .05]) pos.push(c * CORE, y + z, q * CORE, c * WING, y + z, q * WING); edge.push([c * WING, y, q * WING]); if (i < N){ const b = i * 4; idx.push(b, b + 4, b + 1, b + 1, b + 4, b + 5, b + 2, b + 3, b + 6, b + 3, b + 7, b + 6); } }
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wing.setIndex(idx); wing.computeVertexNormals(); sc.add('wheel', wing).add('gold', pipe(edge, .085, { n: N, k: 7 })).add('steel', cyl(CORE, s1 - s0 + 1.6, 28), T4(0, (s0 + s1) / 2, 0)).add('gold', lathe([[0, 0], [.5, .1], [.62, .5], [.3, .9], [.12, 1.4], [0, 1.6]], 24), T4(0, s1 + .7, 0)).add('blued', lathe([[0, 0], [.9, 0], [.9, .5], [.6, .8], [0, .8]], 28), T4(0, s0 - 1.3, 0)); scr.add(sc.mesh(metals));
    const M = new THREE.Matrix4().makeBasis(V3(S.side), V3(S.u), V3(cross(S.side, S.u))).setPosition(...axis(0)), spin = new THREE.Matrix4(), lowA = Math.atan2(dot(S.low, cross(S.side, S.u)), dot(S.low, S.side)); scr.matrixAutoUpdate = false;
    ups.push(t => { const go = t < T_FOOT ? (t - T_FOOT) * 1.4 : t > T_TOP ? S.L + VE * 1.2 * (1 - Math.exp(-(t - T_TOP) / 1.2)) : S.sAt(t), a = lowA - (go - RM - .06) / PITCH * Math.PI * 2;     // the thread at the marble's side stands just under it
      spin.makeRotationY(a); scr.matrix.multiplyMatrices(M, spin); scr.matrixWorldNeedsUpdate = true; });
    // two rods that keep it on the shaft; hoops, and the brackets that lean them on the clock and on the spire
    const lift = new THREE.Group(), mv = new Slots(); lift.add(scr); for (const q of [-1, 1]) mv.add('gold', rod(add(add(S.foot, mul(S.u, -.7)), add(mul(S.low, -.30), mul(S.side, q * .44))), add(add(S.top, mul(S.u, .1)), add(mul(S.low, -.30), mul(S.side, q * .44))), .07));
    for (let s = -2.4; s < S.L; s += 7.45) mv.add('brass', torus(WING + .36, .13, 64, 10), ring(s)).add('blued', torus(WING + .36, .05, 64, 6), ring(s + .2));
    const inward = s => add(axis(s), mul(S.low, -(WING + .4))), wall = (p, r, y) => { const q = Math.hypot(p[0], p[2]); return [p[0] * r / q, y, p[2] * r / q]; };
    { const p = inward(-2.4); cock(st, wall(p, 17.2, 554), p, { deep: 5 }); const q = inward(-2.4 + 7.45 * 3); cock(st, wall(q, 18.3, q[1] - 1.4), q, { deep: 2.6 }); for (const [k, r, d] of [[4, 11.6, 2], [5, 7.6, 2.2], [6, 4.4, 2.4]]){ const w = inward(-2.4 + 7.45 * k); arm(st, wall(w, r, w[1] - d), w, .17, 'bronze'); } }
    // six bells, left and right of its way
    S.bells.forEach(b => { const g = new THREE.Group(), hub = add(b.p, add(mul(b.out, b.r), [0, 1.66 * b.r + .48 * b.r, 0])), q = bellGeo(b.r).mesh(metals); q.position.y = -.48 * b.r; g.add(q); g.position.set(...hub); lift.add(g); const s = S.sAt(b.t), root = add(add(axis(s - .4), mul(b.out, WING + .4)), mul(S.low, -.7)), up = add(hub, [0, .5, 0]); mv.add('iron', pipe([root, add(root, add(mul(b.out, 1.0), [0, .5, 0])), add(add(hub, mul(b.out, .9 + b.r * .7)), [0, -.4, 0]), add(add(hub, mul(b.out, .6)), [0, .55, 0]), up, hub], .075, { n: 40, k: 8 }));
      const ax = new THREE.Vector3(b.out[2], 0, -b.out[0]).normalize(); ups.push(t => { const x = t - b.t; g.quaternion.setFromAxisAngle(ax, x > 0 ? -.36 * Math.exp(-x * 1.1) * Math.sin(x * 7) : 0); }); });
    // its work done, the whole lift lets go of its brackets and slides back down into the cloud, as it stands when the star falls
    lift.add(mv.mesh(metals)); G0.add(lift); ups.push(t => lift.position.set(...mul(S.u, -140 * smooth(TL + .5, P - .5, t))));
    G0.add(st.mesh(metals));
    return { group: G0, update(t){ ups.forEach(f => f(t)); } };
  } };
