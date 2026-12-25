import * as THREE from 'three';
import { rng } from './common.js';
import { SUN, GLSL_TRACERY } from './skygarden-house.js';
import { HOUSE, WHORL } from './skygarden-score.js';
/* ============================================================
   OUTSIDE: nine in the morning above the weather. One dome (zenith blue, a gold side, high cirrus), a sea of
   cloud with real relief, towers of cumulus standing in it, other gardens still in bud on their own stems a
   kilometre off, and paper kites on long threads: the bass has hold of the other end, a kite a note. Each of the
   house's three openings pushes a ring out over the cloud. While the house is shut all of it is a rumour in the glass.
   ============================================================ */
export const SEA_Y = -150;
const NOISE = GLSL_TRACERY + `float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }`;
export const GLSL_SKY = /* glsl */`
  vec3 skyCol(vec3 d, vec3 sun){ float y = d.y, m = max(dot(d, sun), 0.);
    vec3 c = mix(vec3(.13, .33, .54), vec3(.014, .090, .330), smoothstep(-.02, .50, y)); c = mix(c, vec3(1.02, .56, .24), exp(-max(y, 0.) * 11.) * (.10 + .74 * pow(.5 + .5 * dot(normalize(d.xz + 1e-4), normalize(sun.xz)), 3.)));
    return c + vec3(1., .74, .42) * (pow(m, 7.) * .28 + pow(m, 60.) * .35) + vec3(1.6, 1.4, 1.) * smoothstep(.9991, .9995, m); }`;

