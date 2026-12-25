/* THE FURNACE: its one lamp. A room owns no lights, so every surface of the foundry works out for itself what the ball
   does to it (direction, distance, colour, and its picture in the iron): one set of uniforms, written once a frame.
   Colour is temperature: one ramp, black iron to white, for everything that glows. Against it a single cold: the night
   at the top of the shaft, and at the end the moon. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STAGE } from './common.js';
import { SUN } from './furnace-score.js';
export const PIT = { x: 0, z: -62, R: 160, Y0: -2, DY: 3.2, TOP: 151.6 };
export const makeUniforms = () => ({ uSun: { value: new THREE.Vector4(SUN.x, SUN.y, SUN.z, SUN.R) }, uSunC: { value: new THREE.Vector3(1, .5, .2) }, uMoonC: { value: new THREE.Vector3() }, uAmb: { value: 1 }, uT: { value: 0 }, uTick: { value: 0 }, uCold: { value: 0 }, uHeat: { value: 1 }, uDusk: { value: 0 }, uFire: { value: [new THREE.Vector4(-55, 20, -40, 0), new THREE.Vector4(55, 20, -40, 0)] } });
export const NOISE = /* glsl */`
  float h1(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
export const HEAT = /* glsl */`vec3 heat(float T){ float k = .25 + 1.05 * T * T; return k * vec3(smoothstep(.05, .5, T), .05 * smoothstep(.05, .5, T) + .79 * pow(smoothstep(.2, 1.12, T), 1.45), .62 * pow(smoothstep(.55, 1.32, T), 1.7)); }`;
/* lit(): what a surface at W, facing N, seen along V, sends back. alb = its colour, rg = how rough, f0 = its shine.
   air(): the smoke between it and the eye, brighter toward the ball. */
export const LIT = /* glsl */`
  uniform vec4 uSun; uniform vec3 uSunC, uMoonC; uniform float uAmb, uT, uCold, uHeat, uDusk; uniform vec4 uFire[2];
  vec3 lit(vec3 W, vec3 N, vec3 V, vec3 alb, float rg, float f0){
    vec3 d = uSun.xyz - W; float r = length(d); vec3 L = d / r; float nl = dot(N, L), dif = clamp((nl + .3) / 1.3, 0., 1.); dif *= dif;
    float fall = 1. / (1. + r * r / 4200.); vec3 E = uSunC * mix(1., (1. + r * r / 4200.) / (1. + r * r * r / 90000.), uDusk) + uMoonC;   // (uDusk: as it goes out, its light no longer reaches the walls)
    vec3 R = reflect(-V, N); float ang = acos(clamp(dot(R, L), -1., 1.)) - asin(min(.99, uSun.w / r)); float sp = exp(-pow(max(0., ang) / rg, 2.)) * smoothstep(-.1, .25, nl);
    float fr = f0 + (1. - f0) * pow(1. - clamp(dot(N, V), 0., 1.), 5.);
    float up = N.y * .5 + .5; vec3 cold = mix(vec3(.020, .016, .022), vec3(.052, .074, .118), up) * uAmb;
    float rim = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
    vec3 fire = vec3(0.); for (int i = 0; i < 2; i++){ vec3 e = uFire[i].xyz - W; float q = length(e); fire += vec3(1., .40, .09) * uFire[i].w * clamp((dot(N, e / q) + .45) / 1.45, 0., 1.) / (1. + q * q / 260.); }
    vec3 tin = mix(vec3(1.), alb / max(1e-3, max(alb.r, max(alb.g, alb.b))), clamp(f0 * 1.5, 0., .85)); return alb * (E * dif * fall * 1.15 + cold * 1.6 + fire * 2.2) + E * tin * sp * fr * fall * (.9 / (1. + rg * 5.)) + vec3(.05, .07, .11) * uAmb * rim * f0 * 1.4; }
  vec3 air(vec3 c, vec3 W){
    vec3 v = W - cameraPosition; float D = length(v); vec3 dir = v / D; vec3 s = uSun.xyz - cameraPosition; float along = clamp(dot(s, dir), 0., D), miss = length(s - dir * along);
    float h = 1. - exp(-max(0., D - 25.) * .0021); float g = exp(-max(0., miss - uSun.w * .8) / 34.) * smoothstep(0., 90., along);
    vec3 smoke = vec3(.014, .017, .026) * uAmb * mix(vec3(1.), vec3(.35, .45, .70), uDusk) + (uSunC * .015 * (1. - .72 * uDusk) + uMoonC * .030) * (.07 * (1. - uDusk) + g);
    return c * (1. - h * .78) + smoke * h * 1.5; }`;
export const OUT = /* glsl */`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;
const VERT = /* glsl */`
  varying vec3 vW, vN; varying float vH;
  #ifdef HOT
  attribute float aHot;
  #endif
  void main(){ vec4 p = vec4(position, 1.); vec3 n = normal; vH = 0.;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #endif
    #ifdef HOT
      vH = aHot;
    #endif
    vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
/** a surface of the foundry. col: linear albedo; rg: roughness (.12 polished .. .6 cast); f0: shine; rust 0..1; hot: a uniform for geometry that carries aHot (how hot each part gets) */
export function forgeMat(U, { col = [.06, .058, .062], rg = .3, f0 = .3, rust = .5, scale = .35, hot = null, side = THREE.FrontSide, plates = 0 } = {}){
  return new THREE.ShaderMaterial({ side, defines: hot ? { HOT: 1 } : {}, uniforms: { ...U, uCol: { value: new THREE.Vector3(...col) }, uP: { value: new THREE.Vector4(rg, f0, rust, scale) }, ...(hot ? { uHot: hot } : {}) }, vertexShader: VERT,
    fragmentShader: /* glsl */`varying vec3 vW, vN; varying float vH; uniform vec3 uCol; uniform vec4 uP; ${hot ? 'uniform float uHot;' : ''} ${NOISE} ${HEAT} ${LIT}
      void main(){ vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(cameraPosition - vW); vec3 q = vW * uP.w;
        float a = vn(q * vec3(1., .22, 1.)), b = vn(q * 3.7 + 9.), s = vn(vec3(q.x * 5., q.y * .3, q.z * 5.));
        ${plates ? `vec2 pq = abs(N.y) > .6 ? vW.xz : abs(N.x) > abs(N.z) ? vW.zy : vW.xy; vec2 c = abs(fract(pq / ${plates.toFixed(2)}) - .5); float seam = smoothstep(.485, .497, max(c.x, c.y)); vec2 e = .5 - c; float riv = (1. - smoothstep(.10, .16, length(vec2(min(e.x, e.y) * ${plates.toFixed(2)} - .35, fract(max(e.x, e.y) * 0. + (e.x < e.y ? pq.y : pq.x) * 1.1) / 1.1 - .45)))); a -= seam * .5; b += riv * .5;` : ''}
        vec3 alb = uCol * (.55 + .7 * a + .35 * (b - .5)); alb = mix(alb, uCol * vec3(1.55, .92, .62), uP.z * smoothstep(.45, .8, s * .6 + b * .4)); alb = max(alb, vec3(.003));
        N = normalize(N + .16 * uP.x * (vec3(vn(q * 6.), vn(q * 6. + 5.), vn(q * 6. + 11.)) * 2. - 1.));
        vec3 c0 = lit(vW, N, V, alb, uP.x * (.75 + .6 * b), uP.y * (.6 + .5 * a));
        ${hot ? 'float T = vH * uHot * (.86 + .28 * b); c0 += heat(T) * smoothstep(.06, .3, T) * 1.1;' : ''}
        gl_FragColor = vec4(air(c0, vW), 1.); ${OUT} }` });
}
/* ---- building with iron: a bag of parts that becomes one mesh ---- */
export class Bag {
  constructor(){ this.g = []; }
  add(g, m = null, hot = null){ let q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); if (m) q.applyMatrix4(m);
    if (hot !== null){ const n = q.attributes.position.count, a = new Float32Array(n); if (typeof hot === 'function') for (let i = 0; i < n; i++) a[i] = hot(q.attributes.position.getX(i), q.attributes.position.getY(i), q.attributes.position.getZ(i)); else a.fill(hot); q.setAttribute('aHot', new THREE.BufferAttribute(a, 1)); } this.g.push(q); return this; }
  geo(){ const g = mergeGeometries(this.g); this.g.forEach(x => x.dispose()); this.g = []; return g; }
}
/** a box with its edges broken (nothing cast or forged has a sharp one): centred, w × h × d */
export function slab(w, h, d, b = Math.min(w, h, d) * .1){ const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -d / 2 + b); }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);
/** the matrix that lays a unit-high thing (y −½..½) from a to b, w wide and d deep */
export function span(a, b, w = 1, d = w){ _a.set(...a); _b.set(...b); const L = _a.distanceTo(_b), v = _b.clone().sub(_a).normalize(); _q.setFromUnitVectors(_y, v); return new THREE.Matrix4().compose(_a.clone().add(_b).multiplyScalar(.5), _q.clone(), new THREE.Vector3(w, L, d)); }
export const bar = (bag, a, b, w = .3, d = w, hot = null) => bag.add(new THREE.BoxGeometry(1, 1, 1), span(a, b, w, d), hot);
export const rod = (bag, a, b, r = .3, n = 10, hot = null) => bag.add(new THREE.CylinderGeometry(1, 1, 1, n), span(a, b, r, r), hot);
/** a box truss from a to b, s square, laced */
export function truss(bag, a, b, s = 2, w = .22, up = [0, 0, 1]){ const o = new THREE.Vector3(...a), t = new THREE.Vector3(...b).sub(o), L = t.length(); t.normalize(); const u = new THREE.Vector3(...up), x = new THREE.Vector3().crossVectors(t, u).normalize(), z = new THREE.Vector3().crossVectors(x, t).normalize(), n = Math.max(1, Math.round(L / (s * 1.05)));
  const at = (k, i) => { const cx = (i === 0 || i === 3 ? -1 : 1) * s / 2, cz = (i < 2 ? -1 : 1) * s / 2; return o.clone().addScaledVector(t, L * k / n).addScaledVector(x, cx).addScaledVector(z, cz).toArray(); };
  for (let i = 0; i < 4; i++) bar(bag, at(0, i), at(n, i), w * 1.5);
  for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++){ const j = (i + 1) % 4; bar(bag, at(k, k % 2 ? i : j), at(k + 1, k % 2 ? j : i), w * .7); if (k) bar(bag, at(k, i), at(k, j), w * .7); }
  return bag; }
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
export const F = STAGE.FLOOR;
