import * as THREE from 'three';
import { DIAL } from './clocktower-score.js';
/* ============================================================
   THE CLOCKTOWER's light. The room owns no lights: the clock does the lighting. One GLSL function,
   ctLight(p), traces from a point back along the sun's ray to the plane of the east dial and reads the dial there:
   the drawing its iron is modelled from (a texture, blurred by its mips as the penumbra widens), the two hands,
   four of the great wheels with their spokes, the pendulum's bob. The floor, the metal, the haze, the dust and the
   far dial all call it, so every shadow agrees with the thing that throws it, on every frame.
   ctSky(dir) is the dawn: the dome, the floor's reflection, the opal glass and the sheen on the brass read the same sky.
   ============================================================ */
const TAU = Math.PI * 2;
export const FACE = { EXT: 52, HUB: 4.2, IN0: 30.6, IN1: 32.4, OUT0: 41.9, OUT1: 42.7, RIM: 45.4, NUM0: 34.0, NUM1: 40.6 };   // the drawing: half its width, its radii
export const OPEN = 70;                                                       // half the width of a wall: past it, the corner is open sky

/* ---- the dial as a drawing: bars and rings, the same list for the iron (clocktower-dial.js) and its shadow ---- */
const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
/** a numeral's strokes, each a quad [[x, y] × 4], x across, y outward from NUM0 to NUM1, centred on 0 */
export function numeral(h){
  const y0 = FACE.NUM0, y1 = FACE.NUM1, thick = .98, thin = .42, serif = .34, q = [], adv = { I: 1.75, V: 4.0, X: 4.1 }, s = NUM[h].split('');
  let x = -s.reduce((a, c) => a + adv[c], 0) / 2;
  const slab = (xa, xb, top) => { const a = top ? y1 - serif : y0, b = top ? y1 : y0 + serif; q.push([[xa, a], [xb, a], [xb, b], [xa, b]]); };
  const leg = (xa, xb, w) => q.push([[xa - w / 2, y0 + serif * .5], [xa + w / 2, y0 + serif * .5], [xb + w / 2, y1 - serif * .5], [xb - w / 2, y1 - serif * .5]]);
  for (const c of s){ const m = x + adv[c] / 2;
    if (c === 'I'){ leg(m, m, thick); slab(m - .78, m + .78, 1); slab(m - .78, m + .78, 0); }
    if (c === 'V'){ leg(m, m - 1.2, thick); leg(m, m + 1.2, thin); slab(m - 1.95, m - .45, 1); slab(m + .55, m + 1.85, 1); }
    if (c === 'X'){ leg(m + 1.2, m - 1.2, thick); leg(m - 1.2, m + 1.2, thin); for (const top of [0, 1]){ slab(m - 1.95, m - .45, top); slab(m + .45, m + 1.95, top); } }
    x += adv[c]; }
  return q;                                                                 // (feet inward: the top of a numeral faces out)
}
/** { rings: [r0, r1], bars: [angle from XII clockwise, r0, r1, width], loops: [angle, r, radius, width] } */
export const DRAWING = (() => {
  const rings = [[0, FACE.HUB], [9.2, 9.9], [FACE.IN0, FACE.IN1], [FACE.OUT0, FACE.OUT1], [FACE.RIM, FACE.EXT]], bars = [], loops = [];
  for (let i = 0; i < 12; i++){ const a = i / 12 * TAU, b = a + TAU / 24;
    bars.push([b, FACE.HUB - .5, 9.4, .42], [a, 9.6, 20, .5], [b, FACE.IN1 - .3, FACE.OUT0 + .3, .38]);                 // hub, spokes, the leads between the hours
    loops.push([a, 25.2, 5.35, .5]); bars.push([b, 23.4, FACE.IN0 + .3, .46]); }                                    // the rose: a ring of circles
  for (let i = 0; i < 60; i++) bars.push([i / 60 * TAU, FACE.OUT1 - .2, FACE.RIM + .3, i % 5 ? .36 : .95]);
  return { rings, bars, loops };
})();
/** the drawing on a canvas: red = iron, green = glass */
export function dialTexture(size = 1024){
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), k = size / (2 * FACE.EXT);
  x.fillStyle = '#000'; x.fillRect(0, 0, size, size); x.translate(size / 2, size / 2); x.scale(k, -k);                 // (y up, like the world)
  x.fillStyle = '#0f0'; x.beginPath(); x.arc(0, 0, FACE.RIM + .4, 0, TAU); x.arc(0, 0, FACE.IN0, 0, TAU, true); x.fill();
  x.fillStyle = x.strokeStyle = '#f00';
  for (const [r0, r1] of DRAWING.rings){ x.beginPath(); x.arc(0, 0, r1 >= FACE.EXT ? FACE.EXT * 1.5 : r1, 0, TAU); if (r0) x.arc(0, 0, r0, 0, TAU, true); x.fill(); }
  for (const [a, r0, r1, w] of DRAWING.bars){ x.save(); x.rotate(-a); x.fillRect(-w / 2, r0, w, r1 - r0); x.restore(); }
  for (const [a, r, R, w] of DRAWING.loops){ x.save(); x.rotate(-a); x.lineWidth = w; x.beginPath(); x.arc(0, r, R, 0, TAU); x.stroke(); x.restore(); }
  for (let h = 0; h < 12; h++){ x.save(); x.rotate(-h / 12 * TAU); for (const q of numeral(h)){ x.beginPath(); q.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); } x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/* ---- the uniforms, one set for the whole room ---- */
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function makeUniforms(){
  return { uSun: { value: v3(0, .1, -1) }, uSunC: { value: v3() }, uDisc: { value: 0 }, uDialT: { value: dialTexture() }, uHand: { value: new THREE.Vector2() },
    uGear: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -999, -70, 1)) }, uGearA: { value: Array.from({ length: 4 }, () => new THREE.Vector2(0, 5)) }, uBob: { value: new THREE.Vector4(0, 18, -62, 4) },
    uZen: { value: v3() }, uMid: { value: v3() }, uHor: { value: v3() }, uEast: { value: v3() }, uAmb: { value: v3() }, uDay: { value: 0 }, uT: { value: 0 },
    uPane: { value: new Float32Array(12) }, uMinute: { value: 0 }, uWave: { value: new Float32Array(10) }, uKeep: { value: 1 }, uWarm: { value: 0 }, uHaze: { value: 1 }, uGlow: { value: new Float32Array(12) } };
}

