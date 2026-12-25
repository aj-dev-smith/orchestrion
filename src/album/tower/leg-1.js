/* ============================================================
   LEG 1, CLOCK → SKY GARDEN: THE PENDULUM. Sunrise, 16 s, D → E.
   Out of the clock into blue cold, down six chime bars hung with icicles (every bar shakes its own off; the longer the
   note, the higher the hop), and into the cradle of the clock's great pendulum at the very moment it hangs still at the
   end of its swing. One half swing, exactly four seconds (L solved from the elliptic integral, not the small-angle
   rule), carries it through open air over the cloud tops. At the far end, still again, the cradle opens and it simply
   drops. The latch sounds B, the 6 of D and the 5 of E: the tune answers a tone higher on the glasshouse's own ribs.
   ============================================================ */
import * as THREE from 'three';
import { G, RM, BEAT, arc, fall, swing, hops, penLength, penAngle, makePath, tune, camera, add, sub, mul, len, lerp, smooth, facing, beside, into, outOfDoor, midiOf, polar } from './path.js';
import { WORLDS, doorIn, doorOut } from './plan.js';
import { Slots, T4, basis, struckBar, barLen, truss, cock, torus, lathe, cyl, pipe, ball, box, cut, bar } from './kit.js';
import { rng } from './tower.js';