export function makeSky(){
  const group = new THREE.Group(); group.name = 'sky'; const R = rng(404);
  const u = { uSun: { value: SUN }, uT: { value: 0 }, uMist: { value: 0 }, uPush: { value: new THREE.Vector3(-1, -1, -1) }, uTug: { value: Array.from({ length: 4 }, () => new THREE.Vector3(99, 0, 0)) } }, tug = new Float32Array(12), ring = [-1, -1, -1];
  const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.frustumCulled = false; m.userData.boxes = []; group.add(m); return m; };
  const tail = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

  add(new THREE.SphereGeometry(1600, 64, 40), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }`,
    fragmentShader: NOISE + GLSL_SKY + `uniform vec3 uSun; uniform float uT; varying vec3 vD;
      void main(){ vec3 d = normalize(vD), c = skyCol(d, uSun); if (d.y > .02){ vec2 p = d.xz / (d.y + .16) * 1.5; float f = fbm(p * vec2(.7, 2.2) + fbm(p * 1.3) * 1.4 + uT * .004); c = mix(c, vec3(.52, .50, .50), smoothstep(.56, .90, f) * .42 * smoothstep(.02, .25, d.y)); }
        gl_FragColor = vec4(c, 1.); ${tail} }` }), 'dome', -30);

  // the sea of cloud: relief by a height field, lit across its slopes, dissolving into the horizon
  const sea = new THREE.CircleGeometry(1790, 96, 0, TAU); sea.rotateX(-Math.PI / 2);
  add(sea, new THREE.ShaderMaterial({ uniforms: u, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: NOISE + GLSL_SKY + `uniform vec3 uSun, uPush; uniform float uT; varying vec3 vP;
      float front(vec2 p){ float d = length(p + vec2(0., 34.)), s = 0.; for (int i = 0; i < 3; i++){ float a = uPush[i]; if (a < 0. || a > 14.) continue; float w = (d - 70. - 95. * a) / (26. + 9. * a); s += exp(-w * w) * exp(-a * .22) * smoothstep(0., .35, a); } return s; }
      float bil(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ float q = abs(2. * vnoise(p) - 1.); s += a * (1. - q * q); p = p * 2.1 + vec2(7.7, 3.1); a *= .48; } return s; }
      float H(vec2 p){ float b = fbm(p * .0034 + uT * .0011); return smoothstep(.22, .78, b) * (.55 + .75 * bil(p * .0085 + 1.6 * b)) + 1.1 * front(p); }
      void main(){ vec2 p = vP.xz; float r = distance(vP, cameraPosition), e = 3. + r * .012, h = H(p), hx = H(p + vec2(e, 0.)), hz = H(p + vec2(0., e)); vec3 n = normalize(vec3((h - hx) * 95. / e, 1., (h - hz) * 95. / e));
        float l = max(dot(n, normalize(uSun * vec3(1., .62, 1.))), 0.), v = smoothstep(.05, 1.0, h);
        vec3 c = mix(vec3(.040, .080, .175), vec3(.24, .27, .34), v) + vec3(1.10, .62, .30) * pow(l, 2.2) * (.05 + .85 * v) + vec3(.30, .20, .12) * front(p); vec3 d = normalize(vP - cameraPosition);
        c = mix(c, skyCol(normalize(vec3(d.x, max(d.y, 0.) + .015, d.z)), uSun), 1. - exp(-pow(r / 980., 2.4))); gl_FragColor = vec4(c, 1.); ${tail} }` }), 'cloud-sea', -29).position.y = SEA_Y;

  // cumulus: cards that face us, each a heap of round heads with a flat grey foot
  const n = 64, card = new THREE.PlaneGeometry(1, 1), cm = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 aP; attribute vec3 aS; uniform float uT; varying vec2 vU; varying float vSeed, vFar; varying vec3 vD; void main(){ vU = uv; vSeed = aS.z; vec3 c = aP.xyz; float a = uT * .0009 * aP.w; c.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * c.xz; vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - c)); vec3 P = c + r * position.x * aS.x + vec3(0., 1., 0.) * (position.y + .5) * aS.y; vD = P - cameraPosition; vFar = length(vD); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: NOISE + GLSL_SKY + `uniform vec3 uSun; varying vec2 vU; varying float vSeed, vFar; varying vec3 vD;
      float puff(vec2 q){ float d = -1.; for (int i = 0; i < 9; i++){ float f = float(i), h1 = hash1(vec2(vSeed, f)), h2 = hash1(vec2(f, vSeed + 4.)); vec2 c = vec2(.5 + (h1 - .5) * .66, .16 + .52 * h2 * (1. - 1.7 * abs(h1 - .5))); float r = .11 + .13 * hash1(vec2(vSeed + f, 2.)); d = max(d, 1. - distance(q, c) / r); } return d; }
      void main(){ vec2 q = vU + (vec2(fbm(vU * 5. + vSeed), fbm(vU * 5. + vSeed + 9.)) - .5) * .13; float d = puff(q) + (fbm(vU * 14. + vSeed) - .5) * .5, a = smoothstep(.02, .30, d) * smoothstep(.0, .10, vU.y) * smoothstep(0., .06, vU.x) * smoothstep(1., .94, vU.x) * smoothstep(1., .93, vU.y);
        vec2 s = normalize(vec2(dot(uSun, normalize(cross(vec3(0., 1., 0.), -vD))), uSun.y)) * .055; float l = clamp((d - (puff(q + s) + (fbm(vU * 14. + s * 14. + vSeed) - .5) * .5)) * 1.5 + .5, 0., 1.);
        vec3 c = mix(vec3(.13, .18, .27), vec3(.82, .60, .42), l * (.35 + .65 * smoothstep(.05, .6, vU.y))); c += vec3(1., .75, .45) * pow(max(dot(normalize(vD), uSun), 0.), 10.) * (1. - smoothstep(.0, .5, d)) * .5;
        c = mix(c, skyCol(normalize(vD), uSun), .82 * (1. - exp(-pow(vFar / 1250., 2.)))); gl_FragColor = vec4(c, a * .96); ${tail} }` });
  const ip = [], is = []; for (let i = 0; i < n; i++){ const a = i * 2.39996 + R() * .5, d = 420 + 1050 * Math.sqrt((n - i) / n), h = (80 + 230 * R() * R()) * (.6 + d / 1100); ip.push(Math.cos(a) * d, SEA_Y - 26 + 10 * R(), Math.sin(a) * d, .4 + R()); is.push(h * (1.5 + 1.4 * R()), h, 3 + R() * 90); }
  const cg = new THREE.InstancedBufferGeometry(); cg.index = card.index; for (const k of ['position', 'uv']) cg.setAttribute(k, card.attributes[k]); cg.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(ip), 4)); cg.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(is), 3)); cg.instanceCount = n;
  add(cg, cm, 'cumulus', -28);

  // other gardens, still in bud
  const w = WHORL.outer, pts = []; for (let i = 0; i <= 60; i++) pts.push(new THREE.Vector2(Math.max(.01, w.shutR(i / 60)), 0)); { let y = w.y0; for (let i = 0; i <= 60; i++){ if (i) y += Math.sqrt(Math.max(0, (w.L / 60) ** 2 - (pts[i].x - pts[i - 1].x) ** 2)); pts[i].y = y; } }
  const bud = new THREE.LatheGeometry([new THREE.Vector2(3, -420), new THREE.Vector2(3, -46), new THREE.Vector2(9, -40), new THREE.Vector2(40, -24), new THREE.Vector2(87, -12), ...pts], 64), B = [[-560, -40, -900, 1.05], [760, -90, -700, .9], [-1050, 40, -380, 1.2], [330, -30, -1300, 1.2], [980, 30, 420, 1.1], [-620, -70, 860, 1.]];
  const bm = new THREE.InstancedMesh(bud, new THREE.ShaderMaterial({ uniforms: u, fog: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vP, vN, vL; void main(){ vL = position; vec4 p = instanceMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: GLSL_TRACERY + GLSL_SKY + `uniform vec3 uSun; varying vec3 vP, vN, vL;
      void main(){ vec3 v = normalize(vP - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.) n = -n; float s = clamp((vL.y + 8.) / 150., 0., 1.), az = atan(vL.z, vL.x) / 6.2831853 * 12. + s * s * .8, a = fract(az) * 2. - 1.;
        float glass = step(-9., vL.y), ir = max(max(line(ribQ(a, s), .05), 1. - smoothstep(.0, .06, abs(a))), 1. - smoothstep(.0, .05, 1. - abs(a))) * glass;
        vec3 c = mix(vec3(.05, .11, .10), vec3(.36, .46, .38), glass * (1. - ir)) * (.42 + .75 * max(dot(n, uSun), 0.)) + vec3(1., .72, .42) * glass * pow(max(dot(v, uSun), 0.), 3.) * .5; float r = distance(vP, cameraPosition);
        c = mix(c, skyCol(normalize(vec3(v.x, max(v.y, 0.) + .02, v.z)), uSun), 1. - exp(-pow(r / 1150., 1.8))); gl_FragColor = vec4(c, 1.); ${tail} }` }), B.length);
  B.forEach(([x, y, z, s], i) => bm.setMatrixAt(i, new THREE.Matrix4().makeScale(s, s, s).setPosition(x, y, z))); bm.frustumCulled = false; bm.renderOrder = -27; bm.userData.boxes = []; bm.name = 'far-buds'; group.add(bm);

  // paper kites: a diamond, a bowed tail, a long thread down to the rail of the house
  const K = 9, kp = [], ki = [], ka = [], push = (x, y, z, part, a) => { kp.push(x, y, z); ka.push(part, a); };
  push(0, 1.3, 0, 0, 0); push(-.85, .25, .12, 0, 0); push(0, -1.5, 0, 0, 0); push(.85, .25, .12, 0, 1); push(0, .25, -.14, 0, .5); ki.push(0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4);
  for (let i = 0; i <= 24; i++){ const b = kp.length / 3; push(-.05, 0, 0, 1, i / 24); push(.05, 0, 0, 1, i / 24); if (i) ki.push(b - 2, b - 1, b, b - 1, b + 1, b); }
  for (let i = 1; i < 8; i++){ const b = kp.length / 3; push(-.42, .13, 0, 2, i / 8); push(-.42, -.13, 0, 2, i / 8); push(.42, .13, 0, 2, i / 8); push(.42, -.13, 0, 2, i / 8); ki.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  for (let i = 0; i <= 20; i++){ const b = kp.length / 3; push(-1, 0, 0, 3, i / 20); push(1, 0, 0, 3, i / 20); if (i) ki.push(b - 2, b - 1, b, b - 1, b + 1, b); }
  const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3)); kg.setAttribute('aA', new THREE.Float32BufferAttribute(ka, 2)); kg.setIndex(ki);
  const kq = [], kc = [], pal = [[.95, .30, .22], [.98, .74, .24], [.30, .62, .60], [.92, .90, .82], [.66, .48, .84]];
  for (let i = 0; i < K; i++){ const a = -2.75 + i * .36 + .2 * R(), d = 170 + 110 * R(); kq.push(Math.cos(a) * d, 112 + 60 * R(), Math.sin(a) * d - 34, 6.5 + 4 * R()); kc.push(...pal[i % 5], R() * 40); }
  kg.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(kq), 4)); kg.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(kc), 4));
  const kites = new THREE.InstancedMesh(kg, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec2 aA; attribute vec4 aP, aC; uniform float uT; uniform vec3 uTug[4]; varying vec3 vC; varying float vS;
      void main(){ float jerk = 0.; for (int i = 0; i < 4; i++) if (abs(uTug[i].z - float(gl_InstanceID)) < .5) jerk += uTug[i].y * exp(-uTug[i].x * 1.3) * sin(min(uTug[i].x * 5.2, 12.566)); float t = uT * .5 + aC.w, sz = aP.w; vec3 c = aP.xyz + vec3(sin(t * .7) * 4.5, sin(t * 1.1) * 3., cos(t * .6) * 3.5), P; vec3 f = normalize(vec3(c.x, 0., c.z)), r = vec3(-f.z, 0., f.x); float tilt = .3 * sin(t * 1.3) + .8 * jerk; c += normalize(vec3(f.x * 80., -4., f.z * 80. - 34.) - c) * jerk * 26.;
        vec3 up = normalize(vec3(0., 1., 0.) * .85 + f * .5 + r * tilt), rr = normalize(cross(up, f)), nn = cross(rr, up); vC = aC.rgb; vS = aA.y;
        if (aA.x < .5) P = c + (rr * position.x + up * position.y + nn * position.z) * sz;
        else if (aA.x < 2.5){ float q = aA.y; vec3 p = c - up * 1.5 * sz + vec3(0., -1., 0.) * q * sz * 6. + rr * sin(q * 9. - t * 3.) * q * sz * 1.1 + f * q * sz * 2.; P = p + (rr * position.x + vec3(0., 1., 0.) * position.y) * sz; vC = aA.x < 1.5 ? vec3(.9) : aC.rgb; }
        else { vec3 e = vec3(f.x * 80., -4., f.z * 80. - 34.); P = mix(c, e, aA.y) - vec3(0., 1., 0.) * sin(aA.y * 3.14159) * 14.; P += rr * position.x * .055; vC = vec3(.55); }
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: `varying vec3 vC; varying float vS; void main(){ gl_FragColor = vec4(vC * vC * (.62 + .25 * vS), 1.); ${tail} }` }), K);
  for (let i = 0; i < K; i++) kites.setMatrixAt(i, new THREE.Matrix4()); kites.frustumCulled = false; kites.userData.boxes = []; kites.name = 'kites'; group.add(kites);
  card.dispose();
  return { group, u, update(t, S){ u.uT.value = t; u.uMist.value = S.mist(t); S.push(t, ring); u.uPush.value.fromArray(ring); S.tugs(t, tug); for (let i = 0; i < 4; i++) u.uTug.value[i].fromArray(tug, i * 3); } };
}
const TAU = Math.PI * 2;
