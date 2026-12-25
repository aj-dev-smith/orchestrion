/* ============================================================
   THE AIR: one sky for everything. The dome, the haze between us and each thing (every material mixes toward the same
   sky it stands against, so far things dissolve instead of cutting out), the mirror the metal sees, and a real volume
   of cloud (marched, lit by the sun, cut by the tower's own depth). All of it reads the same uniforms AIR, which
   setAir() fills from a climate: a pure function of t.
   ============================================================ */
import * as THREE from 'three';
import { DECK } from './plan.js';

const v3 = () => ({ value: new THREE.Vector3() }), f1 = (x = 0) => ({ value: x });
export const AIR = { uSun: v3(), uZen: v3(), uMid: v3(), uHor: v3(), uLow: v3(), uGlow: v3(), uDisc: f1(), uHaze: { value: new THREE.Vector2() }, uStars: f1(), uCirrus: f1(), uCirCol: v3(),
  uDeck: { value: new THREE.Vector4() }, uDeckY: { value: new THREE.Vector2(...DECK) }, uLowSea: { value: new THREE.Vector4(0, 1, 0, .06) }, uCloud: v3(), uShade: v3(), uTime: f1(), uFrost: f1(), uWet: f1(), uSoot: f1(), uSea: f1(), uNoise: { value: null }, uKeyCol: v3(), uGlory: f1(),
  uLampN: f1(), uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLampCol: { value: Array.from({ length: 8 }, () => new THREE.Color(0)) } };   // (up to eight lamps INSIDE the cloud: place + strength, colour; a leg's build sets them)

export const SKY_GLSL = /* glsl */`
uniform vec3 uSun, uZen, uMid, uHor, uLow, uGlow; uniform vec2 uHaze;
vec3 skyBase(vec3 d){
  float h = d.y, up = max(h, 0.);
  vec3 c = mix(uHor, uMid, 1. - exp(-up * 7.)); c = mix(c, uZen, 1. - exp(-up * up * 5. - up * 1.1));
  c = mix(c, uLow, 1. - exp(min(h, 0.) * 9.));
  float s = max(dot(d, uSun), 0.), flat_ = exp(-abs(h - uSun.y) * 5.);
  vec2 a = normalize(d.xz + 1e-5), b = normalize(uSun.xz + 1e-5); float side = dot(a, b) * .5 + .5;
  c *= mix(mix(.55, 1., side), 1., smoothstep(.0, .5, h));                       // the far side of the sky is darker
  c += uGlow * (pow(s, 6.) * .10 * flat_ + pow(s, 40.) * .22 + pow(s, 260.) * .5) * smoothstep(-.12, .02, h);
  return c;
}
/* how much of a thing at w still reaches the eye at e, and what the air adds */
vec4 airTo(vec3 e, vec3 w){
  vec3 d = w - e; float L = length(d); d /= max(L, 1e-4);
  float k = 1. / uHaze.y, y0 = 480., a = uHaze.x * exp(-clamp((e.y - y0) * k, -1.6, 6.)), q = d.y * L * k;
  float od = a * L * (abs(q) > 1e-3 ? (1. - exp(-clamp(q, -3., 30.))) / q : 1.);
  float T = exp(-od); vec3 f = normalize(vec3(d.x, d.y * .35 + .02, d.z));
  return vec4(skyBase(f) * (1. - T), T);
}`;

