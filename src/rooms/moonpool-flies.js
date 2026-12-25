/* FIREFLIES over the moon pool: the only other warm light there is, and the smallest. Each has its own slow closed
   path (a pure function of songTime that ends the loop where it began) and burns a little brighter on the note that is its own.
   A few by the boat and the stepping stones through the first pages; when the hall goes dark for the return they rise off the
   shore; over the last page they go out one by one, until there is one gold light left, and that one is the marble. */
import * as THREE from 'three';
import { STAGE, rng } from './common.js';
import { KEYS } from './moonpool-score.js';
export const FLIES = 48;
/** where they live: by the boat, by the grand, along the near shore, over the lane. { x, y, z, a, on, off, key, w } in songTime */
export function solveFlies(Q){
  const R = rng(27), sec = Q.sec, out = [], homes = [[-46, 31, 9], [-24, 50, 8], [-44, 24, 8], [10, 24, 9], [-12, 22, 8], [36, 24, 10], [44, 30, 8], [-52, -8, 9], [20, 44, 10], [0, 36, 12], [-14, -34, 9], [-26, -30, 10], [-6, 1, 7]];
  for (let i = 0; i < FLIES; i++){ const h = homes[i % homes.length], few = i % homes.length < 3 && i < 16, a = R() * 6.283, d = h[2] * Math.sqrt(R());
    out.push({ x: h[0] + Math.cos(a) * d, z: h[1] + Math.sin(a) * d, y: 1.1 + 2.6 * R() + (few ? 0 : 2.4 * R()), a: 1.4 + 2.2 * R(), ph: R() * 6.283, n: 1 + Math.floor(R() * 3),
      on: few ? 1.5 + 9 * R() : sec.return - 4 + (sec.farewell - sec.return) * .62 * (i / FLIES), off: sec.farewell + (sec.last - 1.5 - sec.farewell) * ((i * 23) % FLIES) / FLIES, key: Math.floor(KEYS * (.35 + .6 * R())), w: .6 + .4 * R() }); }
  // … and one more: it comes to where the marble went, when the marble has gone, and it is the last light in the hall
  if (Q.marble){ const [x, z] = Q.marble.drain; Object.assign(out[FLIES - 1], { x: x + LAST.x, z: z + LAST.z, y: LAST.y, a: .55, n: 1, on: Q.tOut - 5, off: Math.min(Q.P - 1.9, Q.tOut + 5), w: 1.5, last: 1 }); }
  return out;
}
export const LAST = { x: 2.6, y: 1.5, z: 1.4 };
const VERT = /* glsl */`attribute vec4 iA; attribute vec4 iB; attribute vec3 iC; uniform float uT, uP, uPx, uLight, uKey[${2 * KEYS}]; varying float vK;
  void main(){ float w = 6.28318 * uT / uP, n = iB.y; float s1 = sin(w * (9. + n) + iB.x), c1 = cos(w * (7. + n) + iB.x * 2.), s2 = sin(w * (23. + 3. * n) + iB.x * 3.), c2 = cos(w * (19. + 2. * n) + iB.x);
    vec3 p = iA.xyz + vec3(s1 + .35 * c2, .35 * s2 + .3 * c1, c1 + .35 * s2) * vec3(iA.w, iA.w * .55, iA.w);
    float on = smoothstep(iB.z, iB.z + 2.5, uT) * (1. - smoothstep(iB.w, iB.w + 1.2, uT)), blink = pow(.5 + .5 * sin(w * (31. + 5. * n) + iB.x * 5.), 2.), hit = uKey[2 * int(iC.x + .5)];
    vK = on * iC.y * (.45 + 1. * blink + 3. * hit) * max(uLight, iC.z); vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(70., (.8 + .6 * hit) * step(.001, vK) * projectionMatrix[1][1] * uPx / -m.z + 1.5 * step(.001, vK)); }`;
const FRAG = /* glsl */`varying float vK; void main(){ float r = length(gl_PointCoord * 2. - 1.); if (r > 1.) discard; float c = exp(-r * r * 30.) * 2.4 + .22 * (1. - r) * (1. - r); gl_FragColor = vec4(vec3(1., .74, .34) * c * vK, 0.); }`;
export function makeFlies(U){
  const g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(FLIES * k), k); g.setAttribute(n, a); return a; }, P = at('position', 3), A = at('iA', 4), B = at('iB', 4), C = at('iC', 3);
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uP: U.uP, uPx: U.uPx, uKey: U.uKey, uLight: U.uLight }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); mesh.frustumCulled = false; mesh.name = 'moonpool:flies';
  return { meshes: [mesh], score(Q){ solveFlies(Q).forEach((f, i) => { P.setXYZ(i, f.x, STAGE.FLOOR + f.y, f.z); A.setXYZW(i, f.x, STAGE.FLOOR + f.y, f.z, f.a); B.setXYZW(i, f.ph, f.n, f.on, f.off); C.setXYZ(i, f.key, f.w, f.last || 0); }); for (const a of [P, A, B, C]) a.needsUpdate = true; } };
}
