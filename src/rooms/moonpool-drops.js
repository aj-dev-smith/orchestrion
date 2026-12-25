/* What falls and what stays lit in the moon pool. Everything is one instanced draw whose motion is closed form in the shader:
     DROPS   one per note of the tune: it swells on its tip, lets go, and free fall (½·g·s², the machines' own g) puts it on
             the water on the beat; then a crown, and one bead thrown back up
     (only the drops in the air and the crowns still open are drawn: `live`, a window on the sorted notes)
     STARS   one under each stone of the vault that a note has lit (moonpool-score.js stars) */
import * as THREE from 'three';
import { STAGE } from './common.js';
import { G, STARS, KEYS } from './moonpool-score.js';
const HEAD = /* glsl */`attribute vec4 iA; attribute vec4 iB; uniform float uT, uP; varying vec3 vN, vV; varying float vG;
  float ageOf(){ float a = uT - iA.w; return a > uP * .5 ? a - uP : a; }`;
const DROP_V = HEAD + /* glsl */`
  void main(){ float a = ageOf(), s = a + iB.x, r = iB.y; vec3 p = position; float y, len, k = 1.;
    if (a > 0. || s < -1.8) k = 0.;
    if (s < 0.){ float g = smoothstep(-1.8, 0., s); y = iA.z - r * g; k *= g; len = r * (1. + .5 * g); }
    else { y = iA.z - r - ${(G / 2).toFixed(3)} * s * s * (1. - r / iA.z); len = r * 1.5 + ${G.toFixed(2)} * s * .021; }
    vec3 w = vec3(iA.x + p.x * r * k, ${STAGE.FLOOR.toFixed(2)} + y + p.y * len * k, iA.y + p.z * r * k); vN = normal; vV = cameraPosition - w; vG = 1.; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const SPL_V = HEAD + /* glsl */`varying float vH;
  void main(){ float a = ageOf(), v = iB.z, sd = iB.w * 6.2832; vec3 p = position, nn = normal; { float q = atan(p.z, p.x), cs = cos(sd), sn = sin(sd); mat2 T = mat2(cs, sn, -sn, cs); p.xz = T * p.xz; nn.xz = T * nn.xz; if (p.y < 50.) p.y *= .78 + .2 * sin(q * 2. + sd * 3.) + .22 * sin(q * 5. + sd * 7.) * smoothstep(.3, .9, p.y); }      // (no two crowns are alike)
    vec3 w = vec3(iA.x, ${STAGE.FLOOR.toFixed(2)}, iA.y); float k = step(0., a); vH = min(position.y, 2.); float thin = 1.;
    if (position.y > 50.){ p.y -= 100.; float v0 = 4.2 + 3.4 * v, y = v0 * a - ${(G / 2).toFixed(3)} * a * a; k *= step(-.1, y); w += p * iB.y * 1.15 * k + vec3(0., y * k, 0.); }                      // the bead
    else { float u = a / (.34 + .2 * v); k *= step(u, 1.); thin = 1. - u * u; float up = sin(3.1416 * sqrt(clamp(u, 0., 1.))) * (.5 + 1.1 * v), rr = (.25 + 1.7 * u * (.6 + v)) * (.72 + .5 * p.y); w += vec3(p.x * rr, p.y * up, p.z * rr) * k; }   // the crown
    vN = nn; vV = cameraPosition - w; vG = k * thin; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const WET_F = /* glsl */`uniform float uLight; varying vec3 vN, vV; varying float vG; void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(max(0., 1. - abs(dot(n, v))), 2.); vec3 c = mix(vec3(.10, .15, .19), vec3(1.1, 1.26, 1.36), clamp(1.5 * f + .5 * max(0., -n.y) + .1 + 1.4 * pow(max(0., dot(n, normalize(v + vec3(-.6, .5, .1)))), 26.), 0., 1.)); gl_FragColor = vec4(c * mix(.35, 1.25, uLight), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// the crown is a thin skin: you see the lake through it, and light only where it turns edge-on and along its lip
const SKIN_F = /* glsl */`uniform float uLight; varying vec3 vN, vV; varying float vG, vH; void main(){ vec3 n = normalize(vN), v = normalize(vV); float above = smoothstep(.5, .92, v.y), e = 1. - abs(dot(n, v)), bead = step(1.5, vH), f = e * e; vec3 c = mix(vec3(.62, .84, 1.), vec3(1., .97, .9), f);
  float k = mix(.05 + .62 * f + .5 * smoothstep(.45, 1., vH) * (.35 + .65 * e), .16 + 1.1 * f + 1.3 * pow(max(0., dot(n, normalize(v + vec3(-.6, .5, .1)))), 22.), bead); k *= min(1., vG) * mix(1. - .88 * above, 1., bead); gl_FragColor = vec4(min(c * k * mix(.3, 1.15, uLight), vec3(2.)), clamp(k * .55, 0., .8));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const STAR_V = /* glsl */`attribute vec4 aS; attribute vec2 aK; uniform float uT, uPx, uKey[${2 * KEYS}]; varying vec3 vC; void main(){ float a = uT - aS.x, on = step(0., a) * aS.z * (1. - smoothstep(aS.y, aS.y + 1.2, uT)), hit = exp(-max(a, 0.) * 1.3) * (1. + aK.y), again = (1. - aS.w) * uKey[2 * int(aK.x + .5)] * smoothstep(1., 3., a);       // (and it answers whenever its note is played again)
  vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; float s = (4.2 + 2. * aS.z + 2.6 * hit + 2. * again + 6.5 * aS.w) * step(.001, on); gl_PointSize = min(90., s * projectionMatrix[1][1] * uPx / -m.z);
  vC = 1.9 * mix(vec3(.72, .88, 1.05), vec3(2.3, 1.3, .42), aS.w) * on * (1.0 + 1.1 * hit + 1.8 * again + .1 * sin(uT * 1.3 + position.x * 3.)); }`;
const STAR_F = /* glsl */`varying vec3 vC; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float r = length(u); if (r > 1.) discard; float c = exp(-r * r * 26.) * 1.7 + pow(1. - r, 3.) * .34 + .3 * (exp(-abs(u.x) * 26.) * exp(-abs(u.y) * 4.) + exp(-abs(u.y) * 26.) * exp(-abs(u.x) * 4.)) * (1. - r); gl_FragColor = vec4(vC * c, 0.); }`;
export const AIR = 32, OPEN = 1.5;                                      // (at most so many at once · how long a splash lasts, s)
export function makeDrops(U){
  const uni = () => ({ uT: U.uT, uP: U.uP, uLight: U.uLight }), F = STAGE.FLOOR;
  const inst = g => { const o = new THREE.InstancedBufferGeometry(); o.setIndex(g.index); for (const k of ['position', 'normal']) o.setAttribute(k, g.attributes[k]); o.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(4 * AIR), 4)); o.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(4 * AIR), 4)); for (const k of ['iA', 'iB']) o.attributes[k].setUsage(THREE.DynamicDrawUsage); o.instanceCount = 0; return o; };
  const pr = [[0, -1], [.45, -.92], [.8, -.7], [1, -.35], [.92, 0], [.62, .4], [.3, .78], [.1, .96], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), drop = inst(new THREE.LatheGeometry(pr, 14));
  // the splash: an open crown, a skin of water that curls out to a lip of fourteen fingers, a bead on each; and the one bead thrown back up
  // (its y + 100, so the shader can tell them apart)
  const n = 112, K = 7, W = K + 1, p = [], nn = [], ix = [], ball = (r, x, y, z, a = 12, c = 8) => { const g = new THREE.SphereGeometry(1, a, c), o = p.length / 3, P = g.attributes.position; for (let i = 0; i < P.count; i++){ p.push(P.getX(i) * r + x, P.getY(i) * r + y, P.getZ(i) * r + z); nn.push(P.getX(i), P.getY(i), P.getZ(i)); } for (const i of g.index.array) ix.push(i + o); g.dispose(); };
  const lip = a => .5 + .5 * (.72 + .28 * Math.sin(a * 5 + 1)) * Math.pow(Math.abs(Math.cos(a * 7)), 2.6), flare = t => .74 + .26 * t * t;
  for (let i = 0; i <= n; i++){ const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), h = lip(a); for (let k = 0; k <= K; k++){ const t = k / K, r = flare(t); p.push(c * r, t * h, s * r); const e = -.52 * t, m = Math.hypot(1, e); nn.push(c / m, e / m, s / m); } if (i < n) for (let k = 0; k < K; k++){ const v = i * W + k; ix.push(v, v + 1, v + W, v + 1, v + W + 1, v + W); } }
  for (let i = 0; i < 14; i++){ const a = i * Math.PI / 7, h = lip(a); ball(.045 + .02 * (i % 3), Math.cos(a), h + .03, Math.sin(a), 8, 6); }
  ball(1, 0, 100, 0);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); sg.setIndex(ix); const spl = inst(sg);
  const M = (g, v, name, f = WET_F, o = {}) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: v, fragmentShader: f, side: THREE.DoubleSide, ...o })); m.frustumCulled = false; m.name = name; return m; };
  const drops = M(drop, DROP_V, 'moonpool:drops'), splash = M(spl, SPL_V, 'moonpool:splash', SKIN_F, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * STARS), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(4 * STARS), 4)); pg.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(2 * STARS), 2)); pg.setDrawRange(0, 0);
  const stars = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uPx: U.uPx, uKey: U.uKey }, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); stars.frustumCulled = false; stars.name = 'moonpool:stars';
  let all = [], lo = 0, span = 1, P0 = 1;
  const fill = (g, x, from, to) => { const A = g.attributes.iA, B = g.attributes.iB; let n = 0;
    for (let i = 0; i < all.length && n < AIR; i++){ const d = all[i]; let a = x - d.t; if (a > P0 * .5) a -= P0; if (a < (from || -d.fall - 1.8) || a > to) continue; A.setXYZW(n, d.x, d.z, d.h, d.t); B.setXYZW(n, d.fall, .26 - .11 * (d.m - lo) / span, d.vel, (i * .618) % 1); n++; }
    A.array.fill(0, 4 * n); B.array.fill(0, 4 * n); g.instanceCount = n; A.needsUpdate = B.needsUpdate = true; };
  return { meshes: [drops, splash, stars],
    /** what is falling, and what is splashing, at tau */
    live(x){ fill(drop, x, 0, 0); fill(spl, x, -1e-6, OPEN); },
    score(Q, at){ all = Q.drops; lo = Q.lo; span = Math.max(1, Q.hi - Q.lo); P0 = Q.P;
      const P = pg.attributes.position, S = pg.attributes.aS, K = pg.attributes.aK; at.forEach((p, i) => { const s = Q.stars[i]; P.setXYZ(i, ...p); S.setXYZW(i, s.t, s.off, s.w, s.gold); K.setXY(i, s.key || 0, s.first || 0); }); pg.setDrawRange(0, at.length); P.needsUpdate = S.needsUpdate = K.needsUpdate = true;
    } };
}
