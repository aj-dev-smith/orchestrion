/* ============================================================
   LEG 10, THE RETURN: HOME, AND THE LAST SHOT IS THE FIRST. 15 s, D.
   Out of the clock into full morning, down a short gutter that dips and curls up into the foot of a dark steel screw that leans on the spire: as it
   turns, its thread carries the marble up past six bells (its tune, for the last time in the open) and throws it off the
   top, one small lob, into the cup it started from. A breath. Then the nine copper rings give back what they took: leg 0,
   exactly backwards (the same path, the same rings, the same eye), one second of push and five of free flight, while the
   morning runs back to first light, until it hangs at rest among the stars at the top of its arc. That frame is frame 0
   of leg 0: the album is a ring.
   ============================================================ */
import * as THREE from 'three';
import { G, RM, BEAT, R_ROLL, fall, carried, dent, spline, rail, railFrames, makePath, tune, camera, add, sub, mul, dot, len, norm, cross, clamp, lerp, smooth, facing, outOfDoor, rim, midiOf, polar } from './path.js';
import { doorOut, CUP } from './plan.js';
import LEG0 from './leg-0.js';
import { Slots, T4, railGeo, bellGeo, arm, cock, torus, lathe, cyl, pipe, ball, rod, metal } from './kit.js';

const OUT_DB = -21.5;                                                                                 // the album's last breath goes down to what leg 0 begins at (measured: README)
const P = 15, TL = P - 6, T_FOOT = 3.15, V_FOOT = 5, HOP = .8, T_CUP = TL - .6, T_TOP = T_CUP - HOP, CLIMB = T_TOP - T_FOOT, VE = 9, RAMP = .9, BEAR = -78, PITCH = 3.4, CORE = .42, WING = 1.62;
const area = (x, r) => { const q = x / r; return q <= 0 ? 0 : q < 1 ? r * (q ** 3 - q ** 4 / 2) : r / 2 + x - r; };
function solve(){
  const S0 = LEG0.solve(), out = { ...doorOut(10), which: 'out' }, foot = polar(BEAR, 34.5, 558.6);
  // the screw's line: its top is where a thing leaving it at VE along it falls into the cup HOP s later
  let top = CUP; for (let i = 0; i < 60; i++){ const u = norm(sub(top, foot)); top = sub(CUP, add(mul(u, VE * HOP), [0, -G * HOP * HOP / 2, 0])); }
  const u = norm(sub(top, foot)), L = len(sub(top, foot)), late = CLIMB - RAMP, vm = (L - V_FOOT * CLIMB + V_FOOT * area(CLIMB, RAMP) - VE * area(RAMP, RAMP)) / (area(CLIMB, RAMP) - area(RAMP, RAMP));      // (it is handed on at V_FOOT, along the screw: the thread meets it at the speed it has)
  const sAt = t => { const x = clamp(t - T_FOOT, 0, CLIMB); return V_FOOT * x + (vm - V_FOOT) * area(x, RAMP) - (vm - VE) * area(x - late, RAMP); };
  const leave = outOfDoor(rim(out, .2, -.55), .6, [7.6, -4.2, .4], .42), a = leave.at(1.02), R = 3.88, E = sub(foot, mul(u, 1.1)), d0 = [-.580, -.170, -.815], in_ = norm(sub(d0, mul(u, dot(d0, u)))), S1 = sub(E, mul(add(in_, u), R)), way = [a.p, [-28.45, 556.17, 15.19], S1, add(S1, add(mul(in_, R * .7071), mul(u, R * .2929))), E, foot];      // (down past the foot, and round and up into the screw's own line on a bend of 3.9 u: climbing it is what slows the marble)
  const run = rail(1.02, spline(way, { t0: a.v, t1: u }), { v0: len(a.v), T: T_FOOT - 1.02, v1: V_FOOT, brake: [.05, 1], tail: .3 });
  const side = norm(cross([0, 1, 0], u)), low = norm(sub([0, 1, 0], mul(u, dot([0, 1, 0], u)))), lift = Object.assign(carried(T_FOOT, T_TOP, t => add(foot, mul(u, sAt(t))), 'screw'), { spin(t){ return mul(cross(low, this.at(t).v), 1 / R_ROLL); } }), lob = fall(T_TOP, top, mul(u, VE), HOP);
  const catch_ = dent(lob.at(T_CUP).v, { w: 13, z: .46 }), give = t => mul(catch_(t - T_CUP), 1 - smooth(TL - .22, TL, t)), y5 = S0.path.at(5).p[1], VB = 5 * G, push = carried(TL, TL + 1, t => { const x = t - TL; return [0, CUP[1] + VB * x * x / 2, 0]; }, 'rings'), star = fall(TL + 1, [0, y5, 0], [0, VB, 0], 5);
  const path = makePath([leave, run, lift, lob, carried(T_CUP, TL, t => add(CUP, give(t)), 'hold'), push, star], P), at = t => path.at(t).p;
  const VEL = [1.46, 1.66, 1.46, 1.46, 1.66, 1.56];      // low: from the shaft to the marble, which lies ON the leaning shaft
  const bells = tune('D4', 3.5).map((q, i) => { const s = i % 2 ? 1 : -1, c = at(q.t), n = mul(side, -s), p = sub(c, mul(n, RM)); return { ...q, voice: 'handbells', vel: VEL[i], lead: 1, n, p, c, out: mul(side, s), r: .74 * Math.pow(2, (74 - midiOf(q.note)) / 24) }; });
  const under = (t, x) => ({ t, p: add(at(t), [0, -RM, 0]), n: [0, 1, 0], kind: 'rest', ...x }), turns = []; for (let k = 1; k * PITCH < L; k++){ let lo = T_FOOT, hi = T_TOP; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; sAt(m) < k * PITCH ? lo = m : hi = m; } turns.push(under(lo, { voice: 'click', f: 560 + 40 * (k % 2), d: .03, hard: .3, vel: .10 })); }
  const rings = S0.strikes.filter(s => s.kind === 'field' && s.t > 5 && s.t < 6).map(s => ({ ...s, t: P - s.t, vel: s.vel * .9, echo: .8 }));
  const strikes = [under(T_FOOT, { voice: 'click', f: 1200, d: .08, hard: .4, vel: .70, kind: 'cup' }), under(T_FOOT, { voice: 'bars', note: 'D3', vel: .5, kind: 'cup' }), ...turns, ...bells, ...bells.map(q => ({ ...q, lead: 0, voice: 'bells8', vel: q.vel * .36 })), ...bells.map(q => ({ ...q, lead: 0, voice: 'vibes', vel: q.vel * .36 })),
    under(T_CUP, { voice: 'click', f: 1480, d: .10, hard: .4, vel: .5 }), under(T_CUP, { voice: 'bells8', note: 'D4', vel: .44 }), under(T_CUP, { voice: 'handbells', note: 'A4', vel: .3 }),
    under(TL, { voice: 'click', f: 2300, d: .04, hard: .5, vel: .3 }), under(TL, { voice: 'bowls', note: 'D3', vel: .53, echo: .8 }), under(TL, { voice: 'bowls', note: 'A3', vel: .33, echo: .8 }), under(TL, { voice: 'bowls', note: 'F#4', vel: .23, echo: .8 }), ...rings,
    ...[[3.5, 'D2', .46], [5.5, 'B1', .44], [T_CUP, 'A1', .42], [TL, 'D2', .56]].map(([t, note, vel]) => ({ t, voice: 'bass', note, vel, kind: 'tower', echo: .5 })),
    ...[[3.5, 'D3', .36], [3.5, 'A3', .24], [3.5, 'F#3', .2], [5.5, 'B2', .34], [5.5, 'F#3', .24], [5.5, 'D3', .18], [7, 'G2', .34], [7, 'D3', .24], [7, 'B3', .18], [T_CUP, 'A2', .30], [T_CUP, 'E3', .2], [TL, 'D3', .4], [TL, 'A3', .26], [TL, 'D2', .3]].map(([t, note, vel]) => ({ t, voice: 'bells8', note, vel, kind: 'tower', echo: .6 }))];
  const near = d => t => add(path.soft(Math.min(t, TL), .5), d), back = t => S0.cam(clamp(P - t, 0, 6)), O = polar(BEAR + 60, 1, 0), RT = polar(BEAR + 150, 1, 0), view = (o, r, y) => add(add(mul(O, o), mul(RT, r)), [0, y, 0]);
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 11, 5.0, 4.6), aim: facing(out, 0, -1.8, -1.2), fov: 43, roll: .22 }, { t: 2.5, eye: near(view(12, 2, 3.6)), aim: near(view(-1, .3, .3)), fov: 45 }, { t: 3.8, eye: near(view(12.0, -1, 2.0)), aim: near(view(-1, .5, 1.2)), fov: 46 },
    { t: 5.6, eye: near(view(12.5, -3, .8)), aim: near(view(-2, .8, 1.4)), fov: 47 }, { t: 7.2, eye: near(view(14, -1.0, 2.6)), aim: near(view(-1, 1.0, .4)), fov: 45 }, { t: 8.7, eye: [9, 618.4, 22], aim: [0, CUP[1] + .4, 0], fov: 40 }, { t: 9.5, eye: [13, 612, 38], aim: [0, CUP[1] + 11, 0], fov: 46 },
    { t: 10.7, eye: t => back(t).eye, aim: t => back(t).aim, fov: t => back(t).fov }, { t: 11.6, eye: t => back(t).eye, aim: t => back(t).aim, fov: t => back(t).fov, stop: true }, { t: P, eye: t => back(t).eye, aim: t => back(t).aim, fov: t => back(t).fov, stop: true }]);
  return { P, path, strikes, cam, give, out: { t: 12.4, db: OUT_DB }, doorA: out, doorB: null, S0, run, F: railFrames(run), foot, top, u, L, side, low, sAt, bells, clock: -P, heap: .34, petals: [t => 1 - smooth(1.7, 2.6, t), null],
    climate: [[0, 'day'], [TL - .4, 'day'], [TL + 3.2, 'sunrise'], [P, 'firstlight']], beats: t => (t - P) / BEAT,
    look: t => t > TL ? S0.look(P - t) : { trail: .12, glow: 1.25 + .5 * smooth(2.4, 3.2, t) * (1 - smooth(8.2, 9, t)), heat: .10 * smooth(2.4, 3.2, t) * (1 - smooth(8.2, 9, t)), light: 1 + 1.4 * smooth(2.4, 3.2, t) * (1 - smooth(7.2, 8, t)), shadow: lerp(40, S0.look(6).shadow, smooth(7, TL, t)), shafts: lerp(.3, .4, smooth(7, TL, t)) }, wet: .24, echo: 4.6, sleepers: .04 };
}
export default { n: 10, title: 'The return', solve, tower: { from: 440, to: 640, worlds: [1, 2] },
  build(K){
    const { metals, S, tower } = K, G0 = new THREE.Group(), st = new Slots(), ups = []; tower.drums[10] = tower.drums[1];                     // (world 10 is world 1 come round: the same clock)
    const first = LEG0.build({ ...K, S: S.S0 }); first.update(0); G0.add(first.group); ups.push(t => first.cup.position.set(...add(CUP, t > T_CUP && t < TL ? S.give(t) : [0, 0, 0])));               // everything leg 0 has on the spire, as it stands in its first frame
    const V3 = a => new THREE.Vector3(...a), off = CORE + RM + .02, axis = s => add(add(S.foot, mul(S.u, s)), mul(S.low, -off)), ring = s => new THREE.Matrix4().makeBasis(V3(S.side), V3(cross(S.u, S.side)), V3(S.u)).setPosition(...axis(s));
    st.merge(railGeo(S.F, { slot: 'gold', tie: 'brass', open: true }));
    // the screw: a shaft and one long thread, the thread's edge bound in gold
    const s0 = -3.2, s1 = S.L + .5, scr = new THREE.Group(), sc = new Slots(), N = Math.round((s1 - s0) / PITCH * 40), pos = [], idx = [], edge = []; for (let i = 0; i <= N; i++){ const y = s0 + (s1 - s0) * i / N, a = y / PITCH * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const z of [-.05, .05]) pos.push(c * CORE, y + z, q * CORE, c * WING, y + z, q * WING); edge.push([c * WING, y, q * WING]); if (i < N){ const b = i * 4; idx.push(b, b + 4, b + 1, b + 1, b + 4, b + 5, b + 2, b + 3, b + 6, b + 3, b + 7, b + 6); } }
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wing.setIndex(idx); wing.computeVertexNormals(); const blade = metal({ color: 0x1d3a44, metalness: 1, roughness: .30, grime: .45, green: .35, side: THREE.DoubleSide }); sc.add('blade', wing).add('gold', pipe(edge, .05, { n: N, k: 7 })).add('steel', cyl(CORE, s1 - s0 + 1.6, 28), T4(0, (s0 + s1) / 2, 0)).add('gold', lathe([[0, 0], [.5, .1], [.62, .5], [.3, .9], [.12, 1.4], [0, 1.6]], 24), T4(0, s1 + .7, 0)).add('blued', lathe([[0, 0], [.9, 0], [.9, .5], [.6, .8], [0, .8]], 28), T4(0, s0 - 1.3, 0)); scr.add(sc.mesh({ ...metals, blade }));
    const M = new THREE.Matrix4().makeBasis(V3(S.side), V3(S.u), V3(cross(S.side, S.u))).setPosition(...axis(0)), spin = new THREE.Matrix4(), lowA = Math.atan2(dot(S.low, cross(S.side, S.u)), dot(S.low, S.side)); scr.matrixAutoUpdate = false;
    ups.push(t => { const go = t < T_FOOT ? (t - T_FOOT) * V_FOOT : t > T_TOP ? S.L + VE * 1.2 * (1 - Math.exp(-(t - T_TOP) / 1.2)) : S.sAt(t), a = lowA - (go - RM - .06) / PITCH * Math.PI * 2;     // the thread at the marble's side stands just under it
      spin.makeRotationY(a); scr.matrix.multiplyMatrices(M, spin); scr.matrixWorldNeedsUpdate = true; });
    // two rods that keep it on the shaft; hoops, and the brackets that lean them on the clock and on the spire
    const lift = new THREE.Group(), mv = new Slots(); lift.add(scr); for (const q of [-1, 1]) mv.add('gold', rod(add(add(S.foot, mul(S.u, -.7)), add(mul(S.low, -.30), mul(S.side, q * .44))), add(add(S.top, mul(S.u, .1)), add(mul(S.low, -.30), mul(S.side, q * .44))), .07));
    for (let s = -2.4; s < S.L; s += 7.45) mv.add('blued', torus(WING + .36, .11, 64, 10), ring(s)).add('gold', torus(WING + .36, .035, 64, 6), ring(s + .15));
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