/* ---- the sky by the hour: linear light, before the tone curve ---- */
const SKY = [                                                                // day, zenith, middle, horizon, horizon under the sun, sunlight, fill
  [0,   [.010, .019, .062], [.028, .062, .150], [.075, .150, .235], [.130, .165, .250], [0, 0, 0], [.050, .075, .135]],
  [.16, [.014, .030, .092], [.048, .095, .205], [.150, .200, .300], [.460, .260, .270], [0, 0, 0], [.066, .092, .155]],
  [.32, [.024, .056, .150], [.105, .160, .300], [.330, .285, .360], [1.05, .430, .270], [0, 0, 0], [.105, .120, .185]],
  [.44, [.024, .062, .165], [.100, .145, .275], [.300, .235, .280], [1.00, .400, .200], [0, 0, 0], [.115, .120, .172]],
  [.50, [.022, .062, .165], [.095, .140, .260], [.270, .205, .220], [.900, .390, .160], [5.0, 2.05, .72], [.105, .112, .155]],
  [.62, [.024, .070, .182], [.095, .148, .255], [.260, .205, .180], [.720, .380, .175], [6.0, 3.10, 1.30], [.100, .112, .150]],
  [.82, [.032, .096, .230], [.115, .185, .300], [.290, .250, .210], [.680, .430, .235], [6.6, 4.00, 1.95], [.118, .132, .162]],
  [1,   [.050, .145, .310], [.160, .250, .370], [.360, .330, .280], [.740, .550, .350], [7.0, 4.85, 2.85], [.155, .168, .190]]];
const mixInto = (v, i, a, b, u) => v.set(a[i][0] + (b[i][0] - a[i][0]) * u, a[i][1] + (b[i][1] - a[i][1]) * u, a[i][2] + (b[i][2] - a[i][2]) * u);
export function setSky(U, d){
  let k = 0; while (k < SKY.length - 2 && SKY[k + 1][0] < d) k++;
  const a = SKY[k], b = SKY[k + 1], u = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0])));
  mixInto(U.uZen.value, 1, a, b, u); mixInto(U.uMid.value, 2, a, b, u); mixInto(U.uHor.value, 3, a, b, u); mixInto(U.uEast.value, 4, a, b, u); mixInto(U.uSunC.value, 5, a, b, u); mixInto(U.uAmb.value, 6, a, b, u);
  U.uDay.value = d;
}

