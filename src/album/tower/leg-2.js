/* ============================================================
   LEG 2, SKY GARDEN → HIVE: THE LEAP. Morning to noon, 15.2 s, E → a minor.
   The widest gap in the tower. The marble runs the garden's rain gutter past six hanging tubes, comes to the lip, and
   there is no more rail. Four seconds of nothing but gravity (100 u down): past the flock, down the face of the cumulus,
   into pearl white where a round rainbow stands about it, and out through the floor of the cloud into hot amber noon.
   It meets a rail exactly along its own line of flight, on the downbeat; copper shoes take the speed, and wax-muted
   tines answer in a minor. The last note in E, G sharp, is the leading note of the new key.
   ============================================================ */
import * as THREE from 'three';
import { RM, BEAT, fall, rail, railFrames, spline, makePath, tune, camera, add, sub, mul, mix, dot, len, norm, smooth, smoother, clamp, lerp, facing, beside, into, outOfDoor, rim, midiOf } from './path.js';
import { doorIn, doorOut, LOW_SEA } from './plan.js';
import { Slots, T4, basis, railGeo, struckBar, barLen, truss, cock, torus, lathe, cyl, pipe } from './kit.js';
import { makeBirds } from './birds.js';

const P = 15.2, T1 = 1.4, LIP = T1 + 7 * BEAT, FLY = 4, LAND = LIP + FLY, T_IN = LAND + 4;
/** where on a rail's frames the marble is at t */
const frameAt = (F, R, t) => { const s = R.s(t); return F.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a); };
/** down out of the leap: a bend that comes on and goes off without a step (its pitch and its heading are both eased), then a helix
    that tightens as the marble slows. As a curve by its own length, from 0, with the first direction of v0 and the last of v1 */
