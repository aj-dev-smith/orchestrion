import * as THREE from 'three';
import { GLSL, NOISE } from './clocktower-light.js';
import { NS, NR } from './clocktower-home-score.js';
/* ============================================================
   What the eight miniature worlds are made of: one body material (vertex colours; a slot that a note lights; a lamp
   of the world's own), the inside of the glass painted as that world's sky, and a small kit that merges parts.
   Everything stands in a marble's own frame: its centre at 0, +z toward the middle of the stage.
   ============================================================ */
export const RIN = 11.35;                                                     // the inside of the glass
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** one world's uniforms, over the room's */
export const toyUniforms = (U, kind) => ({ ...U, uN: { value: new Float32Array(NS + 2) }, uS: { value: new Float32Array(NS + 2) }, uRing: { value: Array.from({ length: NR }, () => new THREE.Vector4(99, 0, 0, 0)) }, uHeat: { value: 0 }, uWake: { value: 0 }, uKind: { value: kind },
  uCtr: { value: v3() }, uYaw: { value: 0 }, uKey: { value: v3(1, 1, 1) }, uFill: { value: v3(.2, .2, .2) }, uLamp: { value: v3(0, 0, 0) }, uLampC: { value: v3() }, uSunIn: { value: .5 } });

export const V3N = /* glsl */`
  float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1., 0., 0.)), f.x), mix(h3(i + vec3(0., 1., 0.)), h3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(h3(i + vec3(0., 0., 1.)), h3(i + vec3(1., 0., 1.)), f.x), mix(h3(i + vec3(0., 1., 1.)), h3(i + 1.), f.x), f.y), f.z); }
  float fbm3(vec3 p){ return .53 * vn(p) + .27 * vn(p * 2.03 + 5.) + .13 * vn(p * 4.1 + 9.) + .07 * vn(p * 8.3 + 2.); }
  vec3 heatC(float T){ return vec3(1.9, .62, .10) * smoothstep(.18, .75, T) * T + vec3(1.6, 1.25, .62) * smoothstep(.62, 1.15, T) + vec3(.16, .015, .004) * smoothstep(.0, .3, T); }`;
/** lit(albedo, normal, to the eye, metal, rough, place, sun 0..1): a key from the stage's side, over the left shoulder; the world's lamp; the clock's sun from behind; its fill */
export const TOY = /* glsl */`
  uniform vec3 uKey, uFill, uLamp, uLampC, uCtr; uniform float uYaw, uHeat, uWake, uSunIn; uniform float uN[${NS + 2}], uS[${NS + 2}]; uniform vec4 uRing[${NR}]; uniform int uKind;
  vec3 turnY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
  vec3 lit(vec3 alb, vec3 N, vec3 V, float metal, float rough, vec3 P, float sun){
    vec3 K = normalize(turnY(vec3(-.45, .55, .72), uYaw)), F0 = mix(vec3(.04), alb, metal); vec3 dif = alb * (1. - .8 * metal); float sh = 2. / (rough * rough * rough * rough + .002);
    vec3 c = dif * uFill * (.60 + .40 * N.y) + dif * uKey * max(0., dot(N, K) * .86 + .14); vec3 H = normalize(K + V); float ks = pow(max(dot(N, H), 0.), min(sh, 300.)) * (.10 + .10 / (rough * rough)); c += F0 * uKey * min(ks, 5.);
    vec3 d = turnY(uLamp, uYaw) + uCtr - P; float l2 = dot(d, d); d /= sqrt(l2 + 1e-4); c += dif * uLampC * max(0., dot(N, d) * .75 + .25) * 14. / (l2 + 9.); H = normalize(d + V); c += F0 * uLampC * min(4., pow(max(dot(N, H), 0.), min(sh, 200.)) * (.1 + .1 / (rough * rough))) * 14. / (l2 + 9.);
    H = normalize(uSun + V); c += uSunC * uDisc * sun * uSunIn * (dif * max(0., dot(N, uSun) * .85 + .15) * .30 + F0 * min(4., pow(max(dot(N, H), 0.), min(sh, 260.))) * .20);
    c += dif * (uHor * uDisc * (.8 + 1.6 * uSunIn) + uFill * .5) * max(0., -N.y);      // (the white floor and the clouds, from below)
    float fr = pow(1. - max(dot(N, V), 0.), 4.); vec3 R = reflect(-V, N); R.y = abs(R.y); c += (F0 + (1. - F0) * fr * (1. - rough)) * mix(uFill * 1.6, ctSky(normalize(R)), .4) * (1. - .7 * rough) * (.35 + .65 * metal);
    return c; }`;
const VARY = `varying vec3 vP, vN, vC, vL; varying vec4 vK; varying vec2 vM; varying float vSun;`;

