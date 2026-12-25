/* THE WORKPIECE: a molten ball, 45 m across, and the moon it is beaten into. One sphere, one shader. Its crust is
   plates of scale with the heat between them; every blow of the song is in it as a crater with a birth time, so the
   face at any moment is a function of songTime. Cold, the same craters and seas are lit from the side. */
import * as THREE from 'three';
import { NOISE, HEAT, LIT, OUT } from './furnace-light.js';
import { SUN, MAX_HITS, MAUL, hammerDir, qrot } from './furnace-score.js';
export const BLOWS = 6;
const DENTS = /* glsl */`
  uniform vec4 uCr[${MAX_HITS}]; uniform vec4 uCq[${MAX_HITS}]; uniform int uN; uniform float uNow;
  float h1v(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }`;
const VERT = /* glsl */`${DENTS}
  uniform vec4 uSq; varying vec3 vP, vW;
  void main(){ vec3 p = normalize(position); vP = p; float h = 0.;
    for (int i = 0; i < ${MAX_HITS}; i++){ if (i >= uN) break; vec4 q = uCq[i]; if (q.x > uNow) continue; float c = dot(p, uCr[i].xyz); if (c < uCr[i].w) continue; float a = acos(min(1., c)) / q.y, g = min(1., (uNow - q.x) / .05), D = q.z > .5 ? .6 : min(.75, q.y * 9.);
      h += g * D * (a < 1. ? (q.z > .5 ? smoothstep(.75, 1., a) * 1.25 - 1. : a * a * 1.25 - 1.) : .25 * exp(-(a - 1.) * 4.)); }
    vec3 w = (modelMatrix * vec4(p * (${SUN.R.toFixed(1)} + h), 0.)).xyz; float k = dot(w, uSq.xyz); w += uSq.xyz * k * (-uSq.w) + (w - uSq.xyz * k) * uSq.w * .45;
    vW = w + vec3(modelMatrix[3]); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;
const FRAG = /* glsl */`
  varying vec3 vP, vW; uniform float uT2, uShell, uCarry, uFace, uPulse; uniform vec4 uBlow[${BLOWS}]; uniform float uBF[${BLOWS}]; uniform vec4 uOpen[4]; uniform float uSeal[6]; uniform mat3 uRot; ${DENTS} ${NOISE} ${HEAT} ${LIT}
  vec3 h3(vec3 c){ return vec3(h1(c), h1(c + 7.3), h1(c + 13.7)); }
  /* plates: the distance to the nearest edge between two cells of scale, and which plate this is. They drift: the metal turns over */
  vec2 plates(vec3 q, float t){ vec3 i = floor(q), f = q - i; float d1 = 9., d2 = 9., id = 0.; vec3 r1 = vec3(0.), r2 = vec3(0.);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 g = vec3(x, y, z), o = h3(i + g); vec3 r = g + .5 + .4 * sin(t * (.5 + o.x) + 6.28 * o) - f; float d = dot(r, r); if (d < d1){ d2 = d1; r2 = r1; d1 = d; r1 = r; id = o.x; } else if (d < d2){ d2 = d; r2 = r; } }
    return vec2(dot(.5 * (r1 + r2), normalize(r2 - r1 + 1e-5)), id); }
  /* small craters of one size: slope toward the centre (a tangent vector) and albedo */
  vec4 pits(vec3 p, float f){ vec3 q = p * f, i = floor(q); vec4 o = vec4(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 c = i + vec3(x, y, z); if (h1(c + 21.) > .62) continue; vec3 e = q - (c + .5 + .42 * (h3(c) * 2. - 1.)); float r = .13 + .27 * h1(c + 3.1) * h1(c + 5.), d = length(e) / r; if (d < 1.7){ float s = d < 1. ? 1.9 * d * d : -.75 * (1.7 - d); o.xyz += normalize(e + 1e-5) * s; o.w += smoothstep(.75, 1., d) * (1. - smoothstep(1., 1.6, d)) - .5 * (1. - smoothstep(.3, .9, d)); } } return o; }
  const vec3 TEMPER[6] = vec3[6](vec3(.92, .64, .26), vec3(.70, .34, .15), vec3(.42, .23, .44), vec3(.14, .33, .55), vec3(.44, .68, .90), vec3(.98, .97, .93));
  void main(){
    vec3 p = normalize(vP), n = normalize(vW - uSun.xyz), V = normalize(cameraPosition - vW); float mu = clamp(dot(n, V), 0., 1.);
    vec3 wob = vec3(vn(p * 4.), vn(p * 4. + 9.), vn(p * 4. + 19.)) - .5, w2 = vec3(vn(p * 13.), vn(p * 13. + 9.), vn(p * 13. + 19.)) - .5; vec3 ps = normalize(p + wob * .17 + w2 * .05), pc = normalize(p + w2 * .018);
    // THE FACE: every blow so far
    float sea = 0., bright = 0., floorH = 0., rimH = 0., chill = 0., brand = 0., dull = 0.; vec3 g = vec3(0.);
    for (int i = 0; i < ${MAX_HITS}; i++){ if (i >= uN) break; vec4 q = uCq[i]; if (q.x > uNow) continue; vec3 cd = uCr[i].xyz; bool big = q.z > .5; vec3 pp = big ? ps : pc; float c = dot(pp, cd), age = uNow - q.x;
      if (q.w > .05){ float d = acos(clamp(dot(pc, cd), -1., 1.)); if (d < 1.1){ vec3 e = p - cd * dot(p, cd), u = normalize(cross(cd, vec3(.2, 1., .1))), v = cross(cd, u); float a = atan(dot(e, u), dot(e, v)), s = vn(vec3(cos(a), sin(a), 0.) * 9. + cd * 9.); s = pow(s, 5.) * 6. + .35 * pow(vn(vec3(cos(a), sin(a), .3) * 31. + cd), 4.); bright += q.w * (s * exp(-d / (.13 + .22 * q.w)) * smoothstep(q.y * .9, q.y * 1.6, d) + .55 * exp(-pow(d / (q.y * 1.9), 2.))); } }
      if (c < uCr[i].w) continue; float a = acos(min(1., c)) / q.y; vec3 e = normalize(p - cd * dot(p, cd) + 1e-6); float grow = min(1., age / .05);
      if (uHeat > .012 && age < 14.){   // what a blow leaves in hot metal: white at first, then a chilled black dent as wide as the die in a bright raised rim, which creeps back to the crater it will be
        float ah = a * q.y / mix(max(q.y * 1.5, .165), max(q.y, .05), smoothstep(1.2, 7., age)) + .10 * (vn(p * 26.) - .5), old = exp(-max(0., age - .25) / 3.6);
        chill = max(chill, (1. - smoothstep(.72, .92, ah)) * smoothstep(.10, .55, age) * old); brand = max(brand, exp(-pow((ah - 1.02) / .10, 2.)) * smoothstep(.04, .2, age) * old); if (big) dull = max(dull, (1. - smoothstep(.6, 1.3, a)) * smoothstep(.3, 1.5, age) * exp(-age / 9.)); }
      if (big){ a = a / 1.16 + .30 * (vn(p * 7.) - .5) + .20 * (vn(p * 21.) - .5); sea += grow * (1. - smoothstep(.45, 1.35, a)); g += e * grow * .42 * exp(-pow((a - .96) / .12, 2.)); rimH += grow * exp(-pow((a - 1.04) / .10, 2.)) * .2; }
      else { g += e * grow * (.55 + .45 * smoothstep(.02, .06, q.y)) * (a < 1. ? 1.7 * a * a * (.35 + .65 * smoothstep(.25, .8, a)) : -.85 * exp(-(a - 1.) * 5.)); rimH += grow * exp(-pow((a - 1.) / .16, 2.)); floorH = max(floorH, grow * (1. - smoothstep(.5, .95, a))); } }
    sea = smoothstep(.52, .76, sea); bright = min(bright, 1.) * (1. - .30 * sea);

    // HOT: scale over the melt
    float K = uHeat; vec3 hot = vec3(0.);
    if (K > .012){
      vec3 q = p * 3.1 + .8 * (vec3(vn(p * 9.), vn(p * 9. + 4.), vn(p * 9. + 8.)) - .5); vec2 A = plates(q, uT * .10), B = plates(p * 10. + 1.2 * (vec3(vn(p * 14.), vn(p * 14. + 4.), vn(p * 14. + 8.)) - .5) + 3., uT * .17); float flow = fbm(p * 3.1 + vec3(0., uT * .035, uT * .02)), fine = fbm(p * 17. - uT * .05);
      float brk = 0., wave = 0., burst = 0., star = 0., fresh = 0., melt = 0.;
      for (int i = 0; i < 4; i++){ float a = acos(clamp(dot(p, uOpen[i].xyz), -1., 1.)) + .28 * (flow - .5) + .10 * (fine - .5); float s = uOpen[i].w, W = step(1e-4, s) * (.66 + .40 * (1. - exp(-s * 11.)) + s * 1.0); float o = smoothstep(0., .14, W - a) * (1. - smoothstep(1.0, 1.35, a)); brk = max(brk, o); melt = max(melt, o * exp(-s * 1.1)); fresh = max(fresh, step(1e-4, s) * exp(-s * 3.)); }
      brk = mix(1., brk, uShell);
      for (int k = 0; k < ${BLOWS}; k++){ float s = uBlow[k].w; if (s > 5.) continue; float a = acos(clamp(dot(p, uBlow[k].xyz), -1., 1.)), f = uBF[k]; if (f < 0.){ float q = a + .10 * (flow - .5); wave -= f * 1.5 * exp(-pow((q - .10 - s * 1.75) / (.07 + .05 * s), 2.)) * exp(-s * .9); continue; }   // (the drum alone, far off: one slow ring, and no blow)
         wave += f * exp(-pow((a - .16 - s * 2.9) / (.05 + .06 * s), 2.)) * exp(-s * 1.7); burst += f * (exp(-pow(a / .30, 4.)) * exp(-s * 4.4) + .40 * exp(-a * a / .16) * exp(-s * 2.6));
        if (s < .9 && a < 1.1){ vec3 e = p - uBlow[k].xyz * dot(p, uBlow[k].xyz), u = normalize(cross(uBlow[k].xyz, vec3(.2, 1., .1))), v = cross(uBlow[k].xyz, u); float az = atan(dot(e, u), dot(e, v)) * 2.07 + 1.1 * (vn(p * 6.) - .5) + .4 * (vn(p * 21.) - .5), sp = abs(fract(az + float(k) * .37) - .5); star += f * (1. - smoothstep(.0, .012 / (a + .06) + .004, .5 - sp)) * smoothstep(0., .05, s * 6. + .28 + .8 * fresh - a) * exp(-s * 5.) * (1. - smoothstep(.5, 1.1, a)); } }   // (cracks that run from the die)
      float w = mix(.010, .10, smoothstep(.15, 1.05, K)) * (.06 + 4.6 * pow(flow, 3.2)) * (.45 + 1.1 * A.y) + .04 * burst + .05 * wave + .055 * uPulse, c1 = 1. - smoothstep(w * .35, w, A.x), c2 = (1. - smoothstep(w * .3, w * .8, B.x)) * smoothstep(.35, .9, K + .5 * burst) * .75;
      float skin = K * (.27 + .44 * smoothstep(.27, .70, flow) + .22 * (A.y - .5) + .26 * (fine - .5)) + .34 * melt * (.6 + .5 * flow) - .10 * rimH + .05 * floorH - .10 * sea * (1. - smoothstep(0., 1., burst)), core = min(.88, .34 + .56 * K) + .12 * (fine - .5) + .22 * uPulse;
      float shut = mix(.05 + .12 * smoothstep(.98, 1., flow), 1., brk), crk = clamp(max(c1, c2), 0., 1.), T = mix(skin, core, crk); T *= 1. - .30 * dull; T = mix(T, .13 + .10 * fine + .16 * crk, chill * .88) + .30 * brand; T *= shut;
      T = max(T, (1. - brk) * .52 * (1. - smoothstep(.006, .022, A.x)) * smoothstep(.38, .62, flow + .2 * A.y)) + .62 * burst * mix(1., brk, smoothstep(.26, .65, 1. - fresh)) + (.10 + .42 * crk) * wave * mix(.35, 1., brk) + .85 * star * max(brk, fresh);
      T *= 1. - uFace * smoothstep(.0, .5, .55 - mu) * .4;
      T = max(T, (1. - brk) * (.10 + .16 * fine) * smoothstep(.75, .0, mu) * K);   // (a dull red limb: there is a fire in there)
      float relief = 1. + .22 * clamp(dot(mat3(viewMatrix) * (uRot * g), vec3(-.4, .75, .3)), -1., 1.);
      hot = heat(T) * mix(.62, 1.06, pow(mu, .55)) * relief * smoothstep(.0, .05, K); hot += vec3(.010, .011, .015) * uAmb * (.4 + fine) * (1. - uCold); }

    // COLD: the same face by its own light, from the side
    vec3 moon = vec3(0.); float lum = max(uCold, uCarry);
    if (lum > .002){
      vec4 a = pits(p, 9.), b = pits(p + 3., 19.), c = pits(p - 5., 41.); float high = 1. - .72 * sea, gr = fbm(p * 11.), gg = fbm(p * 30.);
      vec3 sl = g * 1.05 + high * (.95 * a.xyz + .85 * b.xyz + .65 * c.xyz) + .5 * (vec3(vn(p * 38.), vn(p * 38. + 5.), vn(p * 38. + 9.)) - .5);
      vec3 N = normalize(uRot * (p + .36 * (sl - p * dot(sl, p)))), L = normalize(vec3(-.55, .34, .76)); float nl = dot(N, L), day = dot(n, L);
      float al = mix(.47, .13, smoothstep(0., 1., sea * (.62 + .75 * gr))) + .42 * (gr - .5) + .20 * (gg - .5) + high * (.16 * a.w + .15 * b.w + .12 * c.w) + .46 * bright + .10 * rimH * high - .05 * floorH;
      float lam = clamp(nl * 1.1 + .05, 0., 1.) * smoothstep(-.12, .16, day); lam = min(.86, mix(lam, sqrt(max(lam, 0.)), .5));
      vec3 tint = vec3(.30, .30, .34); float x = dot(n, normalize(vec3(.86, -.18, .46))), edge = 0., lvl = .30;
      for (int k = 0; k < 6; k++){ float s = uSeal[k]; if (s < 0.) continue; float f = 1.25 - 2.5 * smoothstep(0., .8, s / .85) , on = smoothstep(-.05, .05, x + .10 * (gr - .5) - f); tint = mix(tint, k == 5 ? TEMPER[k] : TEMPER[k] * .8, on); lvl = mix(lvl, k == 5 ? 1.0 : .50 + .06 * float(k), on); edge += exp(-pow((x + .10 * (gr - .5) - f) / .035, 2.)) * exp(-s * 1.3); }
      if (uCarry > .002){ tint = TEMPER[5]; lvl = 1.; }
      float glint = pow(clamp(dot(reflect(-V, N), L), 0., 1.), 14.) * (1. - smoothstep(.62, .95, lvl)) * .9;
      float lim = pow(1. - mu, 2.2) * smoothstep(-.15, .75, dot(n, normalize(vec3(.72, .52, -.30)))) * (1. - uCarry);
      moon = lum * (tint * al * (lam * 1.12 + .035) * lvl * mix(.86, 1., pow(mu, .4)) + tint * glint * lvl + tint * edge * .55) + lum * vec3(.20, .30, .50) * lim * (.35 + .9 * al) * (1. - .5 * lvl); }   // (a cold rim from the top of the shaft: silver is coming)
    vec3 col = hot + moon * (1. - .85 * clamp(dot(hot, vec3(1.)), 0., 1.));
    vec3 dv = vW - cameraPosition; float h = 1. - exp(-max(0., length(dv) - 25.) * .0012); col = col * (1. - h * .35) + (uSunC * .012 + vec3(.004, .005, .008) * uAmb) * h;
    gl_FragColor = vec4(col, 1.); ${OUT} }`;
/* the heat haze round it: a soft ring on the smoke, never brighter than the thing itself */
const HV = /* glsl */`uniform vec4 uSun; varying vec2 vU; void main(){ vU = position.xy * 2.; vec4 c = viewMatrix * vec4(uSun.xyz, 1.); c.xy += position.xy * 2. * uSun.w * 3.4; gl_Position = projectionMatrix * c; }`;
const HF = /* glsl */`varying vec2 vU; ${NOISE} ${LIT} uniform float uCarry; void main(){ float r = length(vU) * 3.4; if (r > 3.4 || r < .7) discard; float a = exp(-max(0., r - .98) * 1.75) * smoothstep(3.4, 2.2, r); float n = .75 + .5 * fbm(vec3(vU * 3.1, uT * .05)); gl_FragColor = vec4((uSunC * .042 * n + uMoonC * .085) * a, 1.); }`;
export function makeSun(U){
  const own = { uCr: { value: new Float32Array(4 * MAX_HITS) }, uCq: { value: new Float32Array(4 * MAX_HITS).fill(1e6) }, uN: { value: 0 }, uNow: { value: -1 }, uSq: { value: new THREE.Vector4(0, 1, 0, 0) }, uShell: { value: 1 }, uCarry: { value: 0 }, uFace: { value: 0 }, uPulse: { value: 0 }, uT2: { value: 0 },
    uBlow: { value: new Float32Array(4 * BLOWS).fill(99) }, uBF: { value: new Float32Array(BLOWS) }, uOpen: { value: new Float32Array(16) }, uSeal: { value: new Float32Array(6).fill(-1) }, uRot: { value: new THREE.Matrix3() } };
  const uniforms = { ...U, ...own }, ball = new THREE.Mesh(new THREE.SphereGeometry(1, 220, 150), new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }));
  ball.position.set(SUN.x, SUN.y, SUN.z); ball.frustumCulled = false; ball.name = 'furnace:ball';
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...U, uCarry: own.uCarry }, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.frustumCulled = false; halo.renderOrder = 1;
  const q = [0, 0, 0, 1], qb = [0, 0, 0, 1], CROWN_DIR = hammerDir(MAUL), Q = new THREE.Quaternion(), M = new THREE.Matrix4(); let G = null;
  return { ball, halo, u: own,
    score(g){ G = g; const n = Math.min(MAX_HITS, g.all.length); own.uAll = n; for (let i = 0; i < n; i++){ const h = g.all[i], c = own.uCr.value, z = own.uCq.value; c.set([...h.p, Math.cos(Math.min(3, Math.max(.30, h.r * (h.sea ? 1.9 : 2.4))))], i * 4); z.set([h.t, h.r, h.sea ? 1 : 0, h.rays], i * 4); }
      const o = own.uOpen.value; for (let i = 0; i < 4; i++) o.set(g.hits[i] ? [...g.hits[i].p, 0] : [0, 1, 0, 9], i * 4); },
    update(t){ const u = G.wrap(t); G.q(t, q); Q.set(q[0], q[1], q[2], q[3]); ball.quaternion.copy(Q); own.uRot.value.setFromMatrix4(M.makeRotationFromQuaternion(Q));
      own.uPulse.value = G.pulse(u); { let n = 0; while (n < own.uAll && G.all[n].t <= u) n++; own.uN.value = G.carry(t) > 0 ? own.uAll : n; } own.uCarry.value = G.carry(t); own.uNow.value = own.uCarry.value > 0 ? 1e5 : u; own.uShell.value = G.hits.length ? 1 - Math.max(0, Math.min(1, (u - G.hits[Math.min(3, G.hits.length - 1)].t - .15) / 1.6)) : 0;
      const o = own.uOpen.value; for (let i = 0; i < 4; i++) o[i * 4 + 3] = G.hits[i] ? Math.max(0, u - G.hits[i].t) : 9;
      const b = own.uBlow.value; let i = G.prevHit(u); const h0 = G.hits[i], age = h0 ? u - h0.t : 99; for (let k = 0; k < BLOWS; k++, i--){ const h = G.hits[i]; if (h){ b[k * 4] = h.p[0]; b[k * 4 + 1] = h.p[1]; b[k * 4 + 2] = h.p[2]; b[k * 4 + 3] = u - h.t; own.uBF.value[k] = h.f; } else { b[k * 4] = b[k * 4 + 2] = 0; b[k * 4 + 1] = 1; b[k * 4 + 3] = 99; own.uBF.value[k] = 0; } }
      for (let j = G.beats.length - 1, k = BLOWS - 1; j >= 0 && k > BLOWS - 5; j--){ const s = u - G.beats[j].t; if (s < 0) continue; if (s > 4) break; G.q(G.beats[j].t, qb); const d = qrot([-qb[0], -qb[1], -qb[2], qb[3]], CROWN_DIR); b[k * 4] = d[0]; b[k * 4 + 1] = d[1]; b[k * 4 + 2] = d[2]; b[k * 4 + 3] = s; own.uBF.value[k] = -G.beats[j].f; k--; }
      if (h0) own.uSq.value.set(h0.dir[0], h0.dir[1], h0.dir[2], .035 * h0.f * Math.exp(-age * 5.5) * Math.cos(age * 24) * Math.min(1, age / .012)); else own.uSq.value.set(0, 1, 0, 0);
      for (let k = 0; k < 6; k++) own.uSeal.value[k] = u >= G.tune[k] ? u - G.tune[k] : -1; } };
}
