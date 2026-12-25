import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { SW, SWH } from './hive-score.js';
import { WAX } from './hive-wax.js';
/* ============================================================
   THE SWARM and THE BUMBLEBEE.
   Every bee of the swarm flies the bumblebee's own path, a little late and a little to one side: when she stops dead the
   swarm piles into her, when she dashes it is pulled out like a string. Asleep, they sit on the comb. For the peak
   they play at being ONE bee, thirty-six units long, gold bands lit and black bands not, and the swatter bursts it.
   All of it happens in the vertex shader, from the path (a small float texture) and the time.
   ============================================================ */
export const SWARM = 1500;
const BODY = { black: 0, gold: 1, wing: 2, eye: 3, leg: 4 };

/** where bee i stands in the giant: { p: [x, y, z] in its frame (+z its nose), n, band, hinge (−1 / 1 for a wing) } */
export function giantForm(n = SWARM){
  const R = rng(404), out = [], G = 2.399963;
  const shell = (c, r, m, band, skip) => { for (let i = 0; i < m; i++){ const y = 1 - 2 * (i + .5) / m, a = i * G, q = Math.sqrt(1 - y * y), v = [q * Math.cos(a), q * Math.sin(a), y], p = [c[0] + v[0] * r[0], c[1] + v[1] * r[1], c[2] + v[2] * r[2]]; if (skip?.(v, p)) continue; out.push({ p, n: v, band: band(v, p), hinge: 0 }); } };
  const K = n / 1500;
  shell([0, 0, -9], [7.6, 7.2, 10.5], Math.round(560 * K), v => v[2] > .55 ? BODY.gold : v[2] > .12 ? BODY.black : v[2] > -.22 ? BODY.gold : v[2] > -.6 ? BODY.black : BODY.gold);   // abdomen
  shell([0, 1.4, 5.5], [6.6, 6.2, 6.4], Math.round(330 * K), v => v[2] > .25 ? BODY.gold : v[2] > -.45 ? BODY.black : BODY.gold);                                                // thorax
  shell([0, .2, 13.6], [4.4, 4.6, 3.6], Math.round(150 * K), v => Math.abs(v[0]) > .55 && v[1] > -.35 ? BODY.eye : BODY.black);                                                   // head
  for (const s of [-1, 1]){
    for (const [L, W, z, a] of [[19, 5.6, 6.5, .30], [12.5, 4.2, 1.5, -.32]]) for (let i = 0, m = Math.round((L > 15 ? 118 : 62) * K); i < m; i++){ const u = Math.sqrt((i + .5) / m), th = i * G, x = .5 + .5 * u * Math.cos(th), y = u * Math.sin(th) * Math.sin(Math.acos(Math.max(-1, Math.min(1, 2 * x - 1)))) ** .5 * .5; out.push({ p: [s * (2.6 + x * L), 7.2, z + y * W * 2 * .5 - x * L * a * .6], n: [0, 1, 0], band: BODY.wing, hinge: s }); }
    for (const [z, k] of [[9, .5], [5.5, 0], [1.5, -.6]]) for (let i = 0, m = Math.round(13 * K); i < m; i++){ const t = i / m; out.push({ p: [s * (3.6 + 4.4 * Math.sin(t * 2.2)), -3.8 - 7 * t, z + k * 7 * t], n: [s, 0, 0], band: BODY.leg, hinge: 0 }); }
    for (let i = 0, m = Math.round(12 * K); i < m; i++){ const t = i / m; out.push({ p: [s * (1.4 + 3.4 * t), 3.9 + 4.4 * Math.sin(t * 1.9), 15.5 + 5 * t], n: [0, 1, 0], band: BODY.leg, hinge: 0 }); }
  }
  while (out.length < n){ const e = out[Math.floor(R() * out.length)]; out.push({ ...e, p: e.p.map(v => v + (R() - .5) * 1.4) }); }
  // shuffled, so that whoever wakes first is spread all over it
  for (let i = out.length - 1; i > 0; i--){ const j = Math.floor(R() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.slice(0, n);
}

export function makeSwarm(air, seats){
  const group = new THREE.Group(); group.name = 'swarm'; const R = rng(5), n = SWARM, F = giantForm(n), rnd = [], dir = [], seat = [], sn = [], form = [], fn = [];
  const nS = Math.floor(seats.length / 6), flagS = [], restS = []; for (let i = 0; i < nS; i++) (seats[i * 6 + 5] ? flagS : restS).push(i);
  for (let i = 0; i < n; i++){ rnd.push(R(), R(), R(), R()); const y = 2 * R() - 1, a = R() * 6.2832, q = Math.sqrt(1 - y * y), k = .12 + 1.05 * R() ** .85; dir.push(q * Math.cos(a) * k, y * k, q * Math.sin(a) * k);
    const L = R() < .3 && flagS.length ? flagS : restS.length ? restS : flagS, o = (L[Math.floor(R() * L.length)] ?? 0) * 6; seat.push(seats[o] + (R() - .5) * 1.6, seats[o + 1] + (R() - .5) * 1.4, seats[o + 2] + (R() - .5) * .3); sn.push(seats[o + 3] || 0, 0, seats[o + 4] || 1); form.push(...F[i].p, F[i].hinge); fn.push(...F[i].n, F[i].band); }
  const data = new Float32Array(SW * SWH * 4), tex = new THREE.DataTexture(data, SW, SWH, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const u = { ...air, uPath: { value: tex }, uTau: { value: 0 }, uP: { value: 80 }, uG: { value: new THREE.Vector4(0, 46, -44, 0) }, uFlap: { value: 0 }, uNod: { value: 0 }, uBeat: { value: 0 } };
  const VS = WAX + /* glsl */`
    attribute vec4 aRnd, aForm, aFN; attribute vec3 aDir, aSeat, aSN, aCol; attribute float aWing;
    uniform sampler2D uPath; uniform float uTau, uP, uFlap, uNod; uniform vec4 uG;
    varying vec3 vP, vN, vC, vL; varying float vW, vG, vB, vF; varying vec2 vQ;
    vec4 row(float t, int off){ float x = clamp(t / uP, 0., .999999) * ${(SW * 2 - 1).toFixed(1)}, i = floor(x); int a = int(i), b = a + 1; vec4 A = texelFetch(uPath, ivec2(a % ${SW}, a / ${SW} + off), 0), B = texelFetch(uPath, ivec2(b % ${SW}, b / ${SW} + off), 0); return mix(A, B, x - i); }
    void main(){
      float lag = .16 + 1.9 * aRnd.x * aRnd.x; vec4 s0 = row(uTau - lag, 0), now = row(uTau, 2); vec4 s1 = row(uTau - lag, 2);
      float up = smoothstep(aRnd.y * .86, aRnd.y * .86 + .14, s0.w), g = smoothstep(0., 1., clamp(now.y * 1.7 - aRnd.w * .7, 0., 1.)) * step(.02, s0.w + now.y);
      float w = 1.6 + 2.2 * aRnd.z, ph = aRnd.w * 6.2832; vec3 e = normalize(aDir + vec3(1e-4)), e1 = normalize(cross(e, vec3(.31, 1., .17))), e2 = cross(e, e1); float len = length(aDir), sp = s1.x;
      float a = ph + uT * w; vec3 o = (e * cos(a) + e1 * sin(a)) * len * sp + e2 * sin(uT * 2.3 + ph * 3.) * sp * .25; o *= vec3(1.3, .82, 1.); vec3 od = (-e * sin(a) + e1 * cos(a)) * len * sp * w;
      vec3 pf = s0.xyz + o + .18 * vec3(sin(uT * 19. + ph * 7.), cos(uT * 23. + ph * 5.), sin(uT * 17. + ph)); pf.y = 9. + .5 * ((pf.y - 9.) + sqrt((pf.y - 9.) * (pf.y - 9.) + 9.));
      vec3 v = (row(uTau - lag + .03, 0).xyz - row(uTau - lag - .03, 0).xyz) / .06 + od * vec3(1.35, .62, .95);
      // sitting: head up, or not quite
      vec3 ps = aSeat, su = normalize(aSN), sf = normalize(vec3(sin(aRnd.z * 9.) * su.z, cos(aRnd.z * 9.) , -sin(aRnd.z * 9.) * su.x));
      // the giant: its frame, its wings beating about their hinges
      float cy = cos(uG.w), sy = sin(uG.w); vec3 q = aForm.xyz, qn = aFN.xyz; if (abs(aForm.w) > .5){ float fl = uFlap * aForm.w; vec2 d = q.xy - vec2(aForm.w * 2.6, 7.2); q.xy = vec2(aForm.w * 2.6, 7.2) + vec2(d.x * cos(fl) - d.y * sin(fl), d.x * sin(fl) + d.y * cos(fl)); }
      q *= 1.32; { float cn = cos(uNod), sn = sin(uNod); q.yz = vec2(q.y * cn - q.z * sn, q.y * sn + q.z * cn); qn.yz = vec2(qn.y * cn - qn.z * sn, qn.y * sn + qn.z * cn); }
      q += .22 * vec3(sin(uT * 13. + ph * 5.), cos(uT * 11. + ph * 9.), sin(uT * 12. + ph * 2.));
      vec3 pg = uG.xyz + vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy), gn = vec3(qn.x * cy + qn.z * sy, qn.y, -qn.x * sy + qn.z * cy), gf = normalize(vec3(sy, .001, cy));
      vec3 c = mix(mix(ps, pf, up), pg, g);
      vec3 f = normalize(mix(mix(sf, normalize(v + vec3(0., 0., 1e-3)), up), gf, g) + vec3(1e-4)), U = normalize(mix(mix(su, vec3(0., 1., 0.), up), gn, g) + vec3(0., 1e-4, 0.));
      vec3 X = normalize(cross(U, f)); U = cross(f, X); float s = 1.25 * (.8 + .4 * aRnd.x) * mix(1., 1.75, g);
      vec3 p = position; float fly = max(up, g); if (aWing > .5){ float sd = sign(p.x); vec3 h = vec3(sd * .12, .30, .12), d = p - h; float fold = 1. - fly; float an = 1.15 * fold * sd; d.xz = vec2(d.x * cos(an) + d.z * sin(an) * -1., d.x * sin(an) + d.z * cos(an)); p = h + d * vec3(1., 1., 1.); }
      vec3 wp = c + (X * p.x + U * p.y + f * p.z) * s; vP = wp; vN = normalize(X * normal.x + U * normal.y + f * normal.z); vC = aCol; vW = aWing; vG = g; vB = aFN.w; vF = fly; vQ = uv; vL = c;
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`;
  const FS = WAX + /* glsl */`
    varying vec3 vP, vN, vC, vL; varying float vW, vG, vB, vF; varying vec2 vQ; uniform float uBeat;
    void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float s = sunIn(vec3(vP.x * 1.6, vP.y, vP.z - 40.)), up = .5 + .5 * N.y;
      #ifdef WING
        float a = vQ.x; float ve = smoothstep(.06, 0., abs(fract(vQ.y * 3.) - .5) * .4) * .3; vec3 c = mix(vec3(.85, .74, .56), vec3(.55, .62, .85), .5 + .5 * sin(vQ.y * 9. + vP.x)) * (.10 + .25 * uSun + s); float wg = 1. - step(.5, abs(vB - 2.)), gd = 1. - step(.5, abs(vB - 1.)); c = mix(c, wg * vec3(1., .74, .40) * .5 + gd * vec3(1., .45, .04) * .8, vG); gl_FragColor = vec4(air(grade(c) * (1. - .3 * uUv) + uUv * vec3(.1, .25, .5), vP, cameraPosition, .0023), (.24 + ve) * mix(.45, 1.1, vF) * mix(1., wg + gd * .5, vG));
      #else
        float rim = pow(1. - max(dot(N, V), 0.), 2.5); vec3 k = vC; float band = vB;
        float gold = 1. - step(.5, abs(band - 1.)), black = 1. - step(.5, abs(band)), wing = 1. - step(.5, abs(band - 2.)), eye = 1. - step(.5, abs(band - 3.));
        k = mix(k, k * .06, vG * (black + eye * .7 + (1. - step(.5, abs(band - 4.))) * .8)); vec3 c = k * (vec3(.16, .20, .36) * uCrown * (.25 + .7 * up) + vec3(1., .66, .34) * (.10 + .24 * uSun)) + vec3(1., .60, .20) * rim * (s + .08) * .9 * mix(1., .35, vG * black);
        vec3 l = vG * (gold * vec3(1., .38, .02) * (.95 + .35 * uBeat) + wing * vec3(1., .74, .40) * .5 + eye * vec3(.9, .10, .02) * 1.2) * (.45 + .55 * max(dot(N, V), 0.));
        c *= 1. - .6 * vG * (gold + wing); c = grade(c) + gradeGlow(l) + uUv * vC.r * vec3(.05, .22, .42) * (1. - vG); gl_FragColor = vec4(air(c, vP, cameraPosition, .0023), 1.);
      #endif
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  // one honeybee, a unit and a bit long, nose along +z
  const S = (x, y, z, a, b, c, col, w = 9, h = 7) => { const g = new THREE.SphereGeometry(1, w, h).scale(a, b, c).translate(x, y, z), p = g.attributes.position, cc = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++){ q.set(typeof col === 'function' ? col(p.getZ(i)) : col); cc.set([q.r, q.g, q.b], i * 3); } g.setAttribute('aCol', new THREE.BufferAttribute(cc, 3)); return g; };
  const body = mergeGeometries([S(0, -.02, -.42, .24, .23, .46, z => (Math.floor((z + 2) * 7.5) % 2 ? '#c07a1c' : '#241206'), 10, 12), S(0, .02, .12, .24, .23, .24, '#7d5220'), S(0, -.04, .42, .16, .17, .13, '#2e1a0c')].concat([-1, 1].flatMap(s => [S(s * .12, -.01, .46, .07, .11, .08, '#0a0605', 6, 5), S(s * .22, -.24, .05, .03, .2, .03, '#2a1608', 5, 4), S(s * .22, -.24, -.14, .03, .2, .03, '#2a1608', 5, 4)])));
  const quadW = (sd, z, L, W, a) => { const g = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(L / 2, 1, W / 2).translate(L / 2, 0, 0).rotateY(a); if (sd < 0) g.scale(-1, 1, 1); g.translate(sd * .12, .30, z); g.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const wings = mergeGeometries([-1, 1].flatMap(s => [quadW(s, .12, .95, .46, .18), quadW(s, .0, .62, .34, .62)]));
  const inst = (src, wing) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'uv', 'aCol']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]); g.setAttribute('aWing', new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count).fill(wing), 1));
    const I = (k, a, s) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); I('aRnd', rnd, 4); I('aDir', dir, 3); I('aSeat', seat, 3); I('aSN', sn, 3); I('aForm', form, 4); I('aFN', fn, 4); g.instanceCount = n; return g; };
  const m1 = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }), m2 = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines: { WING: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const b1 = new THREE.Mesh(inst(body, 0), m1), b2 = new THREE.Mesh(inst(wings, 1), m2); for (const b of [b1, b2]){ b.frustumCulled = false; b.userData.boxes = []; group.add(b); } b1.name = 'bees'; b2.name = 'bee-wings'; b2.renderOrder = 2;
  const q = [0, 0, 0, 0, 0];
  return { group, tex, score(G){ data.set(G.swarm); tex.needsUpdate = true; u.uP.value = G.P; },
    update(t, G){ u.uTau.value = Math.max(0, G.tauOf(t)); G.giant(t, q); const bob = Math.sin(t / G.beat * Math.PI); u.uG.value.set(q[0], q[1] + .9 * bob, q[2], q[3]); u.uFlap.value = .15 + .62 * Math.sin(t / G.beat * Math.PI * 4); u.uNod.value = -.10 + .10 * Math.sin(t / G.beat * Math.PI); u.uBeat.value = Math.exp(-(t / G.beat % 1 + 1) % 1 * 3); } };
}

/* ---- SHE: a buff-tailed bumblebee, five units long and nearly as wide, in real fur (shells) ---- */
export function makeBumble(air, envMap){
  const group = new THREE.Group(); group.name = 'bumblebee'; const L = 18;
  const furU = { ...air }, geoFrom = (a, b, c, x, y, z, w = 28, h = 20) => new THREE.SphereGeometry(1, w, h).scale(a, b, c).translate(x, y, z);
  const src = mergeGeometries([geoFrom(1.42, 1.36, 1.28, 0, .10, .62), geoFrom(1.60, 1.48, 1.95, 0, -.16, -1.62), geoFrom(.78, .80, .62, 0, -.16, 1.98, 20, 14)]);
  const fg = new THREE.InstancedBufferGeometry(); fg.index = src.index; for (const k of ['position', 'normal']) fg.setAttribute(k, src.attributes[k]); fg.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: L }, (_, i) => i / (L - 1))), 1)); fg.instanceCount = L;
  const fur = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: furU, vertexShader: `attribute float aL; varying vec3 vP, vN, vO; varying float vL; void main(){ vec3 n = normalize(normal); float len = position.z > 1.75 ? .12 : .34; vec3 p = position + n * aL * len + vec3(0., -.10, -.16) * aL * aL * len * 2.; vO = position; vL = aL; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + /* glsl */`varying vec3 vP, vN, vO; varying float vL; float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ vec3 c0 = floor(vO * 17.); float h = h3(c0), r = length(fract(vO * 17.) - .5); if (vL > .02 && (h < vL * .86 || r > .62 * (1.15 - vL))) discard;
        float z = vO.z + .10 * (h - .5); vec3 blk = vec3(.022, .016, .013), yel = vec3(.86, .40, .022), wht = vec3(.66, .58, .46);
        vec3 k = z > 1.75 ? blk : z > .98 ? yel : z > -.55 ? blk : z > -1.35 ? yel : z > -2.45 ? blk : wht; k *= .55 + .75 * vL; k *= .8 + .4 * h;
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float up = .5 + .5 * N.y, rim = pow(1. - max(dot(N, V), 0.), 2.); vec3 key = normalize(vec3(.35, .75, .55));
        vec3 c = k * (vec3(.36, .42, .70) * uCrown * (.25 + .8 * up) + vec3(1., .76, .46) * (.26 + .36 * uSun) + vec3(1., .92, .78) * .62 * max(dot(N, key), 0.)) + (k * .45 + .03) * vec3(1., .62, .26) * rim * (.25 + .8 * uSun) * (.4 + .6 * vL);
        c = mix(c, grade(c) + k * vec3(.05, .16, .3), .72 * uUv) * step(0., 1.); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); fur.frustumCulled = false; fur.userData.boxes = []; group.add(fur);
  const dark = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: .22, metalness: .35, envMap, envMapIntensity: 1.6 }), bas = new THREE.MeshStandardMaterial({ color: 0xe8871a, roughness: .7, emissive: 0x6a2c02, emissiveIntensity: .5 });
  const seg = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return new THREE.CylinderGeometry(r1, r0, d.length(), 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
  const still = [], legs = [];
  for (const s of [-1, 1]){ still.push(new THREE.SphereGeometry(1, 20, 16).scale(.30, .50, .36).rotateY(s * .35).translate(s * .62, -.02, 2.22), seg([s * .22, .30, 2.52], [s * .42, .86, 2.95], .055, .05), seg([s * .42, .86, 2.95], [s * .78, .72, 3.62], .05, .07));
    for (const [z, k] of [[1.15, .35], [.45, .05], [-.25, -.45]]) legs.push([s, z, k]); }
  still.push(new THREE.ConeGeometry(.16, .5, 10).rotateX(Math.PI * .85).translate(0, -.85, 2.35)); const face = new THREE.Mesh(mergeGeometries(still), dark); face.userData.boxes = []; group.add(face);
  const glint = new THREE.Mesh(mergeGeometries([-1, 1].flatMap(s => [new THREE.SphereGeometry(.075, 10, 8).translate(s * .80, .24, 2.47), new THREE.SphereGeometry(.035, 8, 6).translate(s * .70, .02, 2.57)])), new THREE.MeshBasicMaterial({ color: 0xfff2dc })); glint.userData.boxes = []; group.add(glint);
  const legM = legs.map(([s, z, k]) => { const g = mergeGeometries([seg([0, 0, 0], [s * .75, -.35, k * .5], .11, .09), seg([s * .75, -.35, k * .5], [s * .95, -1.15, k * 1.2], .09, .06), seg([s * .95, -1.15, k * 1.2], [s * 1.15, -1.45, k * 1.2 + .25], .05, .035)]), m = new THREE.Mesh(g, dark); m.position.set(s * .8, -.85, z); m.userData.boxes = []; m.userData.s = s; m.userData.i = z; group.add(m); if (k < -.4){ const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10).scale(.22, .34, .26), bas); b.position.set(s * .92, -.85, k * .95); b.userData.boxes = []; m.add(b); } return m; });
  const wm = new THREE.ShaderMaterial({ uniforms: { ...air, uBlur: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vP; varying vec2 vQ; void main(){ vQ = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + `uniform float uBlur; varying vec3 vP; varying vec2 vQ; void main(){ vec2 q = vQ * 2. - 1.; float r = length(q), v = smoothstep(.045, .0, abs(fract(q.y * 2.2 + q.x * .7) - .5) * .35) * smoothstep(-1., .2, -q.x) + smoothstep(.10, .0, abs(r - .95)) * .8; vec3 c = mix(vec3(.80, .74, .66), vec3(.62, .74, 1.), .5 + .5 * sin(q.x * 5. + q.y * 7. + uT * .7)) * (.5 + .7 * uSun); c = mix(c, vec3(.4, .8, 1.3), uUv * .6);
      gl_FragColor = vec4(c, (.20 + .42 * v) * mix(1., .55, uBlur));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const wg = (l, w) => new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(l / 2, 1, w / 2).translate(l / 2 + .1, 0, 0), g1 = wg(3.9, 1.7), g2 = wg(2.6, 1.3);
  const wing = [-1, 1].flatMap(s => [0, 1, 2].flatMap(gh => [[g1, .75, .1], [g2, .05, .42]].map(([g, z, a]) => { const piv = new THREE.Group(), m = new THREE.Mesh(g, wm); piv.position.set(s * .5, 1.28, z); m.userData.boxes = []; m.renderOrder = 3; piv.scale.x = s; piv.add(m); piv.userData = { s, gh, a }; group.add(piv); return piv; })));
  const o = new Float32Array(8), e = new THREE.Euler(0, 0, 0, 'YXZ'); group.scale.setScalar(1.15);
  return { group, o, update(t, G){ G.bee(t, o); group.position.set(o[0], o[1], o[2]); e.set(o[4], o[3], o[5]); group.quaternion.setFromEuler(e); const w = o[6], k = 1.15; group.scale.set(k * (2 - o[7]), k * (2 - o[7]), k * o[7]); wm.uniforms.uBlur.value = w;
      for (const p of wing){ const { gh, a } = p.userData, ph = Math.sin(t * 2 * Math.PI * 21.7 + gh * 2.1), f = w * ph * .85 + .12; p.visible = gh === 0 || w > .15; p.rotation.set(0, (a + (1 - w) * (1.15 - a * .5)) * p.userData.s, f * p.userData.s * (.3 + .7 * w)); }
      for (const l of legM){ const hang = w * .5; l.rotation.set(.35 * hang + .10 * Math.sin(t * 9 + l.userData.i * 3) * w, 0, l.userData.s * (-.35 * hang)); } } };
}
