import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { MAX_VINE, MAX_LEAF } from './skygarden-score.js';
import { SKYLIGHT } from './skygarden-house.js';
import { makeSpine, SPINE } from '../album/spine.js';
/* ============================================================
   THE VINE: the tune, growing. Two stems climb the album's spine in opposite turns. The right-handed one
   carries the MELODY, a blossom a note, coloured by pitch (low = wine and rose, high = cream and lilac), its size
   the note's length; the left-handed one carries the WALKING HAND, a gold-green leaf a note. One turn is eight
   beats, so where the piece sets three against two you can count three flowers against two leaves in
   the same arc. The tips arrive at each node on its note. By the last bar the piece hangs there in flower.
   ============================================================ */
export const VINE = { x: 0, z: -34, R: 7.6, y0: -4.5, H: 112 };
const TAU = Math.PI * 2;
/** where the melody's stem is, f = 0..1 of the way through the song (k = 1), or the walking hand's (k = -1) */
export function stemAt(f, k, beats, out){ const a = Math.PI / 2 + k * (f * beats / 8 * TAU), r = VINE.R * (1 - .18 * f) + .35 * Math.sin(f * 90); out[0] = VINE.x + Math.cos(a) * r; out[1] = VINE.y0 + VINE.H * f; out[2] = VINE.z + Math.sin(a) * r; out[3] = a; return out; }

/* a flower's petals, each a cupped tongue; the vertex shader opens them: aB = (petal angle, along 0..1, across -1..1, row) */
export function blossomGeometry(petals = 6, rows = 2, nl = 5, na = 4, stamens = 9){
  const b = [], p = [], ix = [];
  for (let r = 0; r < rows; r++) for (let k = 0; k < petals; k++){ const a = (k + r * .5) / petals * TAU, o = b.length / 4; for (let i = 0; i <= nl; i++) for (let j = 0; j <= na; j++){ b.push(a, i / nl, j / na * 2 - 1, r); p.push(0, 0, 0); }
    for (let i = 0; i < nl; i++) for (let j = 0; j < na; j++){ const q = o + i * (na + 1) + j; ix.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); } }
  // the heart: a ring of stamens
  for (let k = 0; k < stamens; k++){ const a = k / stamens * TAU, o = b.length / 4; for (const [l, w] of [[0, -.3], [0, .3], [1, .5], [1, -.5]]){ b.push(a, l, w, 5); p.push(0, 0, 0); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4)); g.setIndex(ix); return g;
}
export const GLSL_BLOOM = /* glsl */`
  float bloomF(float u){ u = clamp(u, 0., 1.); float s = u * u * u * (u * (6. * u - 15.) + 10.); return s + .34 * u * u * (1. - u) * (1. - u) * (u - .32) * 6.; }
  /* one petal of a flower that is o open: along l, across w, about an axis +y → place, and its normal */
  void petalV(vec4 B, float o, out vec3 P, out vec3 N){
    float c = cos(B.x), s = sin(B.x), l = B.y, w = B.z;
    if (B.w > 4.){ float h = .34 * l, r = .05 + .16 * l * o; P = vec3(c * r - s * w * .05, h, s * r + c * w * .05); N = vec3(0., 1., 0.); return; }
    float f0 = mix(1.50, B.w < .5 ? .30 : .74, o), f1 = mix(1.95, B.w < .5 ? -.35 : .35, o), m = mix(f0, f1, l * .5), e = mix(f0, f1, l), L = B.w < .5 ? 1. : .74;
    vec2 q = vec2(cos(m), sin(m)) * l * L; float wd = .40 * pow(sin(3.14159 * pow(clamp(l, .02, 1.), .72) * .93 + .06), .8) * L, cup = w * w * .16 * (1. - .4 * o) * l;
    vec2 nn = vec2(-sin(e), cos(e)); q += nn * cup; q.x += .06; float t = w * wd; P = vec3(c * q.x - s * t, q.y, s * q.x + c * t); N = normalize(vec3(c * nn.x, nn.y, s * nn.x) - vec3(-s, 0., c) * w * .5); }`;

/* a leaf, or a frond's leaflet: aB = (along, across) of a pointed blade */
export function leafGeometry(nl = 5, na = 2){ const b = [], p = [], ix = []; for (let i = 0; i <= nl; i++) for (let j = 0; j <= na; j++){ b.push(i / nl, j / na * 2 - 1); p.push(0, 0, 0); } for (let i = 0; i < nl; i++) for (let j = 0; j < na; j++){ const q = i * (na + 1) + j; ix.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 2)); g.setIndex(ix); return g; }
const TAIL = `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
`;
const BASIS = `mat3 basisY(vec3 y){ vec3 a = abs(y.y) < .95 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), x = normalize(cross(a, y)); return mat3(x, y, cross(x, y)); }`;

