/* ============================================================
   LEG 6, AQUARIUM → FURNACE: THE TRAIN OF WHEELS. From the lit water down through the trench to the fire: 88 u, 15.4 s,
   a → g minor.
   Thirteen wheels hang one under another, every rim running at the same speed, so each one's size is a length of time: half
   a turn of the big ones is a minim and a half, half a turn of the little ones a quaver. The marble rides each from its top
   to its foot and is handed to the next exactly where the two rims touch and run the same way: a chain of half circles
   without a corner anywhere. Every hand-over is a cup of bronze, and rings. The train is the tune, cut in teeth:
   once in a minor in the dark water, once a tone lower in the red. The last wheel lets go, and a chute of fire takes it in.
   ============================================================ */
import * as THREE from 'three';
import { RM, BEAT, carried, rail, railFrames, through, spline, sink, makePath, tune, camera, add, sub, mul, len, norm, cross, dot, lerp, smooth, clamp, facing, beside, into, midiOf, polar } from './path.js';
import { doorIn, doorOut, SEA } from './plan.js';
import { bedState } from './sound.js';
import { rng } from './tower.js';
import { Slots, T4, basis, wheelGeo, torus, lathe, cyl, ball, rod, pipe, box, metal, again, cock, railGeo, halo, glowMat } from './kit.js';
import { makeShafts, makeJellies, makeBubbles, makeKelp } from './water.js';
import { makeFlames, makeSparks, makeRock, makeSmoke } from './fire.js';