/** the body material. aK = (slot, how much a note there lights it, how much having been played does, form: 1 = it grows when it has been played, 2 = it sways, 3 = it swims); aM = (metal, rough) */
export function bodyMat(u, { detail = '', side = THREE.FrontSide } = {}){
  return new THREE.ShaderMaterial({ uniforms: u, fog: false, side, vertexShader: `attribute vec4 aK; attribute vec2 aM; attribute vec3 aO; ${VARY} ${NOISE} ${GLSL} uniform float uN[${NS + 2}], uS[${NS + 2}], uHeat;
      void main(){ int s = int(aK.x + .5); vec3 p = position; vec3 n = normal; if (aK.w > .5 && aK.w < 1.5) p = aO + (p - aO) * max(.001, uS[s]);
        if (aK.w > 1.5 && aK.w < 2.5){ float h = p.y - aO.y; p.x += sin(uT * 1.1 + p.y * .7 + aO.x * 3.) * .035 * h; p.z += cos(uT * .9 + p.y * .6 + aO.z * 3.) * .03 * h; }
        if (aK.w > 2.5) p.y += sin(uT * 1.57 - aO.x * 2.6) * .55 * aO.x * aO.x;
        vC = color; vK = aK; vM = aM; vL = p;
        #ifdef USE_INSTANCING
          p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;
        #endif
        vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix) * n; vSun = ctLight(vP); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${VARY} ${NOISE} ${GLSL} ${V3N} ${TOY}
      void main(){ int s = int(vK.x + .5); vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N; vec3 alb = vC; float metal = vM.x, rough = vM.y, hot = uN[s], stay = uS[s]; vec3 emi = vC * (vK.y * hot + vK.z * min(1., stay)); float g = vn(vL * 2.3) * .6 + vn(vL * 7.) * .4; alb *= .80 + .40 * g;
        ${detail} vec3 c = lit(alb, N, V, metal, rough, vP, vSun) + emi; gl_FragColor = vec4(min(c, vec3(6.)), 1.); }`, vertexColors: true });
}