export const NOISE = /* glsl */`
  float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
`;
export const GLSL = /* glsl */`
  uniform vec3 uSun, uSunC, uZen, uMid, uHor, uEast, uAmb; uniform float uDisc, uDay, uT, uMinute, uKeep, uWarm; uniform sampler2D uDialT; uniform vec2 uHand; uniform vec4 uGear[4]; uniform vec2 uGearA[4]; uniform vec4 uBob; uniform float uPane[12];
  vec3 ctSky(vec3 d){
    float h = max(d.y, 0.); vec2 a = normalize(d.xz + vec2(1e-5)), s = normalize(uSun.xz); float az = dot(a, s) * .5 + .5, e2 = az * az * az;
    vec3 hor = mix(uHor, uEast, e2 * exp(-h * 5.2)), c = mix(hor, uMid, 1. - exp(-h * 4.6)); c = mix(c, uZen, smoothstep(.10, .85, h));
    float m = max(dot(d, uSun), 0.); c += uSunC * (.006 * pow(m, 10.) + .016 * pow(m, 90.) + .060 * pow(m, 900.)) * uDisc;
    return c; }
  float ctHand(vec2 q, float a, float len, float w, float s){                 // a spade hand: tapering, a disc near its tip, a tail
    vec2 d = vec2(sin(a), cos(a)); float u = dot(q, d), v = abs(q.x * d.y - q.y * d.x), t = clamp(u / len, 0., 1.);
    float hw = mix(w, w * .42, t); hw = u > len * .80 ? max(0., w * 1.9 * (1. - (u - len * .80) / (len * .20))) : hw;
    float body = smoothstep(hw + s, hw - s, v) * step(-len * .24, u) * smoothstep(len + s, len - s, u);
    return max(body * step(.0001, hw + s), smoothstep(w * 2.6 + s, w * 2.6 - s, length(q))); }
  /* how much of the sun gets through the dial at q (from its centre), s = how soft the edges are by now (u) */
  float ctDial(vec2 q, float s){
    float r = length(q); vec2 uv = q / ${(2 * FACE.EXT).toFixed(1)} + .5; vec2 x = textureLod(uDialT, uv, log2(max(1., s * ${(1024 / (2 * FACE.EXT)).toFixed(3)}))).rg;
    float t = (1. - x.r) * (1. - .40 * min(1., x.g)); t *= smoothstep(${(FACE.RIM + 1.2).toFixed(1)} + s, ${(FACE.RIM).toFixed(1)}, r);
    return t * (1. - ctHand(q, uHand.x, ${DIAL.MIN.toFixed(1)}, .85, s * .5 + .04)) * (1. - ctHand(q, uHand.y, ${DIAL.HOUR.toFixed(1)}, 1.35, s * .5 + .04)); }
  float ctGear(vec2 q, float R, vec2 A, float s){
    float r = length(q); if (r > R + 1.) return 1.; float a = atan(q.y, q.x) - A.x, k = 6.2831853 / A.y, d = abs(mod(a + k * .5, k) - k * .5) * r;
    float rim = smoothstep(R * .84 - s, R * .84 + s, r), hub = smoothstep(R * .20 + s, R * .20 - s, r), arm = smoothstep(R * .045 + s, R * .045 - s, d);
    return 1. - max(max(rim, hub), arm) * smoothstep(R + .4 + s, R + .4 - s, r); }
  /* the sun at p, 0..1 */
  float ctLight(vec3 p){
    if (uDisc <= 0.) return 0.; float sz = -uSun.z, t = (p.z - (${DIAL.Z.toFixed(1)})) / sz; if (t <= 0.) return 1.;
    vec3 q = p + uSun * t; float s = .05 + t * .0014, L = ctDial(q.xy - vec2(0., ${DIAL.Y.toFixed(1)}), s); { vec2 w = vec2(q.x, max(0., q.y - 64.)); L = max(L, smoothstep(${OPEN.toFixed(1)} + 1., ${OPEN.toFixed(1)} + 4., length(w))); }
    if (L < .003) return 0.;
    for (int i = 0; i < 4; i++){ float g = (p.z - uGear[i].z) / sz; if (g > 1.8) L *= ctGear((p + uSun * g).xy - uGear[i].xy, uGear[i].w, uGearA[i], 0.06 + g * .0036); }
    float b = (p.z - uBob.z) / sz; if (b > 7.) L *= smoothstep(uBob.w - .5, uBob.w + .5, length((p + uSun * b).xy - uBob.xy));
    return L * uDisc; }
  /* before the sun the glass is the lamp: the east dial, a disc of dawn, falling on a face n at p; the panes the tune has lit are warm */
  vec3 ctLamp(vec3 p, vec3 n){
    vec3 d = vec3(p.x * .25, ${(DIAL.Y - 6).toFixed(1)}, ${DIAL.Z.toFixed(1)}) - p; float l2 = dot(d, d); d /= sqrt(l2); float k = max(0., dot(n, d) * .8 + .2) * smoothstep(-.05, .5, -d.z) * 7200. / (l2 + 2600.);
    return ((uHor * .55 + uMid * .55) * .62 + uWarm * vec3(.085, .046, .016)) * k * (1. - .72 * uDisc); }
`;