function winding(v0, v1, drop, { L = 100, bend = 34, turn = [14, 34], end = 20, grow = 1.5 } = {}){
  const N = 2000, d = L / N, pitch = v => Math.asin(v[1] / len(v)), head = v => Math.atan2(v[2], v[0]), p0 = pitch(v0), p1 = pitch(v1), h0 = head(v0), rate = s => smoother(...turn, s) * (1 - smoother(L - end, L - 1, s)) * lerp(1, grow, smooth(turn[1], L - end, s));
  let dh = head(v1) - h0; while (dh > 0) dh -= 2 * Math.PI; while (dh < -2 * Math.PI) dh += 2 * Math.PI; dh -= 2 * Math.PI; let I = 0; for (let i = 0; i < N; i++) I += rate((i + .5) * d) * d;
  const run = q => { const P = [[0, 0, 0]]; let h = h0; for (let i = 0; i < N; i++){ const s = (i + .5) * d, f = lerp(lerp(p0, q, smoother(0, bend, s)), p1, smoother(L - end, L - 1, s)); h += dh / I * rate(s) * d; P.push(add(P[i], [Math.cos(f) * Math.cos(h) * d, Math.sin(f) * d, Math.cos(f) * Math.sin(h) * d])); } return P; };
  let lo = -1.5, hi = .3; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; run(m)[N][1] > -drop ? hi = m : lo = m; } return run(lo);
}
function solve(){
  const out = { ...doorOut(2), which: 'out' }, door = { ...doorIn(3), which: 'in' }, leave = outOfDoor(rim(out, 0, -.45), .55, [6.2, -1.6, .6], .42), a = leave.at(.97);
  const lip = [8, 506.6, 43.5], enter = into(door, T_IN, { side: 4.6, up: 2.4, out: 3.4, T: .46 });
  // the leap is thrown so that the winding, whose shape is its own, ends at the door's lip
  let vL = [3.7, 2.6, -.94], fly, b, W; for (let i = 0; i < 16; i++){ fly = fall(LIP, lip, vL, FLY); b = fly.at(LAND); W = winding(b.v, enter.v0, b.p[1] - enter.A[1]); const e = sub(add(b.p, W[W.length - 1]), enter.A); if (Math.hypot(e[0], e[2]) < 1e-5) break; vL = [vL[0] - e[0] / FLY * .8, vL[1], vL[2] - e[2] / FLY * .8]; }
  const run = rail(.97, spline([a.p, [-15.0, 514.9, 34.2], [-15.8, 512.9, 39.0], [-11.6, 509.6, 43.6], [-3.8, 506.6, 45.2], [4.6, 506.0, 44.35], lip], { t0: a.v, t1: vL }), { v0: len(a.v), T: LIP - .97, v1: len(vL), brake: [0, 1], tail: .16 });
  const wind = rail(LAND, u => { const x = clamp(u, 0, 1 - 1e-9) * (W.length - 1), i = Math.floor(x); return add(b.p, mix(W[i], W[i + 1], x - i)); }, { v0: len(b.v), T: enter.t0 - LAND, v1: len(enter.v0), brake: [.04, 1], tail: .25, shape: u => .10 + .9 * Math.exp(-u * 9) });
  const path = makePath([leave, run, fly, wind, enter], P), F1 = railFrames(run), F2 = railFrames(wind), coil = W.filter((_, i) => i > W.length * .38 && i < W.length * .82), axis = add(b.p, mul(coil.reduce(add, [0, 0, 0]), 1 / coil.length));
  const E = tune('E4', T1), M = tune('A3', LAND, { minor: true }), V = [.74, .82, .72, .7, .84, .74];
  const beatOn = (R, F, q, i, voice, side) => { const p = path.at(q.t).p, f = frameAt(F, R, Math.min(q.t, R.t1 - .01)), S = norm([f.S[0], 0, f.S[2]]), n = mul(S, side); return { ...q, voice, vel: V[i], c: add(p, mul(n, RM)), p: add(p, mul(n, RM)), n: mul(n, -1), T: f.T }; };
  const tubes = E.map((q, i) => ({ ...beatOn(run, F1, q, i, 'chimes', i === 5 ? -1 : 1), gain: 2.1 }));
  const near = beside(path, [0, 0, 0], .4), at = t => path.at(t).p, on = d => t => add(at(t), d), blend = (d, w = .4) => t => add(beside(path, [0, 0, 0], w)(t), d);
  /** an eye that hangs over the well of the winding and sinks with the marble, leaning a little after it (a banked rail hides
      its marble from outside; from above it is always on the near side of the metal) */
  const hang = d => t => { const p = path.soft(t, .7); return add([lerp(axis[0], p[0], .3), p[1], lerp(axis[2], p[2], .3)], d); };
  const cam = camera([
    { t: 0, eye: facing(out, 3.0), aim: facing(out, 0), fov: 40, stop: true }, { t: 1.1, eye: facing(out, 11, 5.4, 2.6), aim: facing(out, 0, .4, -.6), fov: 41, roll: .12 }, { t: 2.4, eye: t => add(near(t), [-8, 3.8, 13]), aim: blend([1.4, -.6, 0]), fov: 43 }, { t: 3.9, eye: t => add(near(t), [-13, 3.4, 10.5]), aim: blend([3.0, -.8, 0]), fov: 44 },
    { t: 5.0, eye: on([-3.5, 11.5, 6.5]), aim: on([1.6, -6, -3.5]), fov: 54 }, { t: 6.2, eye: on([8.4, 9.0, -1.9]), aim: on([0, -.3, 0]), fov: 46 }, { t: 7.1, eye: on([4.4, 9.5, 7.0]), aim: on([-.6, -2.4, 0]), fov: 50 }, { t: 8.1, eye: on([-5.5, 8.5, 8.5]), aim: on([-1.0, -3.6, -1.6]), fov: 58 },
    { t: 8.95, eye: on([-7.5, 7.5, 12]), aim: on([.5, -4.4, -1]), fov: 56 }, { t: 9.7, eye: hang([4.6, 12.5, 6]), aim: beside(path, [0, -1.2, 0], .45), fov: 50 }, { t: 10.8, eye: hang([3.6, 11.6, 5.4]), aim: beside(path, [0, -.8, 0], .5), fov: 50 }, { t: 11.8, eye: hang([2.4, 7, 3]), aim: beside(path, [-.6, -.6, 0], .5), fov: 47 }, { t: 12.9, eye: facing(door, 15.5, 3, 3), aim: facing(door, 1, 1.0, .2), fov: 42, roll: -.12 }, { t: 14.3, eye: facing(door, 5.8, -.4, .3), aim: facing(door, 0), fov: 40 }, { t: P, eye: facing(door, 3.0), aim: facing(door, 0), fov: 40, stop: true }]);
  // the tines stand on the side of the rail away from the eye
  const far = t => { const f = frameAt(F2, wind, Math.min(t, wind.t1 - .01)); return dot([f.S[0], 0, f.S[2]], sub(cam(t).eye, f.p)) > 0 ? -1 : 1; }, tines = M.map((q, i) => ({ ...beatOn(wind, F2, q, i, 'kalimba', far(q.t)), gain: i ? .74 : 1.35 }));
  const strikes = [...tubes, ...tubes.map(q => ({ ...q, voice: 'handbells', vel: q.vel * .5, gain: 1.35 })), ...tines, ...tines.map(q => ({ ...q, voice: 'marimba', vel: q.vel * .5 })),
    ...[[1.4, 'E3', .3], [1.4, 'B3', .16], [3.4, 'C#3', .3], [3.4, 'G#3', .16], [LAND, 'A2', .32], [LAND, 'E3', .16], [LAND + 2, 'F2', .24], [LAND + 2, 'C3', .14], [LAND + 4, 'A2', .24], [LAND + 4, 'E3', .16]].map(([t, note, vel]) => ({ t, voice: t < 5 ? 'bells' : 'bass', note, vel, kind: 'tower', echo: .5 }))];
  return { P, path, strikes, cam, axis, bedOpts: { still: () => .16 }, doorA: out, doorB: door, run, wind, F1, F2, tubes, tines, deck: [456, 521], lowSea: LOW_SEA, sub: 14, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(T_IN - 1.1, T_IN - .15, t)], climate: [[0, 'morning'], [3, 'highmorning'], [6.6, 'highmorning'], [7.6, 'noon'], [P, 'noon']],
    look: t => ({ trail: lerp(.10, .26, smooth(5.5, 7.6, t)) - .16 * smooth(LAND + .3, LAND + 1.2, t) + .05 * smooth(LAND - .2, LAND + .5, t) * (1 - smooth(LAND + 2.0, LAND + 3.0, t)), light: 1 + smooth(LAND - .2, LAND + .4, t) * (1 - smooth(LAND + 3, LAND + 4, t)), heat: .06 * smooth(LAND, LAND + .8, t) * (1 - smooth(LAND + 2.5, LAND + 4, t)), shadow: t < LAND ? 42 : 48, focus: add(near(t), [-4, -2, -8]), glow: 1 + .5 * smooth(5.6, 6.2, t) * (1 - smooth(LAND, LAND + 1, t)) + .35 * smooth(LAND - .3, LAND + .5, t) * (1 - smooth(LAND + 3, LAND + 4, t)) }), wet: .2, sleepers: .05 };
}
export default { n: 2, title: 'The leap', solve, tower: { from: 270, to: 600, worlds: [1, 2, 3] },
  build({ metals, S }){
    const G0 = new THREE.Group(), st = new Slots(), ups = [], wall = (p, r, y) => { const q = Math.hypot(p[0], p[2]); return [p[0] * r / q, y, p[2] * r / q]; };
    st.merge(railGeo(S.F1, { slot: 'copper', tie: 'verdigris' })); st.merge(railGeo(S.F2, { shod: [.06, 1], slot: 'copper', tie: 'bronze', open: true }));
    // the gutter hangs from the garden on two cocks; the winding stands on a mast of its own, stayed to the hive
    const foot = (F, u) => { const f = F[Math.round(u * (F.length - 1))]; return add(f.p, mul(f.U, -1.0)); }; for (const u of [.30, .66]) { const p = foot(S.F1, u); cock(st, wall(p, 20.5, p[1] - 2), p, { deep: 5, slot: 'verdigris' }); }
    const lipF = S.F1[S.F1.length - 1]; st.add('gold', torus(.62, .10, 32, 8), basis(lipF.p, lipF.T));
    // the winding stands on arms from a mast that ends UNDER it, so nothing is between the eye and the marble
    // (no arm where it would cross the lens, or the door, on the way in)
    const inTheWay = pts => { for (let t = LAND + 1; t < T_IN + .8; t += .08){ const { eye } = S.cam(t); for (const to of [S.path.at(t).p, facing(S.doorB, 0)(t)]){ const v = sub(to, eye), L = len(v), u = mul(v, 1 / L); for (const p of pts){ const w = sub(p, eye), k = dot(w, u); if (len(w) < 4.5 || (t > 11.4 && k > 0 && k < L - 2 && len(sub(w, mul(u, k))) < 1.6)) return true; } } } return false; };
    const [mx, , mz] = S.axis, low = S.F2.filter(f => Math.hypot(f.p[0] - mx, f.p[2] - mz) < 12), y0 = Math.min(...low.map(f => f.p[1])) - 1.6; st.add('bronze', cyl(.55, 34, 18, .42), T4(mx, y0 - 17, mz)).add('gold', lathe([[.9, 0], [.5, .4], [.6, .8], [.2, 1.4], [0, 1.9]], 20), T4(mx, y0, mz)); for (const y of [y0 - 1.5, y0 - 12]) st.add('brass', torus(.62, .16, 32, 8), T4(mx, y, mz, Math.PI / 2)); for (const y of [y0 - 5, y0 - 19]) cock(st, wall([mx, 0, mz], 19, y - 3), [mx, y, mz], { deep: 6 });
    for (let i = Math.round(S.F2.length * .27); i < S.F2.length * .74; i += 33){ const f = S.F2[i], p = add(f.p, mul(f.U, -.86)), x = p[0] - mx, z = p[2] - mz, r = Math.hypot(x, z), q = [mx + x / r * .5, y0 - 3.5, mz + z / r * .5], k = [mx + x * .72, y0 - 1.5 + (p[1] - y0) * .18, mz + z * .72]; if (inTheWay([mix(q, k, .5), k, mix(k, p, .3), mix(k, p, .6), mix(k, p, .9)])) continue; st.add('brass', pipe([q, k, add(p, [0, -1.2, 0]), p], .10, { n: 18, k: 7 })); }
    // six tubes, hung so that each one's side is where the marble's is on its beat
    S.tubes.forEach((q, i) => { const g = new THREE.Group(), L = 5.4 * Math.pow(2, (71 - midiOf(q.note)) / 24), t = new Slots(), out = mul(q.n, -1), hub = add(q.p, add(mul(out, .36), [0, L * .5, 0])); t.add('steel', cyl(.36, L, 28), T4(0, -L / 2, 0)).add('brass', cyl(.42, .5, 28), T4(0, -.25, 0)).add('brass', torus(.36, .05, 28, 8), T4(0, -L, 0, Math.PI / 2)).add('blued', cyl(.05, 1.0, 8), T4(0, .4, 0)); g.add(t.mesh(metals)); g.position.set(...hub); G0.add(g);
      const top = add(hub, [0, .9, 0]), f = add(q.p, add(mul(out, 1.5), [0, -1.1, 0])); st.add('verdigris', pipe([add(q.p, add(mul(out, -.4), [0, -1.0, 0])), f, add(q.p, add(mul(out, 1.7), [0, L * .3, 0])), add(top, add(mul(out, 1.0), [0, .5, 0])), add(top, [0, .4, 0]), top], .11, { n: 36, k: 8 })); const ax = new THREE.Vector3(out[2], 0, -out[0]); ups.push(t => { const u = t - q.t; g.quaternion.setFromAxisAngle(ax, u > 0 ? -.20 * Math.exp(-u * .8) * Math.sin(u * 3.6) : 0); }); });
    // six wax-muted tines beside the winding
    S.tines.forEach(q => { const b = struckBar(metals, q, { L: barLen(midiOf(q.note), 3.6), w: .85, d: .22, along: [0, 1, 0], slot: 'gold', trim: 'bronze', amp: .26 }); G0.add(b.group); ups.push(b.update); const f = add(q.p, mul(q.n, -.7)); st.add('bronze', pipe([f, add(f, add(mul(q.n, -.5), [0, -.8, 0])), add(f, add(mul(q.n, .3), [0, -1.7, 0]))], .09, { n: 12, k: 7 })); });
    G0.add(st.mesh(metals));
    // the flock crosses under the lip, and opens
    const FL = S.path.at(LIP + 1.25).p, fl = makeBirds(46, (i, t, r) => { const v = [-5.2, .5, -2.4], m = FL, c = [m[0] + 2.2, m[1] - 6, m[2]], u = t - LIP - 1.25, o = [(r[0] - .5) * 20, (r[1] - .5) * 9, (r[2] - .5) * 20], p = [c[0] + v[0] * u + o[0], c[1] + v[1] * u + o[1] + Math.sin(t * 1.3 + r[3] * 6) * .6, c[2] + v[2] * u + o[2]], dx = p[0] - m[0], dz = p[2] - m[2], d = Math.hypot(dx, dz) || 1, k = 6.5 * smooth(-1.1, .1, u) * Math.exp(-d * d / 60), q = 5.5 * (smooth(-1.1, .1, u) - smooth(.4, 2.4, u)) * Math.exp(-d * d / 60); return { p: [p[0] + dx / d * k, p[1], p[2] + dz / d * k], v: [v[0] + dx / d * q, v[1], v[2] + dz / d * q] }; }, { size: 1.0 }); G0.add(fl.group); ups.push(fl.update);
    return { group: G0, update(t){ ups.forEach(f => f(t)); } };
  } };
