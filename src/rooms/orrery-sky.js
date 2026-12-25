import * as THREE from 'three';
import { rng } from './common.js';
import { ORR, PW, NOISE, SKY, TAIL, litMat, weld, gearRing, bar, far, f1, v3 } from './orrery-light.js';
import { AXIS, MAX_COMET, MAX_TUNE } from './orrery-score.js';
/* ============================================================
   THE HEAVEN: not a photograph of space but a painted one, lapis with stars of gold leaf, as in the vault of a chapel
   or the dial of a clock. In it: the tune, engraved star by star as the horns play it; a constellation per machine, a
   drawing of that instrument, which joins up as the machine first plays and flares on its strikes; comets that are the
   scale runs; and the sun, a glass lamp in a brass cage on a toothed hoop that goes right round the world.
   Everything here but the hoop and the sun is drawn round the eye (it is infinitely far).
   ============================================================ */
const D2R = Math.PI / 180, SKY_R = 1880;
const dirOf = (az, el) => [Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R)];
// the figures: nodes in a unit box (x right, y up), and which are joined. Sites are azimuth, height, half size in degrees
export const FIGURES = {
  belt:      { at: [176, 44, 13], n: [[-.9, -.6], [-.45, .75], [0, -.6], [.45, .75], [.9, -.6]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  horns:     { at: [126, 54, 11], n: [[-1, .55], [-.35, .5], [.3, .42], [.95, .85], [1, .05], [.3, .2], [.1, -.55], [-.45, -.7], [-.7, -.2], [-.3, .15]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 5]] },
  harpcolumn:{ at: [-64, 27, 13], n: [[-.6, -1], [-.7, .9], [-.2, .75], [.25, .85], [.75, .45], [.35, -.65], [-.42, .45], [-.05, .3], [.3, .25]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6], [6, 0], [3, 7], [7, 0], [4, 8], [8, 5]] },
  handbells: { at: [50, 24, 11], n: [[0, 1], [0, .6], [-.35, .45], [-.45, -.25], [-.8, -.7], [.8, -.7], [.45, -.25], [.35, .45], [0, -.98]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 1], [4, 8], [8, 5]] },
  chimes:    { at: [80, 26, 12], n: [[-.9, .8], [.9, .8], [-.6, .8], [-.6, -.3], [-.2, .8], [-.2, -.6], [.2, .8], [.2, -.85], [.6, .8], [.6, -1]], l: [[0, 2], [2, 4], [4, 6], [6, 8], [8, 1], [2, 3], [4, 5], [6, 7], [8, 9]] },
  bowwheel:  { at: [-14, 50, 11], n: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.sin(i * Math.PI / 4) * .9, Math.cos(i * Math.PI / 4) * .9]).concat([[0, 0]]), l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 0], [8, 2], [8, 4], [8, 6]] },
  organ:     { at: [20, 52, 12], n: [[-.9, -.7], [-.9, .1], [-.45, -.7], [-.45, .55], [0, -.7], [0, 1], [.45, -.7], [.45, .55], [.9, -.7], [.9, .1]], l: [[0, 1], [1, 3], [3, 5], [5, 7], [7, 9], [9, 8], [8, 6], [6, 4], [4, 2], [2, 0], [2, 3], [4, 5], [6, 7]] },
  marimba:   { at: [-92, 27, 13], n: [[-1, .25], [1, .45], [-1, -.3], [1, -.1], [-.5, .3], [-.5, -.7], [0, .35], [0, -.45], [.5, .4], [.5, -.3]], l: [[0, 4], [4, 6], [6, 8], [8, 1], [1, 3], [2, 0], [4, 5], [6, 7], [8, 9], [2, 3]] },
  dulcimer:  { at: [53, 50, 12], n: [[-1, -.5], [-1, .2], [-.4, .75], [.3, .6], [.75, .1], [1, -.5], [-.6, -.5], [-.6, -1], [.7, -.5], [.7, -1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 8], [8, 6], [6, 0], [6, 7], [8, 9]] },
  strum:     { at: [-46, 54, 11], n: [[-.8, -.8], [-.5, .8], [.7, .5], [.9, -.8], [-.35, -.8], [-.1, .7], [.1, -.8], [.3, .6], [.5, -.8]], l: [[0, 1], [1, 5], [5, 7], [7, 2], [2, 3], [3, 8], [8, 6], [6, 4], [4, 0], [4, 5], [6, 7], [8, 2]] },
  bass:      { at: [-120, 26, 13], n: [[0, 1], [0, .4], [-.4, .3], [-.25, 0], [-.6, -.5], [0, -.95], [.6, -.5], [.25, 0], [.4, .3]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1]] },
  pogo:      { at: [108, 26, 12], n: [[-.5, .9], [.5, .9], [0, .9], [0, .2], [-.25, .05], [.25, -.15], [-.25, -.35], [.25, -.55], [0, -.95]], l: [[0, 2], [2, 1], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
  staircase: { at: [-84, 54, 11], n: [[-1, -.9], [-1, -.4], [-.5, -.4], [-.5, .1], [0, .1], [0, .55], [.5, .55], [.5, 1], [1, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
  kalimba:   { at: [90, 54, 11], n: [[-.8, -.9], [-.8, .1], [.8, .1], [.8, -.9], [-.5, .5], [-.2, .8], [.1, 1], [.4, .75], [0, -.45]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 6], [6, 7], [7, 2], [6, 8]] },
  theremin:  { at: [2, 72, 11], n: [[-.5, -.9], [-.5, -.2], [.5, -.2], [.5, -.9], [.3, -.2], [.3, 1], [-.5, .1], [-1, .3], [-1, -.1]], l: [[0, 1], [1, 4], [4, 2], [2, 3], [3, 0], [4, 5], [1, 6], [6, 7], [7, 8], [8, 1]] },
  drums:     { at: [140, 27, 13], n: [[-.9, .5], [0, .75], [.9, .5], [.9, -.5], [0, -.8], [-.9, -.5], [0, .25]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 2], [6, 4]] },
};
const KEYS = Object.keys(FIGURES), NG = KEYS.length + 1;

export function makeSky(U){
  const group = new THREE.Group(); group.name = 'heaven'; const Q = rng(1918);
  const uDraw = { value: new Float32Array(NG) }, uLit = { value: new Float32Array(NG) }, uStars = f1(1), uArr = f1(0), uHalo = f1(0), uCorona = f1(0);
  const eye = o => { o.frustumCulled = false; o.userData.boxes = []; group.add(o); return o; };

  // ---- the vault ----
  const dome = eye(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...U, uStars, uArr, uHalo, uCorona },
    vertexShader: `varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.); }`,
    fragmentShader: `${NOISE} ${SKY} uniform float uStars, uArr, uHalo, uCorona; varying vec3 v;
      void main(){ vec3 d = normalize(v); vec3 c = skyCol(d);
        float n = fbm3(d * 3.1), n2 = fbm3(d * 9. + 4.); c *= .74 + .55 * n;                                            // (lapis: its own depth, and its flecks)
        float mw = dot(d, normalize(vec3(.46, .58, .50))) + .11 * (fbm3(d * 2.6 + 9.) - .5), m = exp(-mw * mw * 42.), rift = smoothstep(.46, .60, fbm3(d * 5.5 + vec3(0., 3., 1.))) * exp(-mw * mw * 150.);
        vec3 silver = mix(vec3(.34, .40, .62), vec3(.72, .62, .58), n2); c += silver * m * (.10 + .55 * pw(n2, 2.2)) * (1. - .72 * rift) * uStars * .62;
        vec3 g = floor(d * 210.), l = fract(d * 210.) - .5; float s = h31(g); c += vec3(.95, .82, .58) * step(.985 - .02 * m, s) * smoothstep(.42, .05, length(l)) * (.25 + .5 * h31(g + 3.)) * uStars * (1. - uArr) * smoothstep(-.8, .0, d.y);
        float gf = step(.9972, h31(floor(d * 420.))); c += vec3(.9, .62, .26) * gf * .22 * uStars;
        // the engraved sphere: hour circles and parallels in hair-thin gold
        float az = atan(d.x, -d.z), ce = max(.03, length(d.xz)), fw = fwidth(d.y) + 1e-5; float hr = abs(fract(az / .261799 + .5) - .5) * .261799 * ce, pr = abs(fract(asin(clamp(d.y, -1., 1.)) / .261799 + .5) - .5) * .261799;
        float gl = (1. - smoothstep(.0004, .0004 + fw * 1.4, hr)) * step(.12, ce) + (1. - smoothstep(.0004, .0004 + fw * 1.4, pr)); c += vec3(.80, .56, .24) * min(gl, 1.) * .045 * uStars;
        vec3 sd = normalize(uSunP - cameraPosition); float a = max(dot(d, sd), 0.); c += uSunJ * vec3(1., .74, .52) * (pw(a, 5.) * .012 + pw(a, 26.) * .05 + pw(a, 220.) * .28) * uHalo;
        vec3 jd = normalize(uJup - cameraPosition); float ja = acos(clamp(dot(d, jd), -1., 1.)), jr = asin(min(.99, ${ORR.R.toFixed(1)} / length(uJup - cameraPosition))); vec3 tn = normalize(sd - jd * dot(sd, jd) + 1e-4); float side = .5 + .5 * dot(normalize(d - jd * dot(d, jd) + 1e-5), tn);
        c += vec3(1., .40, .14) * uCorona * (exp(-max(0., ja - jr) * 34.) * .30 + exp(-max(0., ja - jr) * 7.) * .030) * pw(side, 3.);                          // (the lamp behind the globe lights the dust round it)
        gl_FragColor = vec4(c, 1.);${TAIL}
      }` }))); dome.renderOrder = -20; dome.name = 'vault';

  // ---- stars of gold leaf (and the nodes of the figures, and of the tune) ----
  const nodes = [], segs = [];                                                                                         // node: { d, g, k }, seg: { a, b, g, k0, k1 }
  KEYS.forEach((key, gi) => { const F = FIGURES[key], [az, el, s] = F.at, C = new THREE.Vector3(...dirOf(az, el)), r = new THREE.Vector3(-C.z, 0, C.x).normalize(), up = new THREE.Vector3().crossVectors(r, C), t = Math.tan(s * D2R);
    const P = F.n.map(([x, y]) => C.clone().addScaledVector(r, x * t).addScaledVector(up, y * t).normalize()), first = P.map(() => 9);
    F.l.forEach(([a, b], n) => { const k0 = n / F.l.length, k1 = (n + 1) / F.l.length; first[a] = Math.min(first[a], k0); first[b] = Math.min(first[b], k1 - .001); segs.push({ a: P[a], b: P[b], g: gi + 1, k0, k1 }); });
    P.forEach((p, i) => nodes.push({ d: p, g: gi + 1, k: first[i] })); });
  const NF = 1150, NS = NF + nodes.length + MAX_TUNE, qg = new THREE.InstancedBufferGeometry(); qg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); qg.setIndex([0, 1, 2, 0, 2, 3]);
  const sD = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4), sG = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4);     // dir + size · group, order, phase, points
  for (let i = 0; i < NF; i++){ const y = Q() * 2 - 1, a = Q() * Math.PI * 2, r = Math.sqrt(1 - y * y), big = Q(); sD.setXYZW(i, Math.cos(a) * r, y, Math.sin(a) * r, big > .985 ? 15 + 6 * Q() : big > .86 ? 8.5 + 4 * Q() : 3.4 + 3.6 * Q()); sG.setXYZW(i, -1, 0, Q(), big > .985 ? 8 : 5 + (Q() < .3 ? 1 : 0)); }
  nodes.forEach((n, i) => { sD.setXYZW(NF + i, n.d.x, n.d.y, n.d.z, 11); sG.setXYZW(NF + i, n.g, n.k, Q(), 8); });
  for (let i = NF + nodes.length; i < NS; i++){ sD.setXYZW(i, 0, 1, 0, 0); sG.setXYZW(i, 0, 9, Q(), 8); }
  qg.setAttribute('aD', sD); qg.setAttribute('aG', sG); qg.instanceCount = NS;
  const stars = eye(new THREE.Mesh(qg, new THREE.ShaderMaterial({ uniforms: { ...U, uStars, uArr, uDraw, uLit }, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aD, aG; uniform float uArr, uT; uniform float uDraw[${NG}], uLit[${NG}]; varying vec2 vQ; varying float vB, vPts, vPh;
      void main(){ vec3 d = normalize(aD.xyz), f = abs(d.y) > .98 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), r = normalize(cross(d, f)), up = cross(r, d); float s = aD.w; int g = int(aG.x + 1.5) - 1; vPh = aG.z; vPts = aG.w;
        float tw = .72 + .28 * sin(uT * (.6 + 1.7 * aG.z) + aG.z * 60.); vB = tw;
        if (g >= 0){ float on = smoothstep(aG.y - .002, aG.y + .012, uDraw[g]) * step(.0001, uDraw[g]); vB = on * (.75 + 1.7 * uLit[g]) + (g > 0 ? .20 : 0.); s *= .72 + .28 * on + .35 * uLit[g] * on; if (g == 0){ float ag = uDraw[0] - aG.y, bu = ag < 0. ? 0. : exp(-ag / .012); vB += 2.6 * bu; s *= 1. + 1.5 * bu; } }
        vQ = position.xy; float st = uArr * uArr; vec3 p = d * ${SKY_R.toFixed(1)} + (r * position.x * mix(1., .35, uArr) + up * position.y * (1. + st * 46.)) * s; vB *= mix(1., .55, uArr); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p, 1.); }`,
    fragmentShader: `${NOISE} uniform float uStars, uArr; varying vec2 vQ; varying float vB, vPts, vPh;
      void main(){ float r = length(vQ), a = atan(vQ.x, vQ.y) + vPh * .5, k = 3.14159265 / vPts, e = abs(mod(a, 2. * k) - k) / k, R1 = mix(vPts > 7. ? .20 : .36, 1., pw(e, vPts > 7. ? 2.6 : 1.25)); float px = fwidth(r) + .001, star = smoothstep(R1 + px, R1 - px, r);
        float leaf = .62 + .5 * vn2(vQ * 3.2 + vPh * 40.) + .22 * e; float glow = exp(-r * r * 5.) * .30; float b = mix(star * leaf, smoothstep(1., .0, r), uArr) + glow; b *= vB * uStars;
        gl_FragColor = vec4(vec3(1., .74, .36) * b * .95, 1.); }` }))); stars.renderOrder = -18; stars.name = 'stars';

  // ---- the gold wire that joins them ----
  const nW = segs.length + MAX_TUNE, wg = new THREE.InstancedBufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); wg.setIndex([0, 1, 2, 0, 2, 3]);
  const wA = new THREE.InstancedBufferAttribute(new Float32Array(nW * 4), 4), wB = new THREE.InstancedBufferAttribute(new Float32Array(nW * 4), 4), wG = new THREE.InstancedBufferAttribute(new Float32Array(nW), 1);
  segs.forEach((s, i) => { wA.setXYZW(i, s.a.x, s.a.y, s.a.z, s.k0); wB.setXYZW(i, s.b.x, s.b.y, s.b.z, s.k1); wG.setX(i, s.g); }); for (let i = segs.length; i < nW; i++){ wA.setXYZW(i, 0, 1, 0, 9); wB.setXYZW(i, 0, 1, .01, 9.1); }
  wg.setAttribute('aA', wA); wg.setAttribute('aB', wB); wg.setAttribute('aW', wG); wg.instanceCount = nW;
  const wire = eye(new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: { uDraw, uLit, uStars }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec4 aA, aB; attribute float aW; uniform float uDraw[${NG}], uLit[${NG}]; varying float vX, vY, vL, vO;
      void main(){ int g = int(aW + .5); float p = clamp((uDraw[g] - aA.w) / max(.0001, aB.w - aA.w), 0., 1.); vO = step(.0001, p); vL = uLit[g]; vec3 a = aA.xyz, b = normalize(mix(aA.xyz, aB.xyz, max(p, .0001))), t = normalize(b - a + 1e-6), d = normalize(mix(a, b, position.x)), n = normalize(cross(t, d)); vX = position.x; vY = position.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * ${(SKY_R - 4).toFixed(1)} + n * position.y * 3.2, 1.); }`,
    fragmentShader: `uniform float uStars; varying float vX, vY, vL, vO; void main(){ float a = exp(-vY * vY * 7.) * vO * smoothstep(0., .05, vX) * (.36 + 1.05 * vL) * uStars; gl_FragColor = vec4(vec3(1., .70, .32) * a, 1.); }` }))); wire.renderOrder = -19; wire.name = 'figures';

  // ---- comets: a run each, a bead a note ----
  const cg = new THREE.BufferGeometry(), cp = [], ci = [], SEG = 64; for (let c = 0; c < MAX_COMET; c++) for (let i = 0; i <= SEG; i++) for (const s of [-1, 1]) cp.push(c, i / SEG, s); for (let c = 0; c < MAX_COMET; c++) for (let i = 0; i < SEG; i++){ const o = (c * (SEG + 1) + i) * 2; ci.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci);
  const cu = { uC: { value: Array.from({ length: MAX_COMET }, () => new THREE.Vector4(0, 0, 0, 0)) }, uCA: { value: Array.from({ length: MAX_COMET }, () => new THREE.Vector3(0, 0, -1)) }, uCB: { value: Array.from({ length: MAX_COMET }, () => new THREE.Vector3(0, 1, 0)) }, uT: U.uT };
  const comets = eye(new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: cu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `uniform vec4 uC[${MAX_COMET}]; uniform vec3 uCA[${MAX_COMET}], uCB[${MAX_COMET}]; varying float vS, vY, vA, vN; vec3 path(int i, float x){ vec3 a = uCA[i], b = uCB[i], m = normalize(a + b + vec3(0., .34, 0.)); return normalize(mix(mix(a, m, x), mix(m, b, x), x)); }
      void main(){ int i = int(position.x + .5); vec4 c = uC[i]; float h = c.x, x = h - position.y * .46; x = max(x, -.02); vec3 d = path(i, x), t = normalize(path(i, x + .01) - d), n = normalize(cross(t, d)); float w = mix(15., 40., position.y) * (position.y < .03 ? position.y / .03 : 1.); vS = position.y; vY = position.z; vA = c.y; vN = x * c.z;
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * 1700. + n * position.z * w * step(.0001, c.y), 1.); }`,
    fragmentShader: `${PW} uniform float uT; varying float vS, vY, vA, vN; void main(){ float core = exp(-vY * vY * 26.) * exp(-vS * 4.5), veil = exp(-vY * vY * 3.) * exp(-vS * 3.2) * .28, bq = (fract(vN + .5) - .5) / .13, bead = exp(-bq * bq) * step(.4, vN) * exp(-vY * vY * 14.) * exp(-vS * 2.), head = exp(-vS * vS * 1500.) * exp(-vY * vY * 5.);       // (a bead stays where its note sounded)
        vec3 c = vec3(1., .86, .62) * core * 1.6 + vec3(.52, .66, 1.) * veil * 1.5 + vec3(1., .74, .34) * bead * 1.5 + vec3(2.4, 2.1, 1.6) * head; gl_FragColor = vec4(c * vA, 1.); }` }))); comets.renderOrder = 4; comets.name = 'comets';

  // ---- the hoop, and the sun on it ----
  const e1 = new THREE.Vector3(Math.sin(AXIS) * ORR.D, 150, -Math.cos(AXIS) * ORR.D).normalize(), e2 = new THREE.Vector3(-.6, .8, 0).addScaledVector(e1, -new THREE.Vector3(-.6, .8, 0).dot(e1)).normalize(), ax = new THREE.Vector3().crossVectors(e1, e2).normalize();
  const hoop = new THREE.Mesh(weld([gearRing(ORR.SUN + 9, ORR.SUN + 16, ORR.SUN + 24, 360, -7, 7, 1), gearRing(ORR.SUN + 5, ORR.SUN + 9, ORR.SUN + 9.01, 240, -10, -6), gearRing(ORR.SUN + 5, ORR.SUN + 9, ORR.SUN + 9.01, 240, 6, 10)]), litMat(U, { color: 0xb07a34, rough: .36, grain: .2, glow: 'uHor * .10' }));
  hoop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax); hoop.position.z = ORR.zS; hoop.name = 'hoop'; hoop.userData.boxes = []; hoop.frustumCulled = false; group.add(hoop);
  const uOn = f1(0), bead = new THREE.Mesh(new THREE.IcosahedronGeometry(20, 2), new THREE.ShaderMaterial({ uniforms: { ...U, uOn }, fog: false, vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uOn; varying vec3 vP; void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float f = abs(dot(n, normalize(cameraPosition - vP))); gl_FragColor = vec4(mix(vec3(.05, .05, .09) * (.4 + f), vec3(3.4, 2.5, 1.5) * (.55 + .6 * f), uOn), 1.); }` }));
  const cage = new THREE.Mesh(weld([0, 1, 2].map(i => new THREE.TorusGeometry(27, 1.3, 8, 40).rotateY(i * Math.PI / 3)).concat([new THREE.TorusGeometry(27, 1.6, 8, 40).rotateX(Math.PI / 2), new THREE.CylinderGeometry(3, 5, 12, 16).translate(0, 31, 0), bar([-9, 34, 0], [9, 34, 0], 5)])), litMat(U, { color: 0xc08a3c, grain: 0, glow: 'uSunJ * .25' }));
  const sun = new THREE.Group(); sun.add(bead, cage); sun.name = 'sun'; group.add(far(sun));
  const uFl = f1(0), halo = eye(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uC: U.uSunP, uOn, uFl }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `uniform vec3 uC; uniform float uFl; varying vec2 vQ; void main(){ vQ = position.xy; vec4 c = viewMatrix * vec4(uC, 1.); c.xy += position.xy * (230. + 330. * uFl); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `${PW} uniform float uOn, uFl; varying vec2 vQ; void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x), f = max(0., 1. - r); f *= f; float ray = pw(abs(cos(a * 3. + .3)), 60.) + .6 * pw(abs(cos(a * 2. - .5)), 90.); vec3 c = vec3(1., .72, .42) * (f * f * .35 + exp(-r * r * 60.) * .8) + vec3(1., .82, .6) * ray * f * f * (.18 + 1.1 * uFl) * exp(-r * 2.); gl_FragColor = vec4(c * uOn, 1.); }` }))); halo.name = 'halo'; halo.renderOrder = 5;

  const S0 = NF + nodes.length, W0 = segs.length, v = new THREE.Vector3(); let pulses = null, nC = 0;
  const CA = [[-70, 12], [46, 27], [-20, 31], [-48, 14], [-62, 9], [-62, 14], [62, 44], [-40, 12]], CB = [[-8, 40], [-14, 11], [20, 9], [42, 38], [25, 43], [30, 46], [-28, 16], [34, 44]];
  return { group, uStars, KEYS,
    score(S){ // the tune, written across the sky behind the belt: along with time, up with pitch
      const T = S.stars, n = T.length, lo = Math.min(...T.map(s => s.m)), hi = Math.max(...T.map(s => s.m), lo + 1), a = n ? T[0].t : 0, b = n ? T.at(-1).t + T.at(-1).d : 1, pt = T.map((s, i) => new THREE.Vector3(...dirOf(-72 + 126 * (n > 1 ? (T[i].t - a) / (T.at(-1).t - a) : 0), 19 + 15 * (s.m - lo) / (hi - lo))));
      for (let i = 0; i < MAX_TUNE; i++){ if (i < n){ sD.setXYZW(S0 + i, pt[i].x, pt[i].y, pt[i].z, 12 + 5 * Math.min(1, T[i].d / .5)); sG.setY(S0 + i, (T[i].t - a) / (b - a) - .0001); } else { sD.setW(S0 + i, 0); sG.setY(S0 + i, 9); }
        if (i < n - 1){ wA.setXYZW(W0 + i, pt[i].x, pt[i].y, pt[i].z, (T[i].t - a) / (b - a)); wB.setXYZW(W0 + i, pt[i + 1].x, pt[i + 1].y, pt[i + 1].z, (T[i + 1].t - a) / (b - a)); } else { wA.setXYZW(W0 + i, 0, 1, 0, 9); wB.setXYZW(W0 + i, 0, 1, .01, 9.1); } }
      sD.needsUpdate = sG.needsUpdate = wA.needsUpdate = wB.needsUpdate = true;
      nC = S.comets.length; S.comets.forEach((c, i) => { cu.uCA.value[i].set(...dirOf(...CA[i % 8])); cu.uCB.value[i].set(...dirOf(...CB[i % 8])); }); },
    /** pulses: key → { first, at, P } of each machine that plays */
    place(map){ pulses = map; },
    update(S, t, L, on){
      const x = S.tau(t), o = S.out(t); uStars.value = L.stars; uArr.value = S.arrive(t); uDraw.value[0] = S.tune(t); uLit.value[0] = -.12 + .5 * (S.tune(t) > 0 && S.tune(t) < 1 ? 1 : 0) + .8 * Math.max(0, Math.min(1, (x - S.at(S.F.end)) * 2)) * o;
      const all = x >= S.at(S.F.end) ? Math.min(1, (x - S.at(S.F.end)) * 4) : 0;
      KEYS.forEach((k, i) => { const p = pulses?.[k]; uDraw.value[i + 1] = p ? Math.max(0, Math.min(1, (x - p.first) / 4.5)) * o : 0; uLit.value[i + 1] = p && x >= p.first ? Math.max(.75 * p.pulse.at(t), all) : 0; });
      for (let i = 0; i < MAX_COMET; i++){ const c = S.comets[i], q = cu.uC.value[i]; if (!c || i >= nC){ q.set(0, 0, 0, 0); continue; } const u = (x - c.t0) / (c.t1 - c.t0), h = S.comet(i, t); q.set(h, u < 0 || u > 2.2 ? 0 : Math.min(1, u * 12) * (u < 1 ? 1 : Math.exp(-(u - 1) * 3.2)), c.on.length, 0); }
      const th = S.sunTheta(t); v.copy(e1).multiplyScalar(Math.cos(th) * ORR.SUN).addScaledVector(e2, Math.sin(th) * ORR.SUN); v.z += ORR.zS; U.uSunP.value.copy(v); sun.position.copy(v); sun.quaternion.setFromUnitVectors(_y.set(0, 1, 0), v.set(-Math.sin(th) * e1.x + Math.cos(th) * e2.x, -Math.sin(th) * e1.y + Math.cos(th) * e2.y, -Math.sin(th) * e1.z + Math.cos(th) * e2.z).normalize());
      uOn.value = on; uFl.value = S.flash(t); uHalo.value = on; const b = S.beats(t); uCorona.value = on * Math.max(0, Math.min(1, (b - S.F.hymn) / 24)) * (1 - Math.max(0, Math.min(1, (th - .45) / .6)));
    } };
}
const _y = new THREE.Vector3();