/* a tiling volume of noise, made on the graphics card once: R billows (Perlin-Worley), G cells, B smooth, A fine */
export function makeNoise(renderer, N = 96){
  const rt = new THREE.WebGL3DRenderTarget(N, N, N, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false }); const x = rt.texture; x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping; x.minFilter = x.magFilter = THREE.LinearFilter; x.generateMipmaps = false;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { z: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'out vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`
    in vec2 u; out vec4 o; uniform float z;
    vec3 h3(vec3 p, float n){ p = mod(p, n); p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
    float per(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6. - 15.) + 10.); float r = 0.;
      for (int a = 0; a < 8; a++){ vec3 c = vec3(a & 1, (a >> 1) & 1, (a >> 2) & 1), g = h3(i + c, n) * 2. - 1.; vec3 q = mix(1. - w, w, c); r += dot(g, f - c) * q.x * q.y * q.z; } return r; }
    float wor(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); float m = 1.; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++){ vec3 q = vec3(a, b, c), d = q + h3(i + q, n) - f; m = min(m, dot(d, d)); } return 1. - sqrt(m); }
    void main(){ vec3 p = vec3(u, z); float pf = 0., a = 1., s = 0.; for (float n = 4.; n < 40.; n *= 2.){ pf += per(p, n) * a; s += a; a *= .55; } pf = pf / s * 1.1 + .5;
      float w1 = wor(p, 4.) * .625 + wor(p, 8.) * .25 + wor(p, 16.) * .125, w2 = wor(p, 8.) * .625 + wor(p, 16.) * .25 + wor(p, 32.) * .125;
      float bil = clamp(pf, 0., 1.); bil = clamp((bil - (1. - w1) * .55) / (1. - (1. - w1) * .55), 0., 1.);
      o = vec4(bil * 1.25, w2, clamp(pf, 0., 1.), clamp(per(p, 24.) * .9 + per(p.zxy, 48.) * .5 + .5, 0., 1.)); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), sc = new THREE.Scene(), cam = new THREE.Camera(); q.frustumCulled = false; sc.add(q); const old = renderer.getRenderTarget();
  for (let i = 0; i < N; i++){ m.uniforms.z.value = (i + .5) / N; renderer.setRenderTarget(rt, i); renderer.render(sc, cam); } renderer.setRenderTarget(old); m.dispose(); q.geometry.dispose(); AIR.uNoise.value = rt.texture; return rt.texture;
}

/** climate → the uniforms, and the key light */
const DEG = Math.PI / 180;
export function setAir(C, t, key){
  const [az, el] = C.sun, e = el * DEG, a = az * DEG; AIR.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  for (const [k, n] of [['uZen', 'zen'], ['uMid', 'mid'], ['uHor', 'hor'], ['uLow', 'low'], ['uGlow', 'glow'], ['uCirCol', 'cirCol'], ['uCloud', 'cloud'], ['uShade', 'shade'], ['uKeyCol', 'keyCol']]) AIR[k].value.fromArray(C[n]);
  AIR.uDisc.value = C.disc; AIR.uHaze.value.set(C.haze, C.hazeY); AIR.uStars.value = C.stars; AIR.uCirrus.value = C.cirrus; AIR.uDeck.value.set(...C.deck, C.heap || 0); AIR.uTime.value = t; AIR.uDeckY.value.set(...(C.deckY || DECK)); AIR.uLowSea.value.set(...(C.lowSea || [0, 1, 0, .06]));
  AIR.uFrost.value = C.frost; AIR.uWet.value = C.wet; AIR.uSoot.value = C.soot; AIR.uSea.value = C.sea; AIR.uGlory.value = C.glory || 0;
  if (key){ key.color.setRGB(...C.keyCol); key.intensity = C.key; }
}

