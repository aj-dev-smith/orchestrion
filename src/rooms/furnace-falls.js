/* THE CHROMATIC FALLS: two stairs of iron basins, one step a semitone (G sharp at the top, G at the foot). When a line
   steps down, the metal goes over exactly those lips, and lands on the note. Read the height of the bright lip and you
   are reading the pitch. Each stair is fed by a crucible the size of a house, which tips. */
import * as THREE from 'three';
import { Bag, slab, bar, rod, truss, forgeMat, at, F, NOISE, HEAT, LIT, OUT } from './furnace-light.js';
import { STEPS, stairAt } from './furnace-score.js';
/** where basin i of stair s (−1 left, 1 right) stands */
export const basin = (s, i) => [s * (68 - 1.75 * i), 46 - 3.25 * i, -84 + 4.75 * i];
const YAW = s => Math.atan2(-s * 1.75, 4.75), DROP = 3.25, RUN = Math.hypot(1.75, 4.75), W = 3.6;
const STREAM_V = /* glsl */`attribute vec3 aS; varying vec3 vS; varying vec3 vW, vN; void main(){ vS = aS; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
/* aS: along the fall 0..1, across −1..1, which slot of uLv. kind −1 = the pool in a basin */
const STREAM_F = /* glsl */`varying vec3 vS, vW, vN; uniform vec4 uLv[${2 * STEPS + 2}]; ${NOISE} ${HEAT} ${LIT}
  void main(){ int i = int(vS.z + .5); vec4 L = uLv[i]; float T;
    if (vS.x < -.5){ float n = fbm(vec3(vW.xz * .9, uT * .5 + vS.z)); float sk = smoothstep(.42, .62, n); T = mix(.20, 1.10, max(L.x, L.w * .72)) - (1. - max(L.x, .25)) * sk * .22; T *= mix(.12, 1., clamp(uHeat * 2.5, 0., 1.)); vec3 c = heat(T * .96); if (T < .2) c += vec3(.02) * uAmb; gl_FragColor = vec4(air(c, vW), 1.); }
    else { float e = .06 * sin(vS.y * 9. + vS.z * 3.); if (vS.x > L.y + e || vS.x < L.z + e) discard; float n = vn(vec3(vS.y * 4.5 + vS.z, vS.x * 2.2 - uT * 5., vS.z * 3.)), edge = 1. - smoothstep(.55, 1., abs(vS.y)); T = .80 + .34 * n * edge - .22 * (1. - edge) + .1 * (1. - vS.x); gl_FragColor = vec4(air(heat(T), vW), 1.); }
    ${OUT} }`;
export function makeFalls(U){
  const group = new THREE.Group(); group.name = 'furnace:falls'; const iron = forgeMat(U, { col: [.07, .066, .07], rg: .3, f0: .32, rust: .6, scale: .4 }), lat = forgeMat(U, { col: [.05, .048, .054], rg: .32, f0: .28, rust: .6, scale: .3 }), hot = { value: 0 }, lipM = forgeMat(U, { col: [.08, .07, .07], rg: .35, f0: .2, rust: .5, scale: .5, hot });
  const I = new Bag(), L = new Bag(), LP = new Bag(), pos = [], nor = [], as = [];
  const quad = (a, b, c, d, n, sa, sb, sc, sd) => { for (const [p, s] of [[a, sa], [b, sb], [c, sc], [a, sa], [c, sc], [d, sd]]){ pos.push(...p); nor.push(...n); as.push(...s); } };
  [-1, 1].forEach((s, w) => { for (let i = 0; i < STEPS; i++){ const [x, y, z] = basin(s, i), m = at(x, y, z, 0, YAW(s), 0), id = w * STEPS + i, V = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray();
      // the trough: floor, sides, back, a front with a spout cut in it
      I.add(slab(W + 1.6, .5, 5, .12), at(0, -1.35, 0).premultiply(m)); for (const k of [-1, 1]) I.add(slab(.5, 2, 5, .12), at(k * (W / 2 + .55), -.4, 0).premultiply(m)); I.add(slab(W + 1.6, 2, .5, .12), at(0, -.4, -2.3).premultiply(m));
      I.add(slab(W + 1.6, 1.1, .5, .12), at(0, -.95, 2.3).premultiply(m)); LP.add(slab(W, .35, 1.5, .1), at(0, -.32, 2.75, .22).premultiply(m), 1); for (const k of [-1, 1]) LP.add(slab(.3, .8, 1.6, .08), at(k * W / 2, -.1, 2.7, .18).premultiply(m), .8);
      for (const k of [-1, 1]) for (const zz of [-1.6, 1.6]) I.add(slab(.5, 2.4, .5, .1), at(k * (W / 2 + .95), -.6, zz).premultiply(m));
      // its column
      truss(L, [x, F, z], [x, y - 1.6, z], 2.6, .22); I.add(slab(4.6, 1.2, 4.6, .3), at(x, F + .4, z)); I.add(slab(3.8, .5, 3.8, .15), at(x, y - 1.75, z));
      if (i < STEPS - 1){ const q = basin(s, i + 1); bar(L, [x, y - 2.4, z], [q[0], q[1] - 2.4, q[2]], .5, .9); }
      // the pool, and the sheet over the lip (a thrown thing: a parabola from lip to next pool)
      const p = (a, b) => V(a, .12, b); quad(p(-W / 2, -2), p(W / 2, -2), p(W / 2, 2.6), p(-W / 2, 2.6), [0, 1, 0], [-1, 0, id], [-1, 0, id], [-1, 0, id], [-1, 0, id]);
      const n = 10, drop = i === STEPS - 1 ? y - F - .1 : DROP, run = i === STEPS - 1 ? 3 : RUN - 3.3; for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++){ const P = (kk, jj) => { const u = kk / n, v = jj / 2 - 1; return V(v * W / 2 * (.96 - .22 * u), .1 - drop * u * u, 3.3 + run * u + .22 * (1 - v * v)); }; const sA = (kk, jj) => [kk / n, jj / 2 - 1, id]; quad(P(k, j), P(k + 1, j), P(k + 1, j + 1), P(k, j + 1), [0, 0, 1], sA(k, j), sA(k + 1, j), sA(k + 1, j + 1), sA(k, j + 1)); } } });
  // the crucibles
  const pots = [], potG = new THREE.LatheGeometry([[0, -9], [4.6, -8.6], [6, -7.2], [7.2, 3.4], [7.9, 3.6], [7.9, 4.6], [7, 4.6], [6.9, 3.6], [5.6, -6.6], [4, -7.8], [0, -8]].map(([r, y]) => new THREE.Vector2(r, y)), 44), pb = new Bag(); pb.add(potG, null, (x, y) => Math.max(0, (y + 3) / 8) * .6); potG.dispose();
  for (const y of [-4, 0]) pb.add(new THREE.CylinderGeometry(7.25 + y * .1, 7.1 + y * .1, 1.1, 44, 1, true), at(0, y, 0), 0); for (const k of [-1, 1]) pb.add(new THREE.CylinderGeometry(1.2, 1.2, 4, 16).rotateZ(Math.PI / 2), at(k * 8.6, 0, 0), 0); pb.add(slab(3.4, 1, 4, .3), at(0, 4.2, 8, .3), 1); const pgeo = pb.geo(), hk = new Bag();
  [-1, 1].forEach((s, w) => { const [x, y, z] = basin(s, 0), g = new THREE.Group(), yaw = YAW(s), m = at(x, 0, z, 0, yaw, 0), P = new THREE.Vector3(0, y + 9.5, -9.4).applyMatrix4(m); g.position.copy(P); g.rotation.order = 'YXZ'; g.rotation.y = yaw; g.add(new THREE.Mesh(pgeo, lipM)); group.add(g); pots.push(g);
    const X = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(at(P.x, P.y, P.z, 0, yaw, 0)).toArray(); for (const k of [-1, 1]){ bar(hk, X(k * 9.6, -1.6, 0), X(k * 9.6, 14, 0), 1, 1.6); } hk.add(slab(22, 2.4, 2.4, .3), at(P.x, P.y + 14.6, P.z, 0, yaw, 0)); rod(hk, X(0, 15, 0), X(0, 112, 0), .55, 8); hk.add(slab(6, 5, 5, .6), at(P.x, P.y + 19, P.z, 0, yaw, 0));
    const id = 2 * STEPS + w, q = (kk, jj) => { const u = kk / 12, v = jj / 2 - 1; return new THREE.Vector3(v * 1.7 * (1 - .25 * u), y + 11.6 - 11.4 * u * u, -3.2 + 4.4 * u + .3 * (1 - v * v)).applyMatrix4(m).toArray(); }; for (let k = 0; k < 12; k++) for (let j = 0; j < 4; j++) quad(q(k, j), q(k + 1, j), q(k + 1, j + 1), q(k, j + 1), [0, 0, 1], [k / 12, j / 2 - 1, id], [(k + 1) / 12, j / 2 - 1, id], [(k + 1) / 12, (j + 1) / 2 - 1, id], [k / 12, (j + 1) / 2 - 1, id]); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(as, 3));
  const lv = Array.from({ length: 2 * STEPS + 2 }, () => new THREE.Vector4()), str = new THREE.Mesh(sg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uLv: { value: lv } }, vertexShader: STREAM_V, fragmentShader: STREAM_F }));
  group.add(new THREE.Mesh(I.geo(), iron), new THREE.Mesh(L.geo(), lat), new THREE.Mesh(LP.geo(), lipM), new THREE.Mesh(hk.geo(), lat), str); group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  const T = [new Float32Array(4 * STEPS), new Float32Array(4 * STEPS)];
  return { group, update(G, t){ const po = G.pour(t), K = G.heat(t); hot.value = .12 + .30 * K; for (let w = 0; w < 2; w++){ stairAt(G, w, t, T[w]); let e = 0, px = 0, py = 0, pz = 0, open = 0;
      for (let i = 0; i < STEPS; i++){ const a = T[w], l = a[i * 4], v = lv[w * STEPS + i]; v.set(l, a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]); const k = l * l + .4 * (a[i * 4 + 1] > a[i * 4 + 2] ? 1 : 0), b = basin(w ? 1 : -1, i); e += k; px += b[0] * k; py += b[1] * k; pz += b[2] * k; open = Math.max(open, l); }
      const f = U.uFire.value[w]; if (e > 1e-4) f.set(px / e, py / e + 2, pz / e + 2, Math.min(2.6, .9 * Math.sqrt(e)) * Math.min(1, .3 + K)); else f.set((w ? 1 : -1) * 55, 20, -40, 0);
      pots[w].rotation.x = .10 + .30 * K + .62 * po; lv[2 * STEPS + w].set(0, Math.min(1, Math.max(0, po * 1.6 + (K > .75 ? (K - .75) * 5 : 0))), 0, 0); } } };
}