/** the sky painted on the inside of the glass */
export function skyMat(u){
  return new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, fog: false, transparent: true, depthWrite: true,      // (it hides the hall behind it, its shafts of light too)
    vertexShader: `varying vec3 vP, vL; void main(){ vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP, vL; ${NOISE} ${GLSL} ${V3N} ${TOY}
      float stars(vec3 d, float f, float k){ vec3 q = d * f, i = floor(q); float h = h3(i); if (h < k) return 0.; vec3 o = i + .5 + .3 * (vec3(h3(i + 3.), h3(i + 5.), h3(i + 9.)) * 2. - 1.); return smoothstep(.17, .02, length(q - o)) * (.4 + 1.6 * (h - k) / (1. - k)) * (.75 + .25 * sin(uT * 3. + h * 90.)); }
      void main(){ vec3 d = normalize(vL); float y = d.y, h = uHeat;      // (normalized HERE: at the marble's outline a covered sample lies outside its triangle, vL comes out long, and pow(…, 9.) of it was a white flash)
         vec3 V = normalize(vP - cameraPosition), S = -normalize(turnY(d, uYaw)); float thru = pow(max(dot(V, uSun), 0.), 14.), L = ctLight(vP - uSun * 2.); vec3 c = vec3(0.); float a = 1.; vec3 tint = vec3(1.);
        if (uKind == 0){ float n = fbm3(d * 3. + vec3(0., uT * .03, 0.)); c = mix(vec3(.012, .060, .034), vec3(.26, .26, .17), smoothstep(-.5, .75, y + .25 * n)); c = mix(c, vec3(.060, .19, .085), .6 * smoothstep(.35, .7, fbm3(d * 5. + 3.))) ; c *= .78 + .3 * h; a = .93; tint = vec3(.95, 1., .7); }
        else if (uKind == 1){ float n = fbm3(d * 2.6 + 4.); c = mix(vec3(.075, .016, .002), vec3(.42, .135, .010), smoothstep(-.8, .6, y * .5 + n - .15 + .35 * d.x)); c *= .62 + .35 * h; a = .97; tint = vec3(1., .72, .28); }
        else if (uKind == 2){ float n = fbm3(d * 2.2); c = mix(vec3(.018, .014, .034), vec3(.095, .052, .070), smoothstep(-.7, .8, y + n - .4)); c += vec3(.30, .17, .08) * pow(max(0., dot(d, normalize(vec3(-.6, .55, -.6)))), 5.); a = .97; tint = vec3(1., .84, .62); }
        else if (uKind == 3){ c = mix(vec3(.78, .20, .060), mix(vec3(.20, .055, .17), vec3(.016, .018, .080), smoothstep(.10, .75, y)), smoothstep(-.42, .22, y)); c *= .78; c += vec3(.9, .85, .7) * stars(d, 26., .955) * smoothstep(.15, .5, y); a = .98; tint = vec3(1., .55, .32); }
        else if (uKind == 4){ float w = y + .06 * vn(d * 5. + uT * .3), ray = pow(vn(vec3(d.xz / (1.35 + d.y) * 7., uT * .18)), 2.); c = mix(vec3(.002, .030, .048), vec3(.018, .205, .205), smoothstep(-.8, .95, w)); c += vec3(.22, .60, .46) * ray * smoothstep(-.35, .9, y) * .55; float ca = abs(vn(d * 9. + uT * .35) - vn(d * 9. + 7. - uT * .3)); c += vec3(.30, .60, .45) * smoothstep(.10, .0, ca) * smoothstep(.3, -.6, y) * .30; c *= .85 + .35 * h; a = .97; tint = vec3(.45, 1., .85); }
        else if (uKind == 5){ float n = fbm3(d * 2.4 + vec3(0., -uT * .10, 0.)); c = mix(vec3(.105, .018, .005), vec3(.010, .006, .008), smoothstep(-.7, .4, y - .3 + .7 * n)); c += vec3(.55, .11, .014) * pow(n, 3.) * (.3 + 1.1 * h); a = .985; tint = vec3(1., .42, .16); }
        else if (uKind == 6){ c = mix(vec3(.050, .115, .155), vec3(.006, .014, .040), smoothstep(-.05, .8, y)); c += vec3(.10, .17, .20) * exp(-abs(y + .18) * 7.); c += vec3(.75, .88, 1.) * (stars(d, 20., .93) + .7 * stars(d, 34., .95)) * smoothstep(-.1, .2, y); c += vec3(.20, .26, .28) * pow(max(0., dot(d, normalize(vec3(-.22, .36, -.62)))), 9.); a = .985; tint = vec3(.8, .92, 1.); }
        else { float n = fbm3(d * 2.6 + 3.); c = mix(vec3(.21, .050, .085), vec3(.010, .013, .065), smoothstep(-.55, .25, y + .3 * (n - .5))); c += vec3(.30, .16, .42) * smoothstep(.5, .8, n) * .5; c += vec3(1., .92, .78) * (stars(d, 18., .90) + .6 * stars(d, 30., .93)) * smoothstep(-.35, .1, y); a = .98; tint = vec3(1., .75, .55); }
        float rim = 1. - abs(dot(V, normalize(turnY(d, uYaw)))); c *= 1. - .35 * rim * rim * rim; c = c * (.88 + .30 * uDay) + uSunC * tint * uDisc * uSunIn * (.012 * thru + .0010) * (.3 + .7 * L);      // (the clock's sun comes through it)
        a *= smoothstep(0., .25, uWake); gl_FragColor = vec4(min(c, vec3(4.)) * a, a); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
}

/** a kit of parts → one geometry with aK / aM / aO and colours */
export class Kit {
  constructor(){ this.p = []; this.n = []; this.c = []; this.k = []; this.m = []; this.o = []; this.col = new THREE.Color(); }
  add(g, color, { slot = NS, hot = 0, stay = 0, form = 0, metal = 0, rough = .7, o = [0, 0, 0], at = null, tint = null } = {}){
    const q = g.index ? g.toNonIndexed() : g; if (at) q.translate(...at); const P = q.attributes.position, N = q.attributes.normal; this.col.set(color); const { r, g: gr, b } = this.col, t = [0, 0, 0];
    for (let i = 0; i < P.count; i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i); this.p.push(x, y, z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); t[0] = r; t[1] = gr; t[2] = b; if (tint) tint(x, y, z, t); this.c.push(t[0], t[1], t[2]); const k = slot, oo = typeof o === 'function' ? o(x, y, z) : o; this.k.push(k, hot, stay, form); this.m.push(metal, rough); this.o.push(oo[0], oo[1], oo[2]); }
    if (q !== g) q.dispose(); g.dispose(); return this; }
  geo(){ const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aK', this.k, 4); f('aM', this.m, 2); f('aO', this.o, 3); return g; }
}
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const ball = (r, x = 0, y = 0, z = 0, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h).translate(x, y, z);
export const rod = (a, b, r0, r1 = r0, n = 10) => { const A = v3(...a), B = v3(...b), d = B.clone().sub(A), l = d.length(); return new THREE.CylinderGeometry(r1, r0, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
export const tube = (pts, r, seg = 40, n = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), closed), seg, r, n, closed);
export const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
