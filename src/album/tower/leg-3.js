/* ============================================================
   LEG 3, HIVE → LOOM: THE COIN VORTEX. Noon to dusk, 15.8 s, a → g minor.
   A funnel of amber wax, its wall a logarithm: the one shape on which a marble goes round at the same speed however
   small the circle, so the laps only get shorter (path.js vortex, in closed form with its rolling friction). Eleven
   brass tongues are let into the wall exactly where the tune falls due: five bars' worth in a, then the same tune a tone
   lower. Forty fine gold ribs run down it and the marble ticks over every one: slow clicks at the rim, faster, faster,
   until in the throat they are no longer a rhythm but a note, the low G of the new key. Rhythm becomes pitch in one
   unbroken line. The throat slings it out over the dusk; a second of silence; the tune's last note is where it lands.
   ============================================================ */
import * as THREE from 'three';
import { G, RM, BEAT, arc, rail, railFrames, through, vortex, hops, makePath, tune, camera, add, sub, mul, len, norm, cross, smooth, lerp, facing, beside, into, outOfDoor, midiOf, polar } from './path.js';
import { doorIn, doorOut, LOW_SEA } from './plan.js';
import { Slots, T4, railGeo, struckBar, barLen, cock, torus, lathe, cyl, ball, rod, pipe, metal, again, halo } from './kit.js';