const P = 15.8, T_IN = 13.5, T0 = 2.8, MOD = .30, V = 16 * MOD * Math.PI, XC = -5, ZC = 30.5, Y0 = 176.6, RED = [6.6, 9.4];   // (a half turn of 8 teeth a quarter second: the rim's speed)
const TURN = [.75, .25, .5, .5, 1.5, 1.0, .75, .25, .5, .5, 1.5, .5];                                    // how long it rides each
function solve(){
  const out = { ...doorOut(6), which: 'out' }, door = { ...doorIn(7), which: 'in' }, W = [], A = tune('A3', T0, { minor: true }), B = tune('G3', T0 + 4.5, { minor: true });
  let t = T0, y = Y0, s = 1; for (const T of TURN){ const N = Math.round(T * 32), r = MOD * N / 2; W.push({ i: W.length, t, T, N, r, c: [XC, y - r, ZC], s, w: V / r }); t += T; y -= 2 * r; s = -s; }
  const LET = 100 * Math.PI / 180, r = MOD * 8, last = { i: 12, t, T: LET * r / V, N: 16, r, c: [XC, y - r, ZC], s, w: V / r, last: true }; W.push(last);
  const on = q => u => { const a = (u - q.t) * q.w; return [q.c[0] + q.s * Math.sin(a) * q.r, q.c[1] + Math.cos(a) * q.r, q.c[2]]; }, rides = W.map(q => carried(q.t, q.t + q.T, on(q), 'wheel'));
  // out of the door through still water, a short rail to the first cup
  const back = .3, kd = .8, vd = add(add(mul(out.n, 7.6), mul(norm(cross([0, 1, 0], out.n)), .6)), [0, 1.0, 0]), pre = sink(0, [0, 0, 0], vd, back, { k: kd, vt: 2.7 }).at(back).p, leave = sink(.55 - back, sub(out.c, pre), vd, back + .38, { k: kd, vt: 2.7 }), a = leave.at(.93), top = rides[0].at(T0).p;
  const run = rail(.93, spline([a.p, [-10.75, 177.85, 29.43], [-7.58, 176.63, 30.23], top], { t0: a.v, t1: [1, -.07, 0] }), { v0: len(a.v), T: T0 - .93 });
  const e = rides[12].at(last.t + last.T - 1e-3), T1 = last.t + last.T, p1 = rides[12].at(T1).p, enter = into(door, T_IN, { side: -3.87, up: 1.66, out: 2.62, T: .48 });
  const chute = rail(T1, spline([p1, [-1.31, 87.05, 31.52], [8.46, 84.53, 33.42], enter.A], { t0: e.v, t1: enter.v0 }), { v0: len(e.v), T: enter.t0 - T1, v1: len(enter.v0), brake: [0, 1], tail: .5 });
  const path = makePath([leave, run, ...rides, chute, enter], P), notes = [...A, ...B], VEL = [.76, .82, .70, .72, .85, .78];
  const cups = W.map((q, i) => { const n = notes[i], m = path.at(q.t).p, d = i ? [0, 1, 0] : norm(sub([V, 0, 0], run.at(T0 - 1e-3).v)), f = add(m, mul([0, 1, 0], -RM)); return { ...q, note: n?.note, vel: VEL[i % 6], m, p: i ? f : sub(m, mul(d, RM)), n: d }; });
  const hot = i => i > 5, strikes = [...cups.slice(0, 12).flatMap(q => [{ ...q, voice: 'chimes', vel: q.vel * .8, echo: hot(q.i) ? .4 : .8 }, { ...q, voice: hot(q.i) ? 'bells' : 'glass', dur: hot(q.i) ? undefined : .9, vel: q.vel * (hot(q.i) ? .5 : .55), echo: hot(q.i) ? .4 : .8 }, { ...q, voice: 'click', f: hot(q.i) ? 640 : 860, d: .04, hard: .35, vel: .2 }]), { ...cups[12], voice: 'click', f: 520, d: .06, hard: .4, vel: .3 },
    { t: T1, voice: 'click', f: 900, d: .05, hard: .5, vel: .25, p: add(p1, [RM, 0, 0]), n: [-1, 0, 0], kind: 'cup' },
    // the teeth: every rim goes by at the same rate, one tooth every sixteenth of a second
    ...Array.from({ length: Math.floor((T1 - T0 + .6) * 16) }, (_, i) => ({ t: T0 - .4 + i / 16, voice: 'click', f: i % 2 ? 330 : 280, d: .018, hard: .25, vel: (i % 4 ? .035 : .07) * smooth(0, 8, i), kind: 'tower', pan: 0, echo: .3 })),
    ...[[T0, 'A2', .34], [T0, 'E3', .16], [T0 + 2, 'F2', .34], [T0 + 2, 'C3', .16], [T0 + 3.5, 'E2', .26], [T0 + 4.5, 'G2', .38], [T0 + 4.5, 'D3', .18], [T0 + 6.5, 'D#2', .40], [T0 + 6.5, 'A#2', .20], [T0 + 8, 'C3', .28], [T_IN, 'G2', .36], [T_IN, 'D3', .2]].map(([t, note, vel]) => ({ t, voice: 'bass', note, vel, kind: 'tower', echo: .5 })),
    ...[[T0 + 4.5, 'G2', .16], [T0 + 6.5, 'D#3', .18], [T0 + 8, 'G2', .16]].map(([t, note, vel]) => ({ t, voice: 'horns', note, vel, dur: 1.6, kind: 'tower', echo: .5 }))];
  const slow = beside(path, [0, 0, 0], .9), col = (dx, dy, dz, w = 1) => { const f = beside(path, [0, 0, 0], w); return t => [XC + dx, f(t)[1] + dy, ZC + dz]; };
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 12, 3.0, 1.2), aim: facing(out, 0, .4, -.6), fov: 42 }, { t: 2.35, eye: col(-7.5, 7.5, 16), aim: col(.2, -3.0, 0), fov: 46 }, { t: 3.9, eye: col(6.5, 7.0, 16.5), aim: col(0, -3.4, 0), fov: 48 }, { t: 5.4, eye: col(13, 3.0, 23), aim: col(0, -2.0, 0), fov: 48 },
    { t: 7.1, eye: col(11, 6.5, 19), aim: col(0, -4.0, 0, .8), fov: 48 }, { t: 8.8, eye: col(-5.5, 1.5, 19), aim: col(0, -1.0, 0, .8), fov: 47 }, { t: 10.2, eye: col(-9, -2.0, 23), aim: col(.5, .2, 0), fov: 48 }, { t: 11.5, eye: [8, 87.5, 55], aim: beside(path, [.8, -.4, 0], .6), fov: 45 },
    { t: 13.1, eye: facing(door, 12.5, -2.2, 1.0), aim: facing(door, 0, -.5, .1), fov: 42 }, { t: 14.1, eye: facing(door, 5.7, -.4, .25), aim: facing(door, 0), fov: 40 }, { t: P, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  const red = t => smooth(...RED, t);
  return { P, path, strikes, cam, doorA: out, doorB: door, W, cups, run, chute, T1, F1: railFrames(run), F2: railFrames(chute, .25, [2.4, norm([1, .5, .1])]), sub: 14, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(T_IN - 1.1, T_IN - .15, t)], climate: [[0, 'sea'], [1.6, 'sea'], [5.6, 'seabed'], [6.4, 'seabed'], [9.6, 'furnace'], [P, 'furnace']],
    look: t => ({ trail: .13 + .05 * red(t), heat: .16 * smooth(2.4, 3.2, t) + .5 * smooth(8.5, 13, t), shadow: 34, focus: add(slow(t), [0, -2, -2]), light: 2.2, glow: 1.25, shafts: 0, bloom: .10 }), bed: bedState(path, { air: t => .12 + .9 * red(t), extra: t => ({ water: .6 * (1 - red(t)), fire: .95 * red(t) }) }), wet: .26, sleepers: .015 };
}
export default { n: 6, title: 'The train of wheels', solve, tower: { from: 40, to: 235, worlds: [6, 7], omit: (q, side) => side > 0 && q.y > 100 && q.y < 176 },
  build({ metals, S, tex }){
    const G0 = new THREE.Group(), st = new Slots(), ups = [], R = rng(66), geos = {}, pos = t => S.path.at(t).p;
    // the wheels: luminous paint in the dark, red iron in the fire
    const lume = new THREE.Color(.12, 1, .62), ember = new THREE.Color(1, .16, .02);
    S.W.forEach((q, i) => { const hot = i > 5, big = q.N >= 32, g = new THREE.Group(), s = new Slots(), rim = q.r > 5 ? .75 : q.r > 3 ? .55 : .42, hub = Math.max(q.N < 16 ? .42 : .58, q.r * .15);
      s.add(hot ? 'iron' : 'wheel', geos[q.N] ||= wheelGeo(q.N, { w: .8, sp: q.N < 16 ? 0 : q.N > 40 ? 7 : 5, m: MOD, rim, hub })).add('gold', torus(hub * .8, .07, 32, 8), T4(0, 0, .42)).add('ruby', torus(hub * .5, .09, 28, 8), T4(0, 0, .48)).add('blued', cyl(hub * .38, 1.7, 20), T4(0, 0, -.2, Math.PI / 2)); if (big) s.add(hot ? 'copper' : 'gold', torus(q.r - .95, .07, 80, 7), T4(0, 0, .42));
      g.add(s.mesh(metals)); const lm = glowMat(0xffffff, 1), ring = new THREE.Mesh(torus(q.r - (q.N < 16 ? .62 : .60), .085, 96, 8), lm); ring.position.z = .43; ring.scale.z = .5; g.add(ring);
      // its cup: a half shell on the hub's side of the marble, and two fingers that close on it
      const c = new THREE.Group(), cs = new Slots(); cs.add('gold', new THREE.SphereGeometry(RM + .05, 28, 6, 0, Math.PI * 2, Math.PI * .80, Math.PI * .20)).add('gold', torus((RM + .05) * Math.sin(Math.PI * .2), .05, 32, 8), T4(0, -(RM + .05) * Math.cos(Math.PI * .2), 0, Math.PI / 2)).add('bronze', cyl(.13, .5, 12, .22), T4(0, -RM - .24, 0)).add('blued', cyl(.08, 1.1, 12), T4(0, -RM - .30, -.5, Math.PI / 2)); c.add(cs.mesh(metals)); c.position.set(0, q.r, 0);
      const fingers = [-1, 1].map(d => { const f = new THREE.Group(), fs = new Slots(); fs.add('blued', pipe([[0, 0, 0], [d * .10, .22, 0], [d * .05, .46, 0], [-d * .10, .64, 0]], .036, { n: 14, k: 7 })); f.add(fs.mesh(metals)); f.position.set(d * (RM + .06), -.12, 0); c.add(f); return [f, d]; });
      const face = new THREE.Group(); face.add(c); face.position.z = 0; g.add(face); g.position.set(...q.c); if (i % 2) g.children[0].rotation.z = Math.PI / q.N; g.children[0].position.z = ring.position.z = 0; g.children[0].position.z = -1.0; ring.position.z = -1.0 + .43; G0.add(g);
      const light = halo(tex, hot ? 0xff5a18 : 0x40ffb0, 1, q.r * 3.4); light.position.set(q.c[0], q.c[1], q.c[2] - .6); G0.add(light); 
      ups.push(t => { const a = -q.s * (t - q.t) * q.w; g.rotation.z = a; const u = t - q.t, a1 = u < 0 ? Math.exp(u * 6) * .25 : (u < q.T ? 1 : Math.exp(-(u - q.T) * 1.1)) * (1 + .9 * Math.exp(-u * 5)); const col = hot ? ember : lume; lm.color.copy(col).multiplyScalar((hot ? .45 : .30) + (hot ? 6 : 2.6) * a1); light.material.color.copy(col).multiplyScalar(.30 * a1); const o = u < -.02 ? 1 : u < q.T - .05 ? 1 - smooth(-.02, .05, u) : smooth(q.T - .05, q.T, u); for (const [f, d] of fingers) f.rotation.z = -d * o * 1.15; }); });
    // the mast behind them, the arbors, the stays
    const yT = Y0 + 1.6, yB = S.W[12].c[1] - S.W[12].r - .5, zm = ZC - 2.5; for (const d of [-.85, .85]) st.add('bronze', rod([XC + d, yB, zm], [XC + d, yT, zm], .20)); for (let y = yB, k = 0; y + 1.7 < yT; y += 1.7, k++) st.add('bronze', rod([XC + (k % 2 ? -.85 : .85), y, zm], [XC + (k % 2 ? .85 : -.85), y + 1.7, zm], .08)); st.add('gold', ball(.34, 18), T4(XC - .85, yT, zm)).add('gold', ball(.34, 18), T4(XC + .85, yT, zm));
    S.W.forEach(q => { st.add('steel', cyl(.15, 2.0, 14), T4(q.c[0], q.c[1], ZC - 2.1, Math.PI / 2)).add('brass', box(2.4, .5, .4), T4(q.c[0], q.c[1], zm)).add('gold', torus(.34, .07, 24, 8), T4(q.c[0], q.c[1], zm + .24)); }); for (const y of [174, 158, 142, 126, 109]){ const b = [XC, y, zm - .2]; cock(st, [XC * .3, y - 2, 12], b, { deep: 6, slot: y > 130 ? 'verdigris' : 'iron' }); }
    // the way in to the first cup; the chute
    st.merge(railGeo(S.F1, { slot: 'copper', tie: 'verdigris', open: true })); { const f = S.F1[Math.round(S.F1.length * .55)], p = add(f.p, mul(f.U, -.9)), L = Math.hypot(p[0], p[2]); cock(st, [p[0] * 21 / L, p[1] - 2, p[2] * 21 / L], p, { deep: 4, slot: 'verdigris' }); }
    st.merge(railGeo(S.F2, { slot: 'iron', tie: 'iron', open: true, rod: .11 })); const trough = glowMat(0xff5a10, 3); { const pts = S.F2.filter((f, i) => i % 2 === 0 && f.s > 4.2).map(f => add(f.p, mul(f.U, -.72))); G0.add(new THREE.Mesh(pipe(pts, .085, { n: 160, k: 8 }), trough)); } { const f = S.F2[Math.round(S.F2.length * .60)], p = add(f.p, mul(f.U, -1.0)), L = Math.hypot(p[0], p[2]); cock(st, [p[0] * 24.6 / L, p[1] - 3, p[2] * 24.6 / L], p, { deep: 4, slot: 'iron' }); }
    G0.add(st.mesh(metals));
    const fl = []; S.F2.forEach((f, i) => { if (i % 3 || f.s < 4 || f.s > S.chute.L - 2.4) return; const tt = S.T1 + (S.chute.t1 - S.chute.t0) * i / S.F2.length; fl.push({ p: add(f.p, mul(f.U, -.75)), w: 1.1 + R() * .9, h: 1.4 + R() * 2.0, on: tt - .25 + R() * .1 }); }); G0.add(makeFlames(fl, { k: .55 }).mesh);
    const sp = []; for (let i = 0; i < 520; i++){ const u = R(), t = S.T1 + u * (S.chute.t1 - S.chute.t0), a = S.path.at(t); sp.push({ t, p: add(a.p, [0, -RM, 0]), v: add(mul(a.v, .25 + .35 * R()), [(R() - .5) * 5, 1 + R() * 5, (R() - .5) * 5]), r: .014 + R() * .02, life: .35 + R() * .8 }); } for (const q of S.cups.slice(6)) for (let k = 0; k < 46; k++) sp.push({ t: q.t + R() * .03, p: q.p, v: [q.s * (2 + R() * 7), (R() - .3) * 6, (R() - .2) * 6], r: .014 + R() * .02, life: .3 + R() * .7 }); G0.add(makeSparks(sp).mesh);
    // the water above: light, jellies, kelp, air; the rock and the fire below
    const wet = new THREE.Group(), dry = new THREE.Group(); G0.add(wet, dry); ups.push(t => { wet.visible = t < 9.8; dry.visible = t > 3.4; });
    const sh = makeShafts([[-14, 34, 3, 52], [-8, 46, 2.4, 60], [6, 40, 3.6, 66], [12, 30, 2.6, 60], [20, 38, 4, 56], [-22, 30, 4, 54], [28, 30, 5, 50], [2, 26, 2.6, 58]], { k: .5, color: [.09, .42, .46], top: SEA }); wet.add(sh.mesh);
    const eyes = Array.from({ length: 70 }, (_, i) => [S.cam(i / 69 * S.P).eye, pos(i / 69 * S.P)]), clear = (p, d, e) => eyes.every(([a, b]) => { const q = sub(b, a), u = clamp(dot(sub(p, a), q) / dot(q, q)); return len(sub(p, a)) > d && len(sub(p, add(a, mul(q, u)))) > e; });
    const HUE = [[.2, .85, 1], [1, .28, .6], [.4, .45, 1.1], [.2, .95, .8]], jl = []; for (let i = 0; i < 60 && jl.length < 17; i++){ const p = [XC + (R() - .5) * 60, 186 - R() * 58, 20 + R() * 26], r = .9 + R() * 1.6; if (clear(p, 8 + r * 2, 4 + r * 1.6)) jl.push({ p, r, hue: HUE[i % 4], ph: R() }); } wet.add(makeJellies(jl).group);
    const kp = []; for (let i = 0; i < 24; i++){ const s = i % 2 ? 1 : -1, p = [XC + s * (24 + R() * 16), 136, 2 + R() * 38]; kp.push([...p, 40 + R() * 18]); } wet.add(makeKelp(kp.filter(k => [140, 160, 180].every(y => clear([k[0], y, k[2]], 10, 5)))).mesh);
    const air = []; for (let i = 0; i < 520; i++){ const t = 1.2 + R() * 5, p = pos(t); air.push({ t, p: [p[0] + (R() - .5) * .9, p[1] + (R() - .5) * .9, p[2] + (R() - .5) * .9], r: .02 + R() * R() * .10, life: 1 + R() * 1.5 }); } for (let i = 0; i < 700; i++) air.push({ t: 4.2 + R() * 1.6, p: [XC + (R() - .5) * 44, 104 + R() * 34, 14 + R() * 32], r: .04 + R() * R() * .32, life: 1.4 + R() * 1.2 }); wet.add(makeBubbles(air).mesh);
    // the trench: two walls and a back, coral above, fire in the cracks below
    const wx = (s, y, z) => { const v = (150 - y) / 104, u = clamp((z + 44) / 46); return XC + s * (25 + 26 * Math.pow(clamp(1 - v), 2.6) - 3 * Math.sin(v * 9 + s) + (s > 0 ? 26 : 4) * smooth(.30, .58, v)) * Math.sin(u * Math.PI / 2); };
    const wallAt = s => Array.from({ length: 100 }, (_, i) => { const y = 150 - 104 * i / 99; return Array.from({ length: 120 }, (_, j) => { const z = -44 + 120 * j / 119; return [wx(s, y, z), y, z]; }); });
    const L = makeRock(wallAt(-1), { rough: 2.6, seed: 40 }), Q = makeRock(wallAt(1), { rough: 2.6 }); dry.add(L.mesh, Q.mesh); ups.push(t => { const p = pos(t); L.lamp.value.set(...p, 70); Q.lamp.value.set(...p, 70); });
    const sm = []; for (let i = 0; i < 26; i++){ const s = i % 2 ? 1 : -1; sm.push({ p: [XC + s * (13 + R() * 9), 62 + R() * 20, 8 + R() * 26], r: 4 + R() * 4, v: 5 + R() * 4 }); } const smoke = makeSmoke(sm, { h: 74, k: .55 }); dry.add(smoke.mesh);
    const fires = []; for (let i = 0; i < 90; i++){ const s = i % 2 ? 1 : -1, y = 60 + R() * 46, z = 2 + R() * 44; fires.push({ p: [wx(s, y, z) - s * 1.5, y, z], w: 2 + R() * 3, h: 5 + R() * 8 }); } dry.add(makeFlames(fires.filter(f => clear(add(f.p, [0, 4, 0]), 16, 8)), { k: .20 }).mesh);
    const lamps = [new THREE.PointLight(0x46ffc0, 0, 40, 2), new THREE.PointLight(0xff5a18, 0, 60, 2)]; lamps.forEach(l => G0.add(l)); ups.push(t => { const p = pos(t); lamps[0].position.set(XC, p[1] - 1, ZC + 4); lamps[1].position.set(XC + 3, p[1] - 12, ZC + 10); const r = smooth(...RED, t); lamps[0].intensity = 130 * smooth(1.8, 3, t) * (1 - r); lamps[1].intensity = 900 * r; });
    return { group: G0, update(t){ ups.forEach(f => f(t)); } };
  } };