/** pitch → a flower's colour (linear): wine, rose, coral, shell, cream, lilac, violet */
const RAMP = [[.30, .015, .075], [.62, .05, .16], [.86, .17, .17], [.92, .42, .30], [.95, .74, .52], [.72, .50, .86], [.36, .20, .78]];
export function pitchColor(midi, out){ const x = Math.max(0, Math.min(.9999, (midi - 54) / 36)) * (RAMP.length - 1), i = Math.floor(x), f = x - i; for (let k = 0; k < 3; k++) out[k] = RAMP[i][k] + (RAMP[i + 1][k] - RAMP[i][k]) * f; return out; }

/* instanced flowers: aP = place, size · aN = facing, when it opens · aC = colour, how long it takes · aM = which machine (-1: none) */
export function flowers(shared, max, name, uPulse = null, geo = blossomGeometry()){
  const u = { ...shared, uTau: { value: -9 }, uOut: { value: 1 }, uPulse: uPulse || { value: new Float32Array(24) } }, base = geo, g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  const A = {}; for (const k of ['aP', 'aN', 'aC']){ A[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute(k, A[k]); } A.aM = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('aM', A.aM); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec4 aB, aP, aN, aC; attribute float aM; uniform float uTau, uOut, uT; uniform float uPulse[24]; varying vec3 vN, vW, vC; varying float vL, vHot, vRow, vA; ${GLSL_BLOOM} ${BASIS}
      void main(){ float d = uTau - aN.w, o = bloomF(d / aC.w + .28) * uOut, pu = aM > -.5 ? uPulse[int(aM + .5)] : 0.; float shut = 1. - o; vHot = (d > -.02 ? exp(-max(d, 0.) * 1.7) : 0.) * uOut + pu * o * .8; o = clamp(o * (.86 + .14 * pu) + .05 * sin(uT * .9 + aP.x) * o, 0., 1.08);
        vec3 P, N; petalV(aB, o, P, N); float bud = smoothstep(-2.2, -.2, d) * .55 * uOut, sz = aP.w * mix(bud, 1. + .16 * vHot, clamp(o, 0., 1.)); mat3 R = basisY(normalize(aN.xyz + vec3(.05 * sin(uT * 1.1 + aP.y), .04 * sin(uT * .8 + aP.x * 2.), 0.)));
        vW = aP.xyz + R * P * sz; vN = R * N; vC = aC.rgb; vL = aB.y; vRow = aB.w; vA = aB.z; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: SKYLIGHT + `varying vec3 vN, vW, vC; varying float vL, vHot, vRow, vA; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.) n = -n;
        vec3 b = mix(vC * vec3(1.05, .62, .72), mix(vC, vec3(1., .9, .82), .16), smoothstep(.0, .75, vL)); b *= .86 + .14 * cos(vA * 16.) * (1. - vL); b = mix(b, vC * .55 + vec3(.25, .22, .04), smoothstep(.22, .0, vL)); if (vRow > 4.) b = vec3(1., .62, .12) * (.5 + .7 * vL);
        vec3 c = daylit(b, n, v, 1.1); c += b * vHot * 1.15 + vec3(1., .8, .45) * vHot * .22 * (1. - vL); gl_FragColor = vec4(air(c, vW), 1.); ${TAIL} }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.boxes = []; m.name = name; let n = 0;
  return { m, u, A, max, begin(){ n = 0; }, add(x, y, z, s, nx, ny, nz, t, r, gg, b, dur, who = -1){ if (n >= max) return; A.aP.setXYZW(n, x, y, z, s); A.aN.setXYZW(n, nx, ny, nz, t); A.aC.setXYZW(n, r, gg, b, dur); A.aM.setX(n, who); n++; }, end(){ g.instanceCount = n; for (const a of Object.values(A)) a.needsUpdate = true; return n; } };
}
/* instanced leaves: aP = place, size · aN = which way it points, birth (progress f or a time) · aC = colour, droop · aS = width, kind (0 grows with f, 1 is a note, 2 always there), roll */
export function leaves(shared, max, name, geo = leafGeometry()){
  const u = { ...shared, uGrow: { value: 0 }, uTau: { value: -9 }, uOut: { value: 1 } }, base = geo, g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  const A = {}; for (const k of ['aP', 'aN', 'aC', 'aS']){ const n = k === 'aS' ? 3 : 4; A[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); g.setAttribute(k, A[k]); } g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec2 aB; attribute vec4 aP, aN, aC; attribute vec3 aS; uniform float uT, uGrow, uTau, uOut; varying vec3 vN, vW, vC; varying float vHot, vL, vA; ${GLSL_BLOOM}
      void main(){ float d = uTau - aN.w, k = aS.y, o = k > 1.5 ? 1. : k > .5 ? bloomF(d / .5 + .25) * uOut : smoothstep(0., .02, uGrow - aN.w) * uOut; vHot = k > .5 && k < 1.5 ? step(0., d) * exp(-max(d, 0.) * 2.) * uOut : 0.;
        float l = aB.x, w = aB.y, sway = sin(uT * 1.15 + aP.x * .35 + aP.z * .27) * .5 + sin(uT * 2.3 + aP.x * 1.3) * .2; vec3 f = normalize(aN.xyz), up = vec3(0., 1., 0.), sd = normalize(cross(f, abs(f.y) > .97 ? vec3(1., 0., 0.) : up)), nn = cross(sd, f); { float cr = cos(aS.z), sr = sin(aS.z); vec3 s2 = sd * cr + nn * sr; nn = nn * cr - sd * sr; sd = s2; }
        float dr = aC.w + (1. - o) * 1.2 + .06 * sway, wd = aS.x * pow(sin(3.14159 * pow(clamp(l, .015, 1.), .62) * .965 + .03), .9);
        vec3 p = (f * (l - dr * dr * l * l * l * .16) - vec3(0., 1., 0.) * dr * l * l * .5) + sd * w * wd * (.35 + .65 * o) + nn * (abs(w) * wd * .45 + .03 * sin(l * 15.) * abs(w)) + sd * sway * .035 * l;
        vW = aP.xyz + p * aP.w * o; vN = normalize(nn + sd * -sign(w) * .4 + up * dr * l * .3); vC = aC.rgb; vL = l; vA = w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: SKYLIGHT + `varying vec3 vN, vW, vC; varying float vHot, vL, vA; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.) n = -n;
        float vein = smoothstep(.10, .02, abs(vA)) * .5 + .25 * smoothstep(.35, .5, abs(fract(vL * 7. - abs(vA) * 1.6) - .5)); vec3 b = vC * (1. + .55 * vein) * (.72 + .4 * vL); float gl = pow(max(dot(reflect(v, n), uSun), 0.), 14.);
        vec3 c = daylit(b, n, v, 1.5) + vec3(.55, .60, .50) * gl * .22 + b * vHot * 2.2 + vec3(1., .8, .3) * vHot * .12; gl_FragColor = vec4(air(c, vW), 1.); ${TAIL} }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.boxes = []; m.name = name; let n = 0;
  return { m, u, A, max, begin(){ n = 0; }, add(x, y, z, s, fx, fy, fz, t, r, gg, b, droop, wide, kind, roll = 0){ if (n >= max) return; A.aP.setXYZW(n, x, y, z, s); A.aN.setXYZW(n, fx, fy, fz, t); A.aC.setXYZW(n, r, gg, b, droop); A.aS.setXYZ(n, wide, kind, roll); n++; }, end(){ g.instanceCount = n; for (const a of Object.values(A)) a.needsUpdate = true; return n; } };
}

