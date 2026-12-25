/* THE MOON POOL: what its shaders share. One set of uniforms (written once a frame by moonpool.js) and the water's
   rings, evaluated in closed form wherever they are needed: on the lake (as slope) and on the stone (as light). */
import * as THREE from 'three';
import { STAGE } from './common.js';
import { RINGS, OWN, TIDES, KEYS } from './moonpool-score.js';
export const THROW = 5.5;
export const SLOTS = RINGS + OWN + TIDES;
export const makeUniforms = () => ({
  uT: { value: 0 }, uP: { value: 160 }, uRA: { value: new Float32Array(4 * SLOTS).fill(0) }, uRB: { value: new Float32Array(4 * SLOTS).fill(1) },
  uMoon: { value: new THREE.Vector4(0, -60, -150, 42) },            // x, height over the water (under 0: in it), z, radius
  uLight: { value: 1 }, uUp: { value: 0 }, uLoud: { value: 0 }, uVeil: { value: new Float32Array(6) }, uNight: { value: new THREE.Vector3(1, 1, 0) }, uKey: { value: new Float32Array(2 * KEYS) },
  uEmber: { value: new THREE.Vector4(0, 0, 0, 0) }, uDawn: { value: 0 },       // the marble falling in, the only light there is yet (x, y, z, how bright) · 1 until its ring has uncovered the lake
  uPx: { value: 400 },
});
export const NOISE = /* glsl */`
  float h1(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
/* pool(q, foot): slope (xz), crest −1..1-ish (how curved: what focuses light), gold. foot = how many u one pixel covers: finer waves fade */
/** how dark it is, `d` u from the moon (moonpool-score.js hush: near, far, and where the edge is). Nothing reads uNight raw: its parts may switch, this never does */
export const NIGHT_GLSL = 'float nightAt(vec3 n, float d){ return mix(n.x, n.y, smoothstep(n.z - 46., n.z + 6., d)); }';
export const RINGS_GLSL = /* glsl */`
  ${NIGHT_GLSL}
  uniform vec4 uRA[${SLOTS}]; uniform vec4 uRB[${SLOTS}];
  vec4 pool(vec2 q, float foot){
    vec4 o = vec4(0.);
    for (int i = 0; i < ${SLOTS}; i++){
      vec4 A = uRA[i], B = uRB[i]; if (A.z < 0.) continue;
      vec2 d = q - A.xy; float r = length(d) + 1e-3, lam = B.x, x = r - B.w - B.y * A.z, W = lam * (1.5 + .55 * A.z);
      if (x > lam * .9 || x < -W * 2.4) continue;
      float env = x > 0. ? 1. - smoothstep(0., lam * .9, x) : exp(-x * x / (W * W));
      float a = A.w * env / sqrt(1. + max(0., r - B.w) * .055) * (1. - smoothstep(.22, .8, foot / lam)), ph = 6.2832 * x / lam;
      o.xy += d / r * a * cos(ph); o.z += a * sin(ph + 1.57); if (B.z > 0.) o.w += B.z * a * pow(.5 + .5 * cos(ph), 70.);
    }
    return o; }
  /* the same rings as light in the hall: each is a ball of light growing from where it was struck, THROW times wider than the wave on the lake (so: large, and late) */
  vec2 hall(vec3 W){
    vec2 o = vec2(0.);
    for (int i = 0; i < ${SLOTS}; i++){
      vec4 A = uRA[i], B = uRB[i]; if (A.z < 0.) continue;
      float r = distance(W, vec3(A.x, ${STAGE.FLOOR.toFixed(1)}, A.y)) / ${THROW.toFixed(1)}, lam = B.x, x = (r - B.w * .4 - B.y * A.z) / lam;
      if (x > .6 || x < -2.6) continue;
      float a = A.w * (exp(-x * x * 16.) + .42 * exp(-(x + 1.) * (x + 1.) * 16.) + .16 * exp(-(x + 2.) * (x + 2.) * 16.)) / (1. + r * .012);
      o += vec2(a, a * B.z);
    }
    return o; }`;