const P = 16, T_SW = 5.5, HALF = 4, A = 56 * Math.PI / 180, L = penLength(HALF, A), X = Math.sin(A) * L, Y0 = 542, Z = 35, PIVOT = [0, Y0 + Math.cos(A) * L, Z];
function solve(){
  const out = { ...doorOut(1), which: 'out' }, door = { ...doorIn(2), which: 'in' }, D = tune('D4', 1.5), E = tune('E4', T_SW + HALF), T_IN = 13.62;
  const leave = outOfDoor(out, .62, [5.2, -1.2, 1.4], D[0].t - .62), a0 = leave.at(D[0].t).p, cup = [-X, Y0, Z], off = [X, Y0, Z];
  const H1 = [a0, [-25.2, 558.0, 21.6], [-26.6, 557.1, 23.0], [-28.6, 554.6, 26.0], [-28.6, 551.6, 29.6], [-21.6, 544.6, 34.0]].map((p, i) => ({ t: D[i].t, p, note: D[i].note })), last = arc(D[5].t, H1[5].p, cup, T_SW - D[5].t);
  const a = hops(H1, { vIn: leave.at(D[0].t).v, vOut: last.v0 }), ride = swing(T_SW, { pivot: PIVOT, dir: [-1, 0, 0], L, a: A, T: HALF }), drop = fall(E[0].t, off, [0, 0, 0], E[1].t - E[0].t), b0 = drop.at(E[1].t).p;
  const lip = into(door, T_IN, { side: 4.4, up: 3.0, out: 6.2, T: T_IN - E[5].t }), H2 = [b0, [X + 1.3, 537.2, 34.0], [X + 3.0, 535.5, 32.4], [X + 3.9, 533.8, 30.2], lip.A].map((p, i) => ({ t: E[i + 1].t, p, note: E[i + 1].note })), b = hops(H2, { vIn: drop.at(E[1].t).v, vOut: lip.v0 });
  const path = makePath([leave, ...a.pieces, last, ride, drop, ...b.pieces, lip], P), hit = (q, voice, vel, x = {}) => ({ t: q.t, note: q.note, voice, vel, n: q.n, p: q.c, c: q.c, ...x }), V = [.74, .8, .68, .7, .84, .7];
  const bars = [...a.bars.map((q, i) => ({ ...hit(q, 'vibes', V[i]), ice: true })), ...b.bars.map((q, i) => ({ ...hit(q, 'vibes', V[i + 1]), ice: false }))];
  const strikes = [...bars, ...bars.map(s => ({ ...s, voice: s.ice ? 'handbells' : 'harp', vel: s.vel * (s.ice ? .42 : .55) })),
    { t: T_SW, voice: 'click', f: 1500, d: .09, hard: .4, vel: .42, p: add(cup, [0, -RM, 0]), n: [0, 1, 0], kind: 'cup' }, { t: T_SW, voice: 'bells', note: 'D4', vel: .34, p: cup, kind: 'tower' }, { t: T_SW, voice: 'bells', note: 'A3', vel: .22, p: cup, kind: 'tower' },
    { t: E[0].t, voice: 'click', f: 1900, d: .06, hard: .5, vel: .32, p: off, kind: 'rest' }, { t: E[0].t, note: E[0].note, voice: 'vibes', vel: .8, p: off, kind: 'rest' }, { t: E[0].t, note: E[0].note, voice: 'handbells', vel: .5, p: off, kind: 'rest' },
    ...[[1.5, 'D3', .3], [1.5, 'A3', .16], [3.5, 'B2', .3], [3.5, 'F#3', .16], [7.5, 'G2', .26], [7.5, 'B3', .14], [9.5, 'E3', .3], [9.5, 'B3', .18], [11.5, 'C#3', .3], [11.5, 'G#3', .16], [13.5, 'A2', .24], [13.5, 'E3', .14]].map(([t, note, vel]) => ({ t, voice: 'bells', note, vel, kind: 'tower', echo: .6 }))];
  const shake = []; for (const q of bars.filter(q => q.ice)) for (let k = 0; k < 4; k++) shake.push({ t: q.t + .05 + k * .06 + (q.t * 7 % 1) * .03, voice: 'click', f: 3900 + (k * 977 + q.t * 531) % 2300, d: .035, hard: .8, vel: .035, p: q.p, kind: 'ice', echo: .6 }); strikes.push(...shake);
  const near = beside(path, [0, 0, 0], .45), wide = [2, 549, 104];
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 11.5, -3.6, .6), aim: facing(out, 0, -.6, -.4), fov: 41 }, { t: 2.3, eye: t => add(near(t), [-9.5, 3.2, 14.5]), aim: beside(path, [1.2, -1.4, -.5], .6), fov: 42 }, { t: 3.7, eye: t => add(near(t), [-7, 2.6, 15.5]), aim: beside(path, [2.0, -1.2, 0], .7), fov: 42 },
    { t: 5.2, eye: t => add(near(t), [-3, 2.4, 19]), aim: t => add(near(t), [2.5, 1.5, -2]), fov: 43 }, { t: 7.0, eye: wide, aim: [-1, 546.5, 20], fov: 40 }, { t: 8.0, eye: [6, 548, 97], aim: [2, 545.5, 20], fov: 40 }, { t: 9.6, eye: t => add(near(t), [-4.5, 2.2, 22]), aim: t => add(near(t), [.5, 0, -1]), fov: 42 },
    { t: 11.0, eye: t => add(near(t), [9.5, 2.0, 13.5]), aim: beside(path, [-.3, -.8, 0], .6), fov: 42 }, { t: 12.6, eye: t => add(near(t), [9.5, .4, 11.5]), aim: beside(path, [-1.5, -1.2, -1], .6), fov: 42 }, { t: 14.1, eye: facing(door, 11.5, 1.6, 1.2), aim: facing(door, 0), fov: 41 }, { t: 15.2, eye: facing(door, 5.4, .3, .2), aim: facing(door, 0), fov: 40 }, { t: 16, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  return { P, path, strikes, cam, bars, doorA: out, doorB: door, ride, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(12.5, 13.5, t)], climate: [[0, 'sunrise'], [5, 'sunrise'], [16, 'morning']], look: t => ({ trail: .10, shadow: 40, shafts: .26, focus: add(near(t), [0, -2, -4]) }), wet: .2 };
}
export default { n: 1, title: 'The pendulum', solve, tower: { from: 400, to: 640, worlds: [1, 2] },
  build({ metals, S }){
    const G0 = new THREE.Group(), st = new Slots(), R = rng(11), ups = [];
    // the bars, their arms, their ice
    const ice = new THREE.ConeGeometry(.5, 1, 7).toNonIndexed(); ice.rotateX(Math.PI).translate(0, -.5, 0); ice.computeVertexNormals(); const bits = [], feet = [[], []];
    S.bars.forEach((q, i) => { const along = q.ice ? [q.p[2], 0, -q.p[0] + 6] : [-.8, 0, .6], b = struckBar(metals, q, { L: barLen(midiOf(q.note), 5.0), w: 1.25, d: .34, along, slot: q.ice ? 'steel' : 'brass', trim: q.ice ? 'blued' : 'verdigris' }); G0.add(b.group); ups.push(b.update);
      feet[+!q.ice].push(add(b.foot, [0, -.25, 0]));
      if (q.ice) for (let k = 0; k < 11; k++){ const L = barLen(midiOf(q.note), 5.0), x = (R() - .5) * L * .94, z = (R() - .5) * .9, p = new THREE.Vector3(x, z, -.36).applyMatrix4(b.B); bits.push({ p, t: q.t + .02 + R() * .13, h: .5 + R() * 1.5, w: .16 + R() * .13, v: [(R() - .5) * 1.4, 0, (R() - .5) * 1.4], s: (R() - .5) * 5, a: R() * 6 }); } });
    const [f0, f1] = feet, ext = (a, b, k) => add(a, mul(sub(a, b), k)); truss(st, [ext(f0[0], f0[1], .5), ...f0, ext(f0[5], f0[4], .10)], { h: .8 }); truss(st, [ext(f1[0], f1[1], .8), ...f1], { h: .7, slot: 'verdigris' });
    const wall = (p, r, y) => { const q = Math.hypot(p[0], p[2]); return [p[0] * r / q, y, p[2] * r / q]; }; for (const i of [0, 3]) cock(st, wall(f0[i], i ? 12 : 16.5, f0[i][1] - (i ? 3 : -1)), add(f0[i], [0, -.8, 0]), { deep: 5 }); cock(st, wall(f0[5], 12, f0[5][1] - 1), add(f0[5], [0, -.8, 0]), { deep: 5 }); cock(st, wall(f1[2], 21.5, f1[2][1] - 1.5), add(f1[2], [0, -.7, 0]), { deep: 3.0, slot: 'verdigris' });
    const im = new THREE.InstancedMesh(ice, metals.ice, bits.length); im.frustumCulled = false; G0.add(im); const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    ups.push(t => { bits.forEach((b, i) => { const u = Math.max(0, t - b.t); v.set(b.p.x + b.v[0] * u, b.p.y - G * u * u / 2, b.p.z + b.v[2] * u); q0.setFromEuler(e.set(b.s * u, b.a, b.s * .6 * u)); M.compose(v, q0, s.set(b.w, b.h, b.w)); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; });
    // the pendulum: a gridiron of five rods, a cradle between them, a lens of brass, under a cock as long as a nave
    const pen = new THREE.Group(), pb = new Slots(); for (const z of [-1.0, -.62, .62, 1.0]) pb.add(Math.abs(z) > .8 ? 'steel' : 'brass', cyl(.12, L - 5, 14), T4(0, -(L - 5) / 2 + .5, z)); for (const y of [2, L * .35, L * .62]) pb.add('brass', bar(2.7, .5, .3, { bevel: .06 }), T4(0, -y, 0, 0, Math.PI / 2, 0)).add('blued', ball(.17, 12), T4(.2, -y, 1.0)).add('blued', ball(.17, 12), T4(.2, -y, -1.0));
    const lens = [[0, -.95], [1.2, -.86], [2.0, -.58], [2.5, -.2], [2.62, 0], [2.5, .2], [2.0, .58], [1.2, .86], [0, .95]]; pb.add('gold', lathe(lens.map(p => [Math.max(p[0], .001), p[1]]), 72), T4(0, -L + 3.9, 0, Math.PI / 2)).add('brass', torus(2.62, .12, 80, 8), T4(0, -L + 3.9, 0)).add('blued', torus(1.5, .07, 64, 8), T4(0, -L + 3.9, .80)).add('steel', cyl(.2, 1.0, 14), T4(0, -L + 1.05, 0)).add('gold', lathe([[0, .55], [.3, .5], [.42, .2], [.5, -.05], [.46, -.05], [.3, .1], [0, .2]], 28), T4(0, -L + .5, 0)).add('blued', torus(.95, .06, 48, 8), T4(0, -L + 3.9, .93)); pen.add(pb.mesh(metals));
    const jaw = [-1, 1].map(q => { const g = new THREE.Group(), j = new Slots(); j.add('gold', new THREE.SphereGeometry(RM + .10, 32, 12, 0, Math.PI, Math.PI * .42, Math.PI * .58).toNonIndexed(), T4(0, 0, 0, 0, q > 0 ? 0 : Math.PI, 0)).add('gold', new THREE.SphereGeometry(RM + .03, 32, 12, 0, Math.PI, Math.PI * .42, Math.PI * .58).toNonIndexed().scale(-1, 1, 1), T4(0, 0, 0, 0, q > 0 ? 0 : Math.PI, 0)).add('blued', cyl(.06, .5, 10), T4(0, -.1, q * .62, Math.PI / 2)); g.add(j.mesh(metals)); g.position.y = -L; pen.add(g); return [g, q]; });
    pen.position.set(...PIVOT); G0.add(pen);
    const ck = new THREE.Shape(); ck.moveTo(0, 1.8); ck.quadraticCurveTo(-10, 2.4, -20, 7.5); ck.lineTo(-20, 1); ck.quadraticCurveTo(-12, -.6, -4.5, -1.1); ck.absarc(0, 0, 1.8, -2.2, Math.PI / 2, false); const ho = new THREE.Path(); ho.moveTo(-5.5, .5); ho.quadraticCurveTo(-11, 1.0, -17.5, 4.2); ho.lineTo(-17.5, 1.9); ho.quadraticCurveTo(-11, .3, -5.5, .5); ck.holes.push(ho);
    for (const x of [-1.7, 1.7]) st.add('plate', cut(ck, .7, .12, 2, 16), T4(PIVOT[0] + x, PIVOT[1], PIVOT[2], 0, -Math.PI / 2, 0)); st.add('steel', cyl(.45, 5.2, 20), T4(...PIVOT, 0, 0, Math.PI / 2)).add('ruby', torus(.8, .28, 32, 12), T4(PIVOT[0] + 2.1, PIVOT[1], PIVOT[2], 0, Math.PI / 2, 0)).add('ruby', torus(.8, .28, 32, 12), T4(PIVOT[0] - 2.1, PIVOT[1], PIVOT[2], 0, Math.PI / 2, 0)).add('gold', torus(1.25, .14, 40, 8), T4(PIVOT[0] + 2.1, PIVOT[1], PIVOT[2], 0, Math.PI / 2, 0)).add('gold', torus(1.25, .14, 40, 8), T4(PIVOT[0] - 2.1, PIVOT[1], PIVOT[2], 0, Math.PI / 2, 0));
    // the two catches that hold it at the ends of its swing
    const c2 = [-1].map(q => { const g = new THREE.Group(), j = new Slots(), end = [q * Math.sin(A) * (L + .9), PIVOT[1] - Math.cos(A) * (L + .9), Z]; j.add('blued', pipe([[0, 0, 0], [q * .9, .5, 0], [q * 1.0, 1.1, 0], [q * .2, 1.3, 0]], .13, { n: 16, k: 8 })).add('gold', ball(.26, 14)); g.add(j.mesh(metals)); g.position.set(end[0] + q * .7, end[1] - .5, end[2]); G0.add(g); cock(st, [q * 12.5, end[1] - 3, 17.5], [end[0] + q * .7, end[1] - .8, end[2]], { deep: 4 }); return [g, q]; });
    G0.add(st.mesh(metals));
    return { group: G0, update(t){ ups.forEach(f => f(t)); const u = Math.max(0, t - T_SW);   // (empty, it swings back)
      pen.rotation.z = -penAngle(u, L, A); const o = smooth(T_SW + HALF, T_SW + HALF + .12, t) + (1 - smooth(T_SW - .5, T_SW - .06, t)) * .7; for (const [g, q] of jaw){ g.position.z = q * o * .55; } for (const [g, q] of c2) g.rotation.z = q * -.9 * (q < 0 ? smooth(T_SW, T_SW + .16, t) : 1 - smooth(T_SW + HALF - .16, T_SW + HALF, t)); } };
  } };
