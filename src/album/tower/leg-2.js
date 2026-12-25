/* ============================================================
   LEG 2, SKY GARDEN → HIVE: THE LEAP. Morning to noon, 15.2 s, E → a minor.
   The widest gap in the tower. The marble runs the garden's rain gutter past six hanging tubes, comes to the lip, and
   there is no more rail. Four seconds of nothing but gravity (100 u down): past the flock, down the face of the cumulus,
   into pearl white where a round rainbow stands about it, and out through the floor of the cloud into hot amber noon.
   It meets a rail exactly along its own line of flight, on the downbeat; copper shoes take the speed, and wax-muted
   tines answer in a minor. The last note in E, G sharp, is the leading note of the new key.
   ============================================================ */
import * as THREE from 'three';
import { RM, BEAT, fall, rail, railFrames, through, makePath, tune, camera, add, sub, mul, len, norm, cross, smooth, clamp, lerp, facing, beside, into, outOfDoor, midiOf, polar } from './path.js';
import { doorIn, doorOut, LOW_SEA } from './plan.js';
import { Slots, T4, basis, railGeo, struckBar, barLen, truss, cock, torus, lathe, cyl, pipe, ball, rod } from './kit.js';
import { makeBirds } from './birds.js';

const P = 15.2, T1 = 1.4, LIP = T1 + 7 * BEAT, FLY = 4, LAND = LIP + FLY, T_IN = LAND + 4;
/** where on a rail's frames the marble is at t */
const frameAt = (F, R, t) => { const s = R.s(t); return F.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a); };
function solve(){
  const out = { ...doorOut(2), which: 'out' }, door = { ...doorIn(3), which: 'in' }, leave = outOfDoor(out, .55, [6.2, -1.6, .6], .42), a = leave.at(.97);
  const lip = [8, 506.6, 43.5], vL = [9.4, 2.6, -1.6], run = rail(.97, through([a.p, [-15.0, 514.9, 34.2], [-15.8, 512.9, 39.0], [-11.6, 509.6, 43.6], [-3.8, 506.6, 45.2], [3.2, 505.7, 44.5], lip], { t0: a.v, t1: vL }), { v0: len(a.v), T: LIP - .97, v1: len(vL), brake: [0, 1], tail: .35 });
  const fly = fall(LIP, lip, vL, FLY), b = fly.at(LAND), enter = into(door, T_IN, { side: 4.6, up: 2.4, out: 3.4, T: .46 }), ax = [38, 0, 34], pts = [b.p, add(b.p, mul(b.v, .10)), add(add(b.p, mul(b.v, .20)), [-.25, 0, .25])];
  for (let i = 0; i <= 10; i++){ const u = i / 10, f = (62 - 430 * u) * Math.PI / 180; pts.push([ax[0] + Math.sin(f) * lerp(11.2, 7.6, smooth(0, .5, u)), 378.4 - 13.6 * Math.pow(u, .95), ax[2] + Math.cos(f) * lerp(9.4, 7.6, smooth(0, .5, u))]); }
  pts.push(add(enter.A, mul(enter.v0, -.2)), enter.A); const wind = rail(LAND, through(pts, { t0: b.v, t1: enter.v0 }), { v0: len(b.v), T: enter.t0 - LAND, v1: len(enter.v0), brake: [.04, 1], tail: .25, shape: u => .10 + .9 * Math.exp(-u * 9) });
  const path = makePath([leave, run, fly, wind, enter], P), F1 = railFrames(run), F2 = railFrames(wind, .25, [17, norm([-.88, .28, .38])]);
  const E = tune('E4', T1), M = tune('A3', LAND, { minor: true }), V = [.74, .82, .72, .7, .84, .74];
  const beatOn = (R, F, q, i, voice, side) => { const p = path.at(q.t).p, f = frameAt(F, R, Math.min(q.t, R.t1 - .01)), S = norm([f.S[0], 0, f.S[2]]), n = mul(S, side); return { ...q, voice, vel: V[i], c: add(p, mul(n, RM)), p: add(p, mul(n, RM)), n: mul(n, -1), T: f.T }; };
  const tubes = E.map((q, i) => beatOn(run, F1, q, i, 'chimes', i === 5 ? -1 : 1)), tines = M.map((q, i) => beatOn(wind, F2, q, i, 'kalimba', -1));
  const strikes = [...tubes, ...tubes.map(q => ({ ...q, voice: 'handbells', vel: q.vel * .34 })), ...tines, ...tines.map(q => ({ ...q, voice: 'marimba', vel: q.vel * .5 })),
    ...[[1.4, 'E3', .3], [1.4, 'B3', .16], [3.4, 'C#3', .3], [3.4, 'G#3', .16], [LAND, 'A2', .32], [LAND, 'E3', .16], [LAND + 2, 'F2', .24], [LAND + 2, 'C3', .14], [LAND + 4, 'A2', .24], [LAND + 4, 'E3', .16]].map(([t, note, vel]) => ({ t, voice: t < 5 ? 'bells' : 'bass', note, vel, kind: 'tower', echo: .5 }))];
  const near = beside(path, [0, 0, 0], .4), at = t => path.at(t).p, on = d => t => add(at(t), d), blend = (d, w = .4) => t => add(beside(path, [0, 0, 0], w)(t), d);
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 12, 3.4, 1.0), aim: facing(out, 0, .4, -.6), fov: 41 }, { t: 2.4, eye: t => add(near(t), [-8, 3.8, 13]), aim: blend([1.4, -.6, 0]), fov: 43 }, { t: 3.9, eye: t => add(near(t), [-13, 3.4, 10.5]), aim: blend([3.0, -.8, 0]), fov: 44 },
    { t: 5.0, eye: on([-9, 5.2, 9.5]), aim: on([4, -5, -1.5]), fov: 48 }, { t: 6.2, eye: on([10.4, 10.0, -1.9]), aim: on([0, -.3, 0]), fov: 46 }, { t: 7.2, eye: on([6.0, 11.5, 9.0]), aim: on([-1, -3, 0]), fov: 50 }, { t: 8.3, eye: on([-15, 15, 25]), aim: on([-4, -9, -4]), fov: 52 },
    { t: 9.6, eye: [52, 381, 58], aim: beside(path, [-1, -.6, 0], .7), fov: 50 }, { t: 11.3, eye: [45, 370.5, 54], aim: beside(path, [-1.5, .4, 0], .9), fov: 46 }, { t: 12.9, eye: facing(door, 17, -5, 3.4), aim: facing(door, 1, 1.2, .2), fov: 42 }, { t: 14.3, eye: facing(door, 5.8, -.4, .3), aim: facing(door, 0), fov: 40 }, { t: P, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  return { P, path, strikes, cam, doorA: out, doorB: door, run, wind, F1, F2, tubes, tines, deck: [430, 548], lowSea: LOW_SEA, sub: 14, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(T_IN - 1.1, T_IN - .15, t)], climate: [[0, 'morning'], [3, 'highmorning'], [6.6, 'highmorning'], [8.6, 'noon'], [P, 'noon']],
    look: t => ({ trail: lerp(.10, .16, smooth(5, 7, t)) + .14 * smooth(LAND - .2, LAND + .5, t) * (1 - smooth(LAND + 2.6, LAND + 3.4, t)), light: 1 + 3 * smooth(LAND - .2, LAND + .4, t) * (1 - smooth(LAND + 3, LAND + 4, t)), heat: .35 * smooth(LAND, LAND + .8, t) * (1 - smooth(LAND + 2.5, LAND + 4, t)), shadow: t < LAND ? 42 : 48, focus: add(near(t), [-4, -2, -8]), glow: 1 + .5 * smooth(5.6, 6.2, t) * (1 - smooth(7.6, 8.4, t)) + 1.6 * smooth(LAND - .3, LAND + .5, t) * (1 - smooth(LAND + 3, LAND + 4, t)) }), wet: .2, sleepers: .05 };
}
export default { n: 2, title: 'The leap', solve, tower: { from: 270, to: 600, worlds: [1, 2, 3] },
  build({ metals, S }){
    const G0 = new THREE.Group(), st = new Slots(), ups = [], wall = (p, r, y) => { const q = Math.hypot(p[0], p[2]); return [p[0] * r / q, y, p[2] * r / q]; };
    st.merge(railGeo(S.F1, { slot: 'copper', tie: 'verdigris' })); st.merge(railGeo(S.F2, { shod: [.06, 1], slot: 'copper', tie: 'bronze', open: true }));
    // the gutter hangs from the garden on two cocks; the winding stands on a mast of its own, stayed to the hive
    const foot = (F, u) => { const f = F[Math.round(u * (F.length - 1))]; return add(f.p, mul(f.U, -1.0)); }; for (const u of [.30, .66]) { const p = foot(S.F1, u); cock(st, wall(p, 20.5, p[1] - 2), p, { deep: 5, slot: 'verdigris' }); }
    const lipF = S.F1[S.F1.length - 1]; st.add('gold', torus(.62, .10, 32, 8), basis(lipF.p, lipF.T));
    const mx = 38, mz = 34; st.add('bronze', cyl(.55, 40, 18, .40), T4(mx, 361, mz)).add('gold', lathe([[.9, 0], [.5, .6], [.7, 1.2], [.2, 2.2], [0, 3]], 20), T4(mx, 381, mz)); for (const y of [348, 362, 376]) st.add('brass', torus(.62, .16, 32, 8), T4(mx, y, mz, Math.PI / 2)); for (const y of [346, 361]) cock(st, wall([mx, 0, mz], 19, y - 3), [mx, y, mz], { deep: 6 });
    for (let i = 60; i < S.F2.length - 20; i += 17){ const f = S.F2[i], p = add(f.p, mul(f.U, -.86)); if (p[1] > 379.5) continue; st.add('brass', rod(p, [mx, p[1] - 1.2, mz], .10)); }
    // six tubes, hung so that each one's side is where the marble's is on its beat
    S.tubes.forEach((q, i) => { const g = new THREE.Group(), L = 5.4 * Math.pow(2, (71 - midiOf(q.note)) / 24), t = new Slots(), out = mul(q.n, -1), hub = add(q.p, add(mul(out, .36), [0, L * .5, 0])); t.add('steel', cyl(.36, L, 28), T4(0, -L / 2, 0)).add('brass', cyl(.42, .5, 28), T4(0, -.25, 0)).add('brass', torus(.36, .05, 28, 8), T4(0, -L, 0, Math.PI / 2)).add('blued', cyl(.05, 1.0, 8), T4(0, .4, 0)); g.add(t.mesh(metals)); g.position.set(...hub); G0.add(g);
      const top = add(hub, [0, .9, 0]), f = add(q.p, add(mul(out, 1.5), [0, -1.1, 0])); st.add('verdigris', pipe([add(q.p, add(mul(out, -.4), [0, -1.0, 0])), f, add(q.p, add(mul(out, 1.7), [0, L * .3, 0])), add(top, add(mul(out, 1.0), [0, .5, 0])), add(top, [0, .4, 0]), top], .11, { n: 36, k: 8 })); const ax = new THREE.Vector3(out[2], 0, -out[0]); ups.push(t => { const u = t - q.t; g.quaternion.setFromAxisAngle(ax, u > 0 ? -.20 * Math.exp(-u * .8) * Math.sin(u * 3.6) : 0); }); });
    // six wax-muted tines beside the winding
    S.tines.forEach(q => { const b = struckBar(metals, q, { L: barLen(midiOf(q.note), 3.6), w: .85, d: .22, along: [0, 1, 0], slot: 'gold', trim: 'bronze', amp: .26 }); G0.add(b.group); ups.push(b.update); const f = add(q.p, mul(q.n, -.7)); st.add('bronze', pipe([f, add(f, add(mul(q.n, -.5), [0, -.8, 0])), add(f, add(mul(q.n, .3), [0, -1.7, 0]))], .09, { n: 12, k: 7 })); });
    G0.add(st.mesh(metals));
    // the flock crosses under the lip, and opens
    const fl = makeBirds(46, (i, t, r) => { const v = [-5.2, .5, -2.4], c = [23, 492, 43], u = t - LIP - 1.25, o = [(r[0] - .5) * 20, (r[1] - .5) * 9, (r[2] - .5) * 20], p = [c[0] + v[0] * u + o[0], c[1] + v[1] * u + o[1] + Math.sin(t * 1.3 + r[3] * 6) * .6, c[2] + v[2] * u + o[2]], m = [20.8, 0, 43], dx = p[0] - m[0], dz = p[2] - m[2], d = Math.hypot(dx, dz) || 1, k = 6.5 * smooth(-1.1, .1, u) * Math.exp(-d * d / 60), q = 5.5 * (smooth(-1.1, .1, u) - smooth(.4, 2.4, u)) * Math.exp(-d * d / 60); return { p: [p[0] + dx / d * k, p[1], p[2] + dz / d * k], v: [v[0] + dx / d * q, v[1], v[2] + dz / d * q] }; }, { size: 1.0 }); G0.add(fl.group); ups.push(fl.update);
    return { group: G0, update(t){ ups.forEach(f => f(t)); } };
  } };