export function makeDome(){
  const mk = full => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: full, uniforms: AIR, defines: full ? { FULL: 1 } : {}, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }', fragmentShader: /* glsl */`
    precision highp sampler3D; varying vec3 vD; uniform sampler3D uNoise; uniform float uDisc, uStars, uCirrus, uTime; uniform vec3 uCirCol, uCloud, uShade; uniform vec4 uDeck; ${SKY_GLSL}
    float h1(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    void main(){ vec3 d = normalize(vD), c = skyBase(d);
      #ifdef FULL
      if (uStars > 0.){ vec3 q = d * 190., i = floor(q), s = vec3(0.); for (int k = 0; k < 2; k++){ vec3 g = i + float(k) * 71.; float r = h1(g); if (r > .985){ vec3 o = i + .5 + (vec3(h1(g + 3.), h1(g + 7.), h1(g + 13.)) - .5) * .6; float m = pow(h1(g + 19.), 5.); float w = length(q - o); s += (.25 + 5. * m) * smoothstep(.17 + .10 * m, .0, w) * mix(vec3(.7, .8, 1.), vec3(1., .85, .7), h1(g + 23.)); } }
        c += s * uStars * smoothstep(.03, .45, d.y) * smoothstep(.35, .02, dot(c, vec3(.3, .5, .2))); }
      if (uCirrus > 0. && d.y > .015){ vec2 p = d.xz / (d.y + .09); vec3 a = vec3(p.x * .055 + uTime * .0004, p.y * .16, .37); float n = texture(uNoise, a + (texture(uNoise, a * .5).g - .5) * .14).b * .65 + texture(uNoise, a * vec3(3.1, 2.3, 1.)).b * .35;
        float k = smoothstep(.50, .80, n) * smoothstep(.015, .10, d.y) * exp(-d.y * 1.6); float s = max(dot(d, uSun), 0.); c = mix(c, uCirCol * (.35 + 1.1 * pow(s, 5.)) + c * .5, k * uCirrus * .8); }
      float s = dot(d, uSun); float up_ = smoothstep(-.004, .004, d.y) * smoothstep(-.02, .01, uSun.y); c += up_ * (uDisc * vec3(1., .72, .42) * smoothstep(.99992, .99996, s) + uDisc * uGlow * .010 * pow(max(s, 0.), 2200.));
      #else
      if (uDeck.x > 0.) c = mix(c, mix(uShade, uCloud, .45), smoothstep(.0, -.18, d.y) * .85);   // (what the metal mirrors from below: the cloud sea)
      c *= mix(.22, 1.25, smoothstep(.36, .62, texture(uNoise, d * .31 + .17).b * .6 + texture(uNoise, vec3(d.x, d.y * .2, d.z) * .9).b * .4)); c += uDisc * uGlow * .35 * smoothstep(.985, .999, dot(d, uSun));   // (metal needs something dark to mirror: the building itself)
      #endif
      gl_FragColor = vec4(c, 1.); }` });
  const geo = new THREE.SphereGeometry(1, 48, 32), dome = new THREE.Mesh(geo, mk(true)), mirror = new THREE.Mesh(geo, mk(false)); dome.frustumCulled = mirror.frustumCulled = false; dome.renderOrder = -10; dome.userData.matte = 'hide';
  mirror.scale.setScalar(5); mirror.material.vertexShader = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  return { dome, mirror };
}

/* the cloud, marched: reads the picture's depth, writes light and (alpha) what gets through */
export const CLOUD_FRAG = /* glsl */`
precision highp sampler3D; varying vec2 vUv; uniform sampler2D tDepth; uniform sampler3D uNoise; uniform mat4 uInvPV; uniform vec3 uEye; uniform vec4 uDeck; uniform vec2 uDeckY; uniform vec4 uLowSea; uniform vec3 uCloud, uShade; uniform float uTime, uSeed, uGlory, uLampN; uniform vec4 uLamp[8]; uniform vec3 uLampCol[8]; ${SKY_GLSL}
float dens(vec3 p, float lod){
  bool lo = uLowSea.z > 0. && p.y < uLowSea.y + (uLowSea.y - uLowSea.x) * .26; vec2 Y = lo ? uLowSea.xy : uDeckY; float cov = lo ? uLowSea.z : uDeck.x; if (cov <= 0.) return 0.; if (lo) p.xz += vec2(911., 377.);
  float H = (p.y - Y.x) / (Y.y - Y.x); if (H <= 0. || H >= 1.25) return 0.;
  vec2 w = p.xz + vec2(uTime * 1.1, uTime * .35);
  float big = texture(uNoise, vec3(w / 1500., .21)).b, mid = texture(uNoise, vec3(w / 520., .63)).b, top = (big * .62 + mid * .38 - .5) * 2.1 + cov + (lo ? 0. : uDeck.w * exp(-dot(p.xz, p.xz) / 16000.));
  vec3 q = vec3(w.x, p.y * 1.15, w.y); float b = texture(uNoise, q / 236.).r;
  float d = (top - H) * 2.3 + (b - .42) * 1.25; d *= smoothstep(0., .10, H); if (d <= 0.) return 0.;
  if (lod > .01){ float e = texture(uNoise, q / 61. + vec3(0., -uTime * .002, 0.)).g * .65 + mix(.5, texture(uNoise, q / 17.).g, smoothstep(.55, .9, lod)) * .35; d -= mix(.31, (1. - e) * .62, lod) * (1. - smoothstep(.25, 1.1, d)); } else d -= .31 * (1. - smoothstep(.25, 1.1, d));      // (its small curls fade with distance, before the steps of the march would alias them into grain)
  return clamp(d, 0., 1.);
}
/* what the tower keeps from the cloud at p: a long soft shadow along the light (d.w: the crown's height) */
float towerShade(vec3 p, vec3 L){ vec2 a = normalize(L.xz + 1e-5); float along = -dot(p.xz, a), off = abs(p.x * a.y - p.z * a.x), top = p.y + along * L.y / max(length(L.xz), .05); return 1. - .86 * smoothstep(0., 14., along) * smoothstep(20. + along * .02, 9., off) * smoothstep(618., 575., top) * exp(-along * .0011); }
float hg(float c, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .25; }
void main(){
  if ((uDeck.x <= 0. || uDeck.y <= 0.) && uLowSea.z <= 0.){ gl_FragColor = vec4(0., 0., 0., 1.); return; }
  float z = texture2D(tDepth, vUv).r; vec4 h = uInvPV * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 W = h.xyz / h.w, d = W - uEye; float far = z >= .99999 ? 9000. : length(d); d = normalize(d);
  bool two = uLowSea.z > 0.; float a = two ? uLowSea.x : uDeckY.x, b = uDeck.x > 0. ? uDeckY.y + (uDeckY.y - uDeckY.x) * .25 : uLowSea.y + (uLowSea.y - uLowSea.x) * .25, g0 = uLowSea.y + (uLowSea.y - uLowSea.x) * .25, g1 = uDeckY.x, t0 = 0., t1 = far;
  if (abs(d.y) > 1e-4){ float ta = (a - uEye.y) / d.y, tb = (b - uEye.y) / d.y; t0 = max(0., min(ta, tb)); t1 = min(far, max(ta, tb)); } else if (uEye.y < a || uEye.y > b) t1 = -1.;
  if (two && uDeck.x > 0. && uEye.y > g0 && uEye.y < g1) t0 = max(t0, (d.y > 0. ? g1 - uEye.y : g0 - uEye.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y));   // (the clear air between the two seas)
  t1 = min(t1, t0 + 5200.); vec3 acc = vec3(0.); float T = 1.;
  if (t1 > t0){
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uSeed * 5.588238, vec2(.06711056, .00583715)))), s = dot(d, uSun), ph = min(mix(hg(s, .72), hg(s, -.12), .55) * 3.1, 1.25), t = t0, st = 1.6;
    vec3 L = normalize(vec3(uSun.x, max(uSun.y, .06), uSun.z)); float aver = 0., wsum = 0.;
    t += j * max(1.6, t0 * .012);
    for (int i = 0; i < 84; i++){ if (t > t1 || T < .012) break; st = max(1.7, t * .014) * (1. + t0 * .0004); vec3 p = uEye + d * t; if (two && p.y > g0 && p.y < g1){ if (abs(d.y) < 1e-4) break; float leap = ((d.y > 0. ? g1 : g0) - p.y) / d.y; t += leap + .05; continue; } float D = dens(p, 1. - smoothstep(320., 1500., t));
      if (D > .003){ float od = 0., l = 5.; for (int k = 0; k < 4; k++){ od += max(dens(p + L * l, 0.), 0.) * l * .62; l *= 1.9; }
        bool lo = two && p.y < g0; vec2 Y = lo ? uLowSea.xy : uDeckY; float dn = lo ? uLowSea.w : uDeck.y, sg = D * dn, H = clamp((p.y - Y.x) / (Y.y - Y.x), 0., 1.), sh = exp(-od * dn * 1.25) * .84 + exp(-od * dn * .24) * .16, pw = (1. - exp(-D * 3.5) * .55) * towerShade(p, L);
        vec3 li = uCloud * sh * pw * (.55 + ph) + uShade * (.34 + .9 * H * H) * max(uDeck.z, .001); for (int k = 0; k < 8; k++){ if (float(k) >= uLampN) break; vec3 q = uLamp[k].xyz - p; float r2 = dot(q, q); li += uLampCol[k] * uLamp[k].w * 15. / (6. + r2) * exp(-sqrt(r2) * .11); } float dT = exp(-sg * st), w = T * (1. - dT); acc += li * w; aver += t * w; wsum += w; T *= dT; t += st; }
      else t += st * 1.7; }
    { float an = acos(clamp(-s, -1., 1.)) * 57.3, gl = 0.; vec3 ring = vec3(exp(-pow((an - 9.2) / 1.5, 2.)), exp(-pow((an - 7.6) / 1.5, 2.)), exp(-pow((an - 6.0) / 1.5, 2.))) + .45 * vec3(exp(-pow((an - 16.4) / 1.9, 2.)), exp(-pow((an - 14.2) / 1.8, 2.)), exp(-pow((an - 12.) / 1.8, 2.))) + .5 * exp(-an * an / 9.); acc += acc * ring * .75 * uGlory; }   // (a glory: the round rainbow opposite the sun)
    if (wsum > 0.){ vec4 A = airTo(uEye, uEye + d * (aver / wsum)); acc = acc * A.a + A.rgb * (1. - T); float dm = aver / wsum; acc = mix(acc, skyBase(normalize(vec3(d.x, .012, d.z))) * (1. - T), smoothstep(1200., 5200., dm) * .72); }      // (far off it goes into the light of the horizon)
  }
  gl_FragColor = vec4(acc, T);
}`;
