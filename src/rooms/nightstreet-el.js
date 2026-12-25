import * as THREE from 'three';
import { writer } from './nightstreet-kit.js';
import { TRAIN, OFF, smooth } from './nightstreet-score.js';
/* THE ELEVATED: a riveted viaduct that comes up the avenue from the vanishing point, bends round the album's spine and leaves
   by the cross street; and its train, one car a beat. The track is a curve measured by its length: s = 0 is the rail
   joint in front of the spine, and every car stands at a pure function of songTime (score.train). */
export const DECK = 22.5;                                                     // the rails (y); the floor is −5.5
const CTRL = [[-27, -760], [-27, -420], [-27, -200], [-27, -130], [-26.5, -98], [-23, -74], [-15, -57], [0, -50.5], [18, -51], [46, -53.5], [90, -54], [200, -54], [420, -54]];
export function track(){
  const c = new THREE.CatmullRomCurve3(CTRL.map(([x, z]) => new THREE.Vector3(x, DECK, z)), false, 'centripetal'), N = 3000, pts = c.getPoints(N), L = new Float64Array(N + 1); for (let i = 1; i <= N; i++) L[i] = L[i - 1] + pts[i].distanceTo(pts[i - 1]);
  let j = 0; for (let i = 0; i <= N; i++) if (Math.abs(pts[i].x) < Math.abs(pts[j].x)) j = i; const s0 = L[j];
  /** the point at s → out.x, out.z */
  const at = (s, out) => { const q = Math.max(0, Math.min(L[N] - .001, s + s0)); let lo = 0, hi = N; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (L[m] <= q) lo = m; else hi = m; } const t = (q - L[lo]) / (L[hi] - L[lo] || 1); out.x = pts[lo].x + (pts[hi].x - pts[lo].x) * t; out.z = pts[lo].z + (pts[hi].z - pts[lo].z) * t; return out; };
  return { at, s0, len: L[N], min: -s0, max: L[N] - s0 };
}
export function makeEl(floor, cityMat, glow){
  const T = track(), group = new THREE.Group(); group.name = 'nightstreet:el'; const W = writer(), IR = 0x1f2e2b, IR2 = 0x1c211e, boxes = [], a = { x: 0, z: 0 }, b = { x: 0, z: 0 };
  // ---- the viaduct
  const frameAt = s => { T.at(s - .5, a); T.at(s + .5, b); const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, U = [dx / l, dz / l], V = [-U[1], U[0]], o = [(a.x + b.x) / 2, (a.z + b.z) / 2]; return (u, y, v) => [o[0] + U[0] * u + V[0] * v, y, o[1] + U[1] * u + V[1] * v]; };
  const step = 4.0625, w = 4.1;
  for (let s = -430; s < 210; s += step){ const F = frameAt(s), G = frameAt(s + step), P = (f, y, v) => f(0, y, v), q = (y0, y1, v0, v1, hex) => { W.at(null); const A = [P(F, y0, v0), P(G, y0, v1 === undefined ? v0 : v0)]; void A; };
    void q; const slab = (y0, y1, v0, v1, hex) => { const A = P(F, y0, v0), B = P(F, y0, v1), C = P(G, y0, v1), D = P(G, y0, v0), E = P(F, y1, v0), H = P(F, y1, v1), I = P(G, y1, v1), J = P(G, y1, v0); W.at(null); for (const f of [[E, J, I, H], [A, B, C, D], [A, D, J, E], [B, H, I, C]]) W.poly(f, hex); };
    W.kind('iron'); const y = DECK; const near = s > -260;
    for (const v of [-1.2, 1.2]) slab(y - .02, y + .16, v - .07, v + .07, 0x9aa0a0);                                 // the rails
    for (const v of [-w, w]){ slab(y - .75, y - .5, v - .3, v + .3, IR); slab(y - 3.2, y - 2.95, v - .3, v + .3, IR); if (!near) slab(y - 3, y - .7, v - .05, v + .05, IR2);
      if (near){ for (const [u, z] of [[0, step], [step, 0]]){ const p = F(u, y - 3, v + Math.sign(v) * .1), r = F(z, y - .7, v + Math.sign(v) * .1); W.at(null).bar(p, r, .16, IR); } const p = F(0, y - 3.1, v + Math.sign(v) * .1), r = F(0, y + 1.3, v + Math.sign(v) * .1); W.bar(p, r, .13, IR); }
      slab(y + 1.22, y + 1.32, v - .05, v + .05, IR); if (near) slab(y + .62, y + .68, v - .03, v + .03, IR); }
    W.kind('wood'); slab(y - .5, y - .42, -w, w, 0x1c1a18); if (near) for (let i = 0; i < 4; i++){ const u = i * step / 4; const A = F(u, y - .42, -1.9), Z = F(u, y - .42, 1.9); W.at(null).bar(A, Z, .34, 0x2a231d, .4); }
    if (Math.round((s + 430) / step) % 5 === 0){ W.kind('iron'); const cs = [-w + .1, w - .1].map(v => F(0, 0, v)); if (cs.every(c => Math.hypot(c[0], c[2] + 64) > 7)) for (const c of cs){ W.at((u, yy, v) => [c[0] + u, yy, c[2] + v]).kind('iron'); const t = y - 3.2; W.box(-.5, -.34, floor, t, -.5, .5, IR, 'du').box(.34, .5, floor, t, -.5, .5, IR, 'du').box(-.34, .34, floor, t, -.06, .06, IR2, 'du'); if (near) for (let yy = floor + 1.6; yy < t - 1; yy += 1.5){ W.bar([-.42, yy, .5], [.42, yy + 1.1, .5], .1, IR); W.bar([.42, yy, .5], [-.42, yy + 1.1, .5], .1, IR); W.bar([-.42, yy, -.5], [.42, yy + 1.1, -.5], .1, IR); }
          W.kind('stone').box(-.95, .95, floor, floor + 1, -.95, .95, 0x5c574e, 'd'); boxes.push([c[0] - 1, c[0] + 1, floor, t, c[2] - 1, c[2] + 1]); }
        W.at(F).kind('iron').box(-.3, .3, y - 4, y - 3.2, -w, w, IR); } }
  for (let s = -300; s < 200; s += 12){ T.at(s, a); T.at(s + 12, b); boxes.push([Math.min(a.x, b.x) - 4.4, Math.max(a.x, b.x) + 4.4, DECK - 3.3, DECK + 1.4, Math.min(a.z, b.z) - 4.4, Math.max(a.z, b.z) + 4.4]); }
  const via = new THREE.Mesh(W.geo(), cityMat); via.userData.boxes = boxes; via.frustumCulled = false; via.name = 'nightstreet:viaduct'; group.add(via);
  // ---- a car: +x is forward, its middle at the origin, wheels on y 0
  const C = writer(), L = 15.2, hw = 2.35, BODY = 0x5a1c16, CREAM = 0xc9b48a, n = 9, wx = L / 2 - 1.5; C.kind('wood').box(-L / 2 + .9, L / 2 - .9, 1.5, 3.0, -hw, hw, BODY).box(-L / 2 + .9, L / 2 - .9, 5.35, 5.8, -hw, hw, CREAM).box(-L / 2 + .9, L / 2 - .9, 3, 3.12, -hw - .06, hw + .06, CREAM);
  C.box(-L / 2 + .9, -wx, 3, 5.4, -hw, hw, BODY).box(wx, L / 2 - .9, 3, 5.4, -hw, hw, BODY); C.kind('iron').run([[-hw - .2, 5.8], [-hw - .2, 6], [-hw + .9, 6.5], [-.9, 6.55]], -L / 2 + .2, L / 2 - .2, 0x24302e).run([[.9, 6.55], [hw - .9, 6.5], [hw + .2, 6], [hw + .2, 5.8]], -L / 2 + .2, L / 2 - .2, 0x24302e).box(-L / 2 + 1, L / 2 - 1, 6.5, 7.1, -.95, .95, 0x24302e, 'd').box(-L / 2 + .8, L / 2 - .8, 7.1, 7.22, -1.15, 1.15, 0x24302e);
  for (const s of [-1, 1]){ const q = [[-wx, 3.12, s * (hw - .06)], [wx, 3.12, s * (hw - .06)], [wx, 5.35, s * (hw - .06)], [-wx, 5.35, s * (hw - .06)]]; C.kind('train'); C.poly(q, 0x5a1c16, [[0, 0], [n, 0], [n, 1], [0, 1]]); C.kind('wood'); for (let i = 0; i <= n; i++){ const u = -wx + 2 * wx * i / n; C.box(u - .09, u + .09, 3.1, 5.4, s > 0 ? hw - .08 : -hw - .02, s > 0 ? hw + .02 : -hw + .08, BODY); } }
  for (const s of [-1, 1]){ const e = s * (L / 2 - .9); C.kind('iron').box(Math.min(e, s * L / 2), Math.max(e, s * L / 2), 1.3, 1.5, -hw, hw, 0x24302e); for (const v of [-hw + .1, 0, hw - .1]) C.bar([s * L / 2, 1.5, v], [s * L / 2, v ? 5.9 : 2.7, v], .1, 0x14181a); C.bar([s * L / 2, 2.7, -hw], [s * L / 2, 2.7, hw], .1, 0x14181a); C.bar([s * L / 2, 2.1, -hw], [s * L / 2, 2.1, hw], .06, 0x14181a); }
  for (const u of [-(TRAIN.CAR - TRAIN.GAP) / 2, (TRAIN.CAR - TRAIN.GAP) / 2]) for (const v of [-1.2, 1.2]) C.at((a2, y, b2) => [u + a2, y, v + b2]).kind('iron').box(-1.5, 1.5, .75, 1.15, -.12, .12, 0x1c2124).at((a2, y, b2) => [u + a2, .82 + b2, v + (y - .1)]).lathe([[.05, 0], [.8, 0], [.8, .22], [.05, .22]], 0, 0, 0x6a6e6c, 18).at(null);
  const NC = TRAIN.CARS * 2, cars = new THREE.InstancedMesh(C.geo(), cityMat, NC); cars.frustumCulled = false; cars.name = 'nightstreet:train'; cars.userData.boxes = []; const m = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NC; i++) cars.setMatrixAt(i, zero); group.add(cars);
  const back = TRAIN.CAR, half = (TRAIN.CAR - TRAIN.GAP) / 2, e = m.elements, OUT = [0, 0];
  return { group, track: T, boxes, cars, half,
    /** cars, headlamps and the three points the train lights the street from */
    update(G, t, U, halo){ G.train(t, OUT); let k = 0, near = 1e9, next = 1e9, head = OFF;
      for (let i = 0; i < 2; i++) for (let c = 0; c < TRAIN.CARS; c++, k++){ const s = OUT[i] - c * back; if (OUT[i] === OFF || s < T.min + 20 || s > T.max - 20){ cars.setMatrixAt(k, zero); continue; }
          T.at(s, a); T.at(s - 2 * half, b); const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz), u = dx / l, v = dz / l; // (a wheel in the joint: the car gives a little, twice)
          const f = s + 1.6, d = s - 2 * half + 1.6, dip = .13 * ((f > 0 ? Math.exp(-f / 1.5) * smooth(f / .25) : 0) + (d > 0 ? Math.exp(-d / 1.5) * smooth(d / .25) : 0)); m.set(u, 0, -v, (a.x + b.x) / 2, 0, 1, 0, DECK + .16 - dip, v, 0, u, (a.z + b.z) / 2, 0, 0, 0, 1); cars.setMatrixAt(k, m); }
      cars.instanceMatrix.needsUpdate = true; void e;
      for (let i = 0; i < 2; i++) if (OUT[i] !== OFF){ const q = Math.abs(OUT[i] - 65); if (q < near){ next = near; near = q; head = OUT[i]; } else if (q < next) next = q; }
      const lit = (1 - smooth((near - 180) / 100)) * smooth((next - near) / 90);        // (dark far off, and dark at the moment two trains are equally near: a light never jumps from one to the other)
      for (let i = 0; i < 3; i++){ const w4 = U.uTr.value[i]; if (head === OFF){ w4.set(0, 0, 0, 0); continue; } T.at(head - (i + .5) * TRAIN.CARS * back / 3, a); w4.set(a.x, DECK + 4, a.z, lit); }
      for (let i = 0; i < 2; i++){ const s = OUT[i] + 1.7; if (OUT[i] === OFF || s < T.min + 20 || s > T.max - 20){ halo.set(i, 0, -999, 0, 0, 0); continue; } T.at(s, a); halo.set(i, a.x, DECK + 4.4, a.z, 7, .04 + .86 * smooth((s + 330) / 200)); } void glow; } };
}
