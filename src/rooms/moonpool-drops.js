/* What falls and what stays lit in the moon pool. Everything is one instanced draw whose motion is closed form in the shader:
     DROPS   one per note of the tune: it swells on its tip, lets go, and free fall (½·g·s², the machines' own g) puts it on
             the water on the beat; then a crown, and one bead thrown back up
     STARS   one under each stone of the vault that a note has lit (moonpool-score.js stars) */
import * as THREE from 'three';
import { STAGE } from './common.js';
import { G, DROPS, STARS } from './moonpool-score.js';
const HEAD = /* glsl */`attribute vec4 iA; attribute vec4 iB; uniform float uT, uP; varying vec3 vN, vV; varying float vG;
  float ageOf(){ float a = uT - iA.w; return a > uP * .5 ? a - uP : a; }`;
const DROP_V = HEAD + /* glsl */`
  void main(){ float a = ageOf(), s = a + iB.x, r = iB.y; vec3 p = position; float y, len, k = 1.;
    if (a > 0. || s < -1.8) k = 0.;
    if (s < 0.){ float g = smoothstep(-1.8, 0., s); y = iA.z - r * g; k *= g; len = r * (1. + .5 * g); }
    else { y = iA.z - r - ${(G / 2).toFixed(3)} * s * s * (1. - r / iA.z); len = r * 1.5 + ${G.toFixed(2)} * s * .021; }
    vec3 w = vec3(iA.x + p.x * r * k, ${STAGE.FLOOR.toFixed(2)} + y + p.y * len * k, iA.y + p.z * r * k); vN = normal; vV = cameraPosition - w; vG = 1.; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const SPL_V = HEAD + /* glsl */`
  void main(){ float a = ageOf(), v = iB.z; vec3 p = position, w = vec3(iA.x, ${STAGE.FLOOR.toFixed(2)}, iA.y); float k = step(0., a);
    if (position.y > 50.){ p.y -= 100.; float v0 = 4.2 + 3.4 * v, y = v0 * a - ${(G / 2).toFixed(3)} * a * a; k *= step(-.1, y); w += p * iB.y * 1.15 * k + vec3(0., y * k, 0.); }                      // the bead
    else { float u = a / (.34 + .2 * v); k *= step(u, 1.); float up = sin(3.1416 * sqrt(clamp(u, 0., 1.))) * (.5 + 1.1 * v), rr = (.25 + 1.7 * u * (.6 + v)) * (.72 + .5 * p.y); w += vec3(p.x * rr, p.y * up, p.z * rr) * k; }   // the crown
    vN = normal; vV = cameraPosition - w; vG = k; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const WET_F = /* glsl */`uniform float uLight; varying vec3 vN, vV; varying float vG; void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(max(0., 1. - abs(dot(n, v))), 2.); vec3 c = mix(vec3(.10, .15, .19), vec3(1.1, 1.26, 1.36), clamp(1.5 * f + .5 * max(0., -n.y) + .1 + 1.4 * pow(max(0., dot(n, normalize(v + vec3(-.6, .5, .1)))), 26.), 0., 1.)); gl_FragColor = vec4(c * mix(.35, 1.25, uLight), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const STAR_V = /* glsl */`attribute vec4 aS; uniform float uT, uPx; varying vec3 vC; void main(){ float a = uT - aS.x, on = step(0., a) * aS.z * (1. - smoothstep(aS.y, aS.y + 1.2, uT)), hit = exp(-max(a, 0.) * 1.3);
  vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; float s = (3. + 1.6 * aS.z + 2.6 * hit + 3.4 * aS.w) * step(.001, on); gl_PointSize = min(90., s * projectionMatrix[1][1] * uPx / -m.z);
  vC = 1.35 * mix(vec3(.72, .88, 1.05), vec3(1.25, .74, .26), aS.w) * on * (.62 + 1.1 * hit + .1 * sin(uT * 1.3 + position.x * 3.)); }`;
const STAR_F = /* glsl */`varying vec3 vC; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float r = length(u); if (r > 1.) discard; float c = exp(-r * r * 26.) * 1.7 + pow(1. - r, 3.) * .34 + .3 * (exp(-abs(u.x) * 26.) * exp(-abs(u.y) * 4.) + exp(-abs(u.y) * 26.) * exp(-abs(u.x) * 4.)) * (1. - r); gl_FragColor = vec4(vC * c, 0.); }`;
export function makeDrops(U){
  const uni = () => ({ uT: U.uT, uP: U.uP, uLight: U.uLight }), F = STAGE.FLOOR;
  const inst = g => { const o = new THREE.InstancedBufferGeometry(); o.setIndex(g.index); for (const k of ['position', 'normal']) o.setAttribute(k, g.attributes[k]); o.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(4 * DROPS), 4)); o.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(4 * DROPS), 4)); o.instanceCount = 0; return o; };
  const pr = [[0, -1], [.45, -.92], [.8, -.7], [1, -.35], [.92, 0], [.62, .4], [.3, .78], [.1, .96], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), drop = inst(new THREE.LatheGeometry(pr, 14));
  // the splash: an open crown with a ragged lip, and a bead (its y + 100, so the shader can tell them apart)
  const n = 26, p = [], nn = [], ix = []; for (let i = 0; i <= n; i++){ const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = i % 2 ? 1 : .55; p.push(c, 0, s, c * (.8 + .2 * t), t, s * (.8 + .2 * t)); nn.push(c, .2, s, c, .2, s); if (i < n){ const k = 2 * i; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const b = new THREE.SphereGeometry(1, 12, 8), o = p.length / 3; for (let i = 0; i < b.attributes.position.count; i++){ p.push(b.attributes.position.getX(i), b.attributes.position.getY(i) + 100, b.attributes.position.getZ(i)); nn.push(b.attributes.normal.getX(i), b.attributes.normal.getY(i), b.attributes.normal.getZ(i)); } for (const i of b.index.array) ix.push(i + o);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); sg.setIndex(ix); const spl = inst(sg);
  const M = (g, v, name) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: v, fragmentShader: WET_F, side: THREE.DoubleSide })); m.frustumCulled = false; m.name = name; return m; };
  const drops = M(drop, DROP_V, 'moonpool:drops'), splash = M(spl, SPL_V, 'moonpool:splash');
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * STARS), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(4 * STARS), 4)); pg.setDrawRange(0, 0);
  const stars = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uPx: U.uPx }, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); stars.frustumCulled = false; stars.name = 'moonpool:stars';
  return { meshes: [drops, splash, stars],
    score(Q, at){
      for (const g of [drop, spl]){ const A = g.attributes.iA, B = g.attributes.iB; Q.drops.forEach((d, i) => { A.setXYZW(i, d.x, d.z, d.h, d.t); B.setXYZW(i, d.fall, .26 - .11 * (d.m - Q.lo) / Math.max(1, Q.hi - Q.lo), d.vel, 0); }); g.instanceCount = Q.drops.length; A.needsUpdate = B.needsUpdate = true; }
      const P = pg.attributes.position, S = pg.attributes.aS; at.forEach((p, i) => { const s = Q.stars[i]; P.setXYZ(i, ...p); S.setXYZW(i, s.t, s.off, s.w, s.gold); }); pg.setDrawRange(0, at.length); P.needsUpdate = S.needsUpdate = true;
    } };
}