/* a metal (or stone) that this room lights: a standard material + the sun through the dial + the sky in its sheen.
   glow: 'wheel' reads uGlow[aW] on aLit vertices (a wheel's rim answers its machine) */
export function litMat(U, params, { glow = false, detail = '', sheen = 1, wrap = .18, cap = 9, lamp = 0 } = {}){
  const metalCap = cap.toFixed(1);
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vGW, vLP; ${glow ? 'attribute vec2 aGlow; varying vec2 vGl;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 gw = vec4(position, 1.); vLP = position;
        #ifdef USE_INSTANCING
          gw = instanceMatrix * gw;
        #endif
        vGW = (modelMatrix * gw).xyz; ${glow ? 'vGl = aGlow;' : ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGW, vLP; ${glow ? 'varying vec2 vGl; uniform float uGlow[12];' : ''}\n${NOISE}\n${GLSL}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${detail}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= uKeep;`)      // (the room's fills are turned up for the machines before the sun: not for the walls)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 V = normalize(vViewPosition), S = normalize((viewMatrix * vec4(uSun, 0.)).xyz), H = normalize(V + S); vec3 F0 = mix(vec3(.045), diffuseColor.rgb, metalnessFactor);
          float nv = clamp(dot(normal, V), 0., 1.), nl = clamp((dot(normal, S) + ${wrap.toFixed(2)}) / ${(1 + wrap).toFixed(2)}, 0., 1.), L = ctLight(vGW), rr = clamp(roughnessFactor, .12, 1.), p = 2. / (rr * rr * rr * rr) ;
          float sp = min(${metalCap}, pow(clamp(dot(normal, H), 0., 1.), min(p, 420.)) * (.25 + .10 / (rr * rr))) * step(.0, dot(normal, S)), fr = pow(1. - nv, 4.);
          vec3 r = inverseTransformDirection(reflect(-V, normal), viewMatrix); r.y = abs(r.y) * .9 + .02;
          vec3 F = F0 + (1. - F0) * fr * (1. - rr) ;
          totalEmissiveRadiance += uSunC * L * (diffuseColor.rgb * (1. - .55 * metalnessFactor) * nl * .55 + F0 * sp * .55 + F * fr * max(0., dot(-V, S)) * .5)
            + ctSky(normalize(r)) * F * (1. - .72 * rr) * ${(.62 * sheen).toFixed(2)} + diffuseColor.rgb * uAmb * (.55 + .45 * normal.y)${lamp ? ` + diffuseColor.rgb * ctLamp(vGW, inverseTransformDirection(normal, viewMatrix)) * ${lamp.toFixed(2)}` : ''};
          ${glow ? 'totalEmissiveRadiance += vec3(1., .66, .26) * vGl.y * uGlow[int(vGl.x + .5)];' : ''} }`); };
  m.customProgramCacheKey = () => `clocktower|${glow}|${sheen}|${wrap}|${detail.length}|${cap}|${lamp}`;
  return m;
}