export function makeVine(floor, shared, envMap){
  const group = new THREE.Group(); group.name = 'vine';
  const spine = makeSpine({ envMap, floor: floor - .1, top: 176, brass: new THREE.MeshStandardMaterial({ color: 0xf0b550, metalness: .62, roughness: .26, envMap, envMapIntensity: 1.3, emissive: 0x6a4410, emissiveIntensity: .55 }), iron: new THREE.MeshStandardMaterial({ color: 0x3b6a5a, metalness: .5, roughness: .45, envMap, envMapIntensity: .6 }) });
  spine.group.position.set(VINE.x, 0, VINE.z); group.add(spine.group);
  { const b = [[VINE.x - 6, VINE.x + 6, floor, 176, VINE.z - 6, VINE.z + 6]]; spine.group.traverse(o => { if (o.isMesh) o.userData.boxes = b; }); }
  // …and on, up out of sight (the next world hangs above) and down through the cloud
  const far = [], fl2 = (y0, y1) => { const g = new THREE.CylinderGeometry(SPINE.R, SPINE.R, y1 - y0, 48, 1, true).translate(0, (y0 + y1) / 2, 0); far.push(g); for (let y = y0 + 12; y < y1; y += 27) far.push(new THREE.CylinderGeometry(SPINE.R * 1.2, SPINE.R * 1.2, 1.6, 40).translate(0, y, 0)); };
  fl2(176, 1200); fl2(-720, -72); const farM = new THREE.Mesh(mergeGeometries(far), spine.brass); far.forEach(g => g.dispose()); farM.position.set(VINE.x, 0, VINE.z); farM.frustumCulled = false; farM.userData.boxes = []; farM.name = 'spine-far'; group.add(farM);
  // the stems: a tube whose radius dies at the growing tip. aF = how far along
  const NSEG = 1500, SEC = 7, su = { ...shared, uGrow: { value: 0 }, uOut: { value: 1 } };
  const pos = new Float32Array(2 * (NSEG + 1) * SEC * 3), nor = new Float32Array(pos.length), aF = new Float32Array(2 * (NSEG + 1) * SEC), ix = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < NSEG; i++) for (let j = 0; j < SEC; j++){ const o = k * (NSEG + 1) * SEC, a = o + i * SEC + j, b = o + i * SEC + (j + 1) % SEC; ix.push(a, a + SEC, b, b, a + SEC, b + SEC); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); sg.setAttribute('aF', new THREE.BufferAttribute(aF, 1)); sg.setIndex(ix);
  const stem = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: su, fog: false,
    vertexShader: `attribute float aF; uniform float uGrow, uOut; varying vec3 vN, vW; varying float vTip; void main(){ float g = uGrow * 1.002 - aF, r = .30 * (1. - .45 * aF) * smoothstep(-.0005, .022, g) * uOut; vTip = exp(-max(g, 0.) * 130.); vN = normal; vW = position + normal * r; if (g < -.001) vW = position * 0. + vec3(0., -900., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: SKYLIGHT + `varying vec3 vN, vW; varying float vTip; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); vec3 c = daylit(mix(vec3(.11, .15, .05), vec3(.30, .52, .12), vTip), n, v, .6) + vec3(.9, .85, .30) * vTip * .5; gl_FragColor = vec4(c, 1.); ${TAIL} }` }));
  stem.frustumCulled = false; stem.userData.boxes = []; stem.name = 'stems'; group.add(stem);
  const fl = flowers(shared, MAX_VINE, 'tune'), lf = leaves(shared, MAX_LEAF + 2600, 'vine-leaves'); group.add(fl.m, lf.m);

  return { group, spine, stem, flowers: fl, leaves: lf,
    score(S){ const B = S.loopBeats, R = rng(88), a = [0, 0, 0, 0], b = [0, 0, 0, 0], col = [0, 0, 0], T = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3();
      for (let k = 0; k < 2; k++) for (let i = 0; i <= NSEG; i++){ const f = i / NSEG, sgn = k ? -1 : 1; stemAt(f, sgn, B, a); stemAt(f + .0004, sgn, B, b); T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); N.set(Math.cos(a[3]), 0, Math.sin(a[3])); U.crossVectors(T, N).normalize(); N.crossVectors(U, T);
        for (let j = 0; j < SEC; j++){ const q = j / SEC * TAU, c = Math.cos(q), s = Math.sin(q), o = (k * (NSEG + 1) + i) * SEC + j; pos.set([a[0], a[1], a[2]], o * 3); nor.set([N.x * c + U.x * s, N.y * c + U.y * s, N.z * c + U.z * s], o * 3); aF[o] = f; } }
      for (const k of ['position', 'normal', 'aF']) sg.attributes[k].needsUpdate = true;
      fl.begin(); for (const n of S.vine){ stemAt(n.f, 1, B, a); const c = Math.cos(a[3]), s = Math.sin(a[3]), sz = 1.15 + .62 * Math.min(2, n.d) + .35 * n.v; pitchColor(n.midi, col); fl.add(a[0] + c * .55, a[1] + .25, a[2] + s * .55, sz, c, .42, s, n.t, ...col, Math.max(.45, Math.min(2.2, n.d * 1.1))); } fl.end();
      lf.begin(); for (const n of S.leaves){ stemAt(n.f, -1, B, a); const c = Math.cos(a[3] + .3), s = Math.sin(a[3] + .3); lf.add(a[0], a[1], a[2], 2.5 + 1.1 * n.v, c, .55, s, n.t, .34, .46, .06, .6, .36, 1); }
      for (let i = 0; i < 2600; i++){ const f = (i + R()) / 2600, sgn = i % 3 ? 1 : -1; stemAt(f, sgn, B, a); const q = a[3] + (R() - .5) * 2.6, c = Math.cos(q), s = Math.sin(q), g = R(); lf.add(a[0], a[1] + (R() - .5) * .5, a[2], 1.1 + 1.1 * R(), c, -.1 + .9 * (R() - .35), s, f, .045 + .07 * g, .14 + .13 * g, .035 + .03 * R(), .5 + .5 * R(), .30 + .12 * R(), 0); }
      lf.end(); },
    update(t, S){ const g = S.grow(t), o = S.out(t), x = t < 0 ? -9 : S.tau(t); su.uGrow.value = lf.u.uGrow.value = g; su.uOut.value = fl.u.uOut.value = lf.u.uOut.value = o; fl.u.uTau.value = lf.u.uTau.value = x; spine.update(t / S.beat); },
    dispose(){ spine.dispose(); } };
}
export { SPINE };