const P = 15.8, V = 8.8, RIBS = 40, C = [-9.6, 343.4, 34], R0 = 7, TEND = 9.2, LAND = 10.2, R1 = RIBS * V / (2 * Math.PI * 98);   // (98 Hz: the G at the foot of the bass clef)
/** a marble's way round the funnel that leaves its throat going exactly the way `out` points */
function spin(out){
  const end = Math.atan2(-out[0], -out[1]), left = Math.PI, make = t0 => vortex(t0, { c: C, r0: R0, r1: R1, v: V, T: TEND - t0, phi0: left, dir: 1 }), miss = t0 => Math.sin((make(t0).phi(TEND) - end) / 2);
  let best = null; for (let a = 1.3; a < 3.2; a += .02){ const x = miss(a), y = miss(a + .02); if (x * y > 0 || Math.abs(x) > .5) continue; let lo = a, hi = a + .02; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; miss(m) * x > 0 ? lo = m : hi = m; } if (best === null || Math.abs(lo - 2.25) < Math.abs(best - 2.25)) best = lo; }
  if (best === null) throw new Error('no way into the vortex comes out where it should'); return make(best);
}
/** the wall's own direction away from the marble at t */
const wallN = (S, t) => { const r = S.r(t), f = S.phi(t), k = S.K / r, q = Math.hypot(k, 1); return [Math.cos(f) * k / q, -1 / q, -Math.sin(f) * k / q]; };
function solve(){
  const out = { ...doorOut(3), which: 'out' }, door = { ...doorIn(4), which: 'in' }, bowl = spin([.985, .17]), t0 = bowl.t0, e0 = bowl.at(t0);
  const leave = outOfDoor(out, .5, [7.4, -1.6, .6], .36), a = leave.at(.86), run = rail(.86, through([a.p, [-16.4, 345.4, 28.6], e0.p], { t0: a.v, t1: e0.v }), { v0: len(a.v), T: t0 - .86, v1: len(e0.v), brake: [0, 1], tail: .35 });
  const x = bowl.at(TEND), T_IN = 13.6, fall_ = arc(TEND, x.p, add(add(x.p, mul(x.v, LAND - TEND)), [0, -G * (LAND - TEND) ** 2 / 2, 0]), LAND - TEND), bar0 = fall_.at(LAND).p;
  const enter = into(door, T_IN, { side: 4.4, up: 1.9, out: 3.6, T: .44 }), r0 = [bar0[0] + 4.4, bar0[1] - 1.6, bar0[2] + 1.6], hop = arc(LAND, bar0, r0, .65), hv = hop.at(LAND + .65).v;
  const cord = rail(LAND + .65, through([r0, add(r0, mul(hv, .16)), [13.5, 303.2, 41.5], [17.6, 299.2, 36.6], add(enter.A, mul(enter.v0, -.2)), enter.A], { t0: hv, t1: enter.v0 }), { v0: len(hv), T: enter.t0 - LAND - .65, v1: len(enter.v0), brake: [0, 1], tail: .3 });
  const path = makePath([leave, run, bowl, fall_, hop, cord, enter], P);
  const A = tune('A3', 2.7, { minor: true }), Gm = tune('G3', 6.7, { minor: true }), VEL = [.72, .8, .72, .7, .84, .74];
  const tongues = [...A, ...Gm.slice(0, 5)].map((q, i) => { const n = wallN(bowl, q.t), p = bowl.at(q.t).p; return { ...q, voice: 'tongue', vel: VEL[i % 6], c: add(p, mul(n, RM)), p: add(p, mul(n, RM)), n: mul(n, -1), r: bowl.r(q.t), f: bowl.phi(q.t) }; });
  const h = hops([{ t: LAND, p: bar0, note: Gm[5].note }], { vIn: fall_.at(LAND).v, vOut: hop.v0 }).bars[0], last = { ...h, voice: 'marimba', vel: .86, p: h.c };
  const threads = [['D4', LAND + 1.05], ['A#3', LAND + 1.55], ['G3', LAND + 2.05]].map(([note, t]) => { const q = path.at(t), s = norm(cross(q.v, [0, 1, 0])); return { t, note, voice: 'harp', vel: .62, p: add(q.p, mul(s, RM)), n: mul(s, -1) }; });
  // the ribs: every one of them, each time the marble crosses it
  const ticks = []; const F0 = bowl.phi(t0), F1 = bowl.phi(TEND); for (let k = Math.ceil(F0 / (2 * Math.PI) * RIBS); k <= F1 / (2 * Math.PI) * RIBS; k++){ const f = k * 2 * Math.PI / RIBS; let lo = t0, hi = TEND; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; bowl.phi(m) < f ? lo = m : hi = m; } const n = wallN(bowl, lo); const u = (lo - t0) / (TEND - t0), rib = { t: lo, voice: 'click', hard: .5, p: add(bowl.at(lo).p, mul(n, RM)), n: mul(n, -1), kind: 'rib', echo: .12 }; ticks.push({ ...rib, f: 1176, d: .008, vel: .20 + .06 * u }, { ...rib, f: 392, d: .016, vel: .14 + .42 * u * u }); }
  const strikes = [...tongues, ...tongues.map(q => ({ ...q, voice: 'kalimba', vel: q.vel * .34 })), last, { ...last, voice: 'vibes', vel: .5 }, ...threads, ...ticks,
    ...[[2.7, 'A2', .24], [4.7, 'F2', .24], [6.7, 'G2', .22], [LAND, 'D#2', .38], [LAND, 'A#2', .24], [T_IN, 'G2', .30], [T_IN, 'D3', .22]].map(([t, note, vel]) => ({ t, voice: 'bass', note, vel, kind: 'tower', echo: .4 }))];
  const near = beside(path, [0, 0, 0], .5), mid = [C[0], C[1] - 5, C[2]];
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 12, 3.6, 1.4), aim: facing(out, 0, .2, -.6), fov: 42 }, { t: 2.5, eye: [-24.5, 355.5, 54], aim: t => add(mul(near(t), .4), mul(mid, .6)), fov: 44 }, { t: 4.4, eye: [-11, 361.5, 52.5], aim: add(mid, [0, 1, -.8]), fov: 44 }, { t: 6.2, eye: [-6.5, 355.5, 47.5], aim: add(mid, [0, -.5, -.6]), fov: 43 },
    { t: 7.6, eye: [2.5, 344.6, 58], aim: add(mid, [0, -2, 0]), fov: 43 }, { t: 9.0, eye: [2, 326.5, 57], aim: [-7.5, 332.2, 37.6], fov: 43 }, { t: 10.1, eye: t => add(near(t), [3.5, 2.8, 19]), aim: t => add(near(t), [1.5, -.8, -1]), fov: 43 }, { t: 11.4, eye: t => add(near(t), [8.5, 4.0, 15.5]), aim: beside(path, [-1.2, -1.2, -1], .6), fov: 43 },
    { t: 13.2, eye: facing(door, 13, 4.2, 2.6), aim: facing(door, 0, .8, .2), fov: 42 }, { t: 14.7, eye: facing(door, 5.8, .4, .3), aim: facing(door, 0), fov: 40 }, { t: P, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  return { P, path, strikes, cam, doorA: out, doorB: door, bowl, run, cord, tongues, last, threads, F1: railFrames(run), F2: railFrames(cord), sub: 10, deck: [430, 548], lowSea: LOW_SEA, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(T_IN - 1.1, T_IN - .15, t)], climate: [[0, 'noon'], [3, 'noon'], [8.5, 'amber'], [P, 'dusk']],
    look: t => ({ trail: .12 + .16 * smooth(7, 9, t) * (1 - smooth(9.2, 9.8, t)), shadow: 36, focus: t < 9 ? mid : add(near(t), [-2, -2, -4]), glow: 1 + .5 * smooth(6.5, 9, t), light: 1 + 1.6 * smooth(2, 4, t) * (1 - smooth(9.2, 9.8, t)) }), wet: .2, sleepers: .04 };
}
export default { n: 3, title: 'The coin vortex', solve, tower: { from: 200, to: 440, worlds: [3, 4, 5] },
  build({ metals, S }){
    const G0 = new THREE.Group(), st = new Slots(), ups = [], { bowl } = S, K = bowl.K, M = { ...metals, cord: again(metals.enamel, { color: 0xb3202c }), warp: again(metals.enamel, { color: 0xe9dcc0 }) };
    const wall = (r, off = 0) => { const k = K / r, q = Math.hypot(k, 1), o = RM + off; return [r + o * k / q, bowl.y(r) - o / q]; }, prof = []; for (let i = 0; i <= 90; i++){ const r = R1 * .97 * Math.pow((R0 + 1.3) / (R1 * .97), i / 90); prof.push(r); }
    const wax = metal({ color: 0xe08a14, metalness: 0, roughness: .2, grime: .12, back: 1.1, emissive: 0xc65c04, emissiveIntensity: .20, clearcoat: 1, clearcoatRoughness: .12, transparent: true, opacity: .58, side: THREE.DoubleSide, depthWrite: true });
    const w = new THREE.Mesh(lathe(prof.map(r => wall(r, .02)), 160), wax); w.position.set(C[0], 0, C[2]); w.renderOrder = 3; w.receiveShadow = true; G0.add(w);
    const at = (r, f, off) => { const [x, y] = wall(r, off); return [C[0] + Math.cos(f) * x, y, C[2] - Math.sin(f) * x]; };
    for (let i = 0; i < RIBS; i++){ const f = i / RIBS * Math.PI * 2; st.add('gold', pipe(prof.filter((_, j) => j % 3 === 0).map(r => at(r, f, .01)), .034, { n: 60, k: 5 })); }
    { const lip = wall(R0 + 1.3, .02), th = wall(R1 * .97, .02); st.add('gold', torus(lip[0], .26, 160, 14), T4(C[0], lip[1], C[2], Math.PI / 2)).add('brass', torus(lip[0] + .36, .12, 160, 8), T4(C[0], lip[1] - .3, C[2], Math.PI / 2)).add('gold', torus(th[0] + .10, .13, 64, 12), T4(C[0], th[1], C[2], Math.PI / 2));
      for (const r of [4.4, 2.0]){ const q = wall(r, .16); st.add('brass', torus(q[0] + .05, .12, 128, 8), T4(C[0], q[1], C[2], Math.PI / 2)); }
      // three stays under it, a cock from the tower, two hangers from the hive
      const q = wall(4.4, .2); for (const f of [Math.PI / 2 - .5, Math.PI / 2 + .5]){ const b = [C[0] + Math.cos(f) * q[0], q[1] - .1, C[2] - Math.sin(f) * q[0]], L = Math.hypot(b[0], b[2]); cock(st, [b[0] * 13 / L, b[1] - 3, b[2] * 13 / L], b, { deep: 5 }); }
      for (let i = 0; i < 12; i++){ const f = i / 12 * Math.PI * 2 + .13, a = wall(R0 + 1, .2), b = wall(4.4, .2), c = wall(2.0, .2), p = z => [C[0] + Math.cos(f) * z[0], z[1], C[2] - Math.sin(f) * z[0]]; st.add('bronze', rod(p([a[0], a[1] - .3]), p([b[0] + .1, b[1]]), .06)).add('bronze', rod(p([b[0] + .1, b[1]]), p([c[0] + .1, c[1]]), .05)); } }
    // the tongues, let into the wall along the way the marble comes over them
    S.tongues.forEach(q => { const T = norm(bowl.at(q.t).v), k = Math.min(1, q.r / 3.2), b = struckBar(M, q, { L: Math.max(.9, barLen(midiOf(q.note), 2.5) * Math.sqrt(k)), w: .34 + .5 * k, d: .10, along: cross(q.n, T), slot: 'brass', trim: 'blued', amp: .10 }); G0.add(b.group); ups.push(b.update); });
    // the last note, the hop, the two red cords
    { const q = S.last, b = struckBar(M, q, { L: barLen(midiOf(q.note), 5), w: 1.3, d: .34, along: [.2, 0, 1], slot: 'wood', trim: 'brass' }); G0.add(b.group); ups.push(b.update); const f = add(b.foot, [0, -.3, 0]), L = Math.hypot(f[0], f[2]); cock(st, [f[0] * 13 / L, f[1] - 3, f[2] * 13 / L], f, { deep: 6 }); }
    st.merge(railGeo(S.F1, { slot: 'gold', tie: 'bronze' })); st.merge(railGeo(S.F2, { slot: 'cord', tie: 'brass', open: true, rod: .075 }));
    { const f = S.F2[0], L = Math.hypot(f.p[0], f.p[2]), b = add(f.p, mul(f.U, -.9)); st.add('brass', torus(.7, .09, 40, 8), new THREE.Matrix4().makeBasis(new THREE.Vector3(...f.S), new THREE.Vector3(...f.U), new THREE.Vector3(...f.T)).setPosition(...f.p)); cock(st, [b[0] * 13 / L, b[1] - 3, b[2] * 13 / L], b, { deep: 6 }); }
    { const f = S.F1[Math.round(S.F1.length * .5)], b = add(f.p, mul(f.U, -.95)), L = Math.hypot(b[0], b[2]); cock(st, [b[0] * 19.5 / L, b[1] - 1, b[2] * 19.5 / L], b, { deep: 3 }); }
    // three threads of the loom's own warp, plucked in passing
    S.threads.forEach((q, i) => { const H = 7 + i * .8, N = 40, pos = new Float32Array((N + 1) * 3), a = add(q.p, [0, H * .55, 0]), b = add(q.p, [0, -H * .45, 0]), c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, j) => new THREE.Vector3(0, H * .55 - H * j / 8, 0))), g = new THREE.TubeGeometry(c, N, .045, 6), base = g.attributes.position.array.slice(), m = new THREE.Mesh(g, i % 2 ? M.warp : M.cord); m.position.set(...q.p); m.castShadow = true; m.frustumCulled = false; G0.add(m);
      const o = mul(q.n, -1), back = add(q.p, mul(o, 1.5)); st.add('brass', pipe([a, add(a, add(mul(o, .5), [0, .4, 0])), add(back, [0, H * .5, 0]), back, add(back, [0, -H * .42, 0]), add(b, add(mul(o, .5), [0, -.4, 0])), b], .10, { n: 48, k: 8 })).add('gold', ball(.17, 12), T4(...a)).add('gold', ball(.17, 12), T4(...b)); const L = Math.hypot(back[0], back[2]); if (i === 0) cock(st, [back[0] * 23.5 / L, back[1] - 3.5, back[2] * 23.5 / L], add(back, [0, -.3, 0]), { deep: 3.5 }); else { const top = add(back, [0, H * .5, 0]), f = Math.atan2(back[0], back[2]); for (const d of [.10, .42]) st.add('bronze', rod(top, [Math.sin(f + d) * 22, 306.5, Math.cos(f + d) * 22], .07)); }
      ups.push(t => { const u = t - q.t, A = u < 0 ? 0 : .34 * Math.exp(-u * 1.5) * Math.cos(u * 46), p = g.attributes.position.array; for (let j = 0; j < p.length; j += 3){ const y = (H * .55 - base[j + 1]) / H, w = Math.sin(Math.PI * Math.min(1, Math.max(0, y))); p[j] = base[j] + o[0] * A * w; p[j + 2] = base[j + 2] + o[2] * A * w; } g.attributes.position.needsUpdate = true; }); });
    G0.add(st.mesh(M));
    return { group: G0, update(t){ ups.forEach(f => f(t)); } };
  } };
