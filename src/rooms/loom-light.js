import * as THREE from 'three';
import { STAGE } from './common.js';
import { CLOTH, V, rasterScore } from './loom-score.js';
/* ============================================================
   ONE SUN, ONE SCORE. The mill has no light of its own (rooms own none): its surfaces take a sun in their
   shaders, and that sun comes THROUGH THE CLOTH. A point asks which bit of the cloth stands between it and
   the sun (trace: the cloth's path is a wall, a quarter circle and a roof, so the answer is closed-form), and
   looks that bit up in the same score texture the cloth is woven from. So the floor really is the score,
   projected, and it slides as the cloth climbs.
   Shared by the cloth, the warp, the floor, the piers, the shafts, the dust and the footings.
   ============================================================ */
export const PATH = { ZW: -38, YF: 26, RC: 28, YC: 64, ZC: -10, END: 215.4 };       // the wall's plane · the fell · the shoulder's circle
export const BAY = 25.3145;                                 // a bay of the nave: the ribs stand on this grid, the cloth sags between them (ten bays: the tenth rib is where the rod is on the last chord)
export const S_ROOF = PATH.YC - PATH.YF + PATH.RC * Math.PI / 2, S_MAX = S_ROOF + PATH.END - PATH.ZC;
export const SCORE = { W: 256, H: 4096 };
const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
/** arc length → [z, y, the angle the cloth has turned (0 = straight up)] */
export function pathAt(s, out = [0, 0, 0]){
  const a = PATH.YC - PATH.YF, b = a + PATH.RC * Math.PI / 2;
  if (s < a){ out[0] = PATH.ZW; out[1] = PATH.YF + s; out[2] = 0; }
  else if (s < b){ const q = (s - a) / PATH.RC; out[0] = PATH.ZC - PATH.RC * Math.cos(q); out[1] = PATH.YC + PATH.RC * Math.sin(q); out[2] = q; }
  else { out[0] = PATH.ZC + s - b; out[1] = PATH.YC + PATH.RC; out[2] = Math.PI / 2; }
  return out;
}

export const COMMON = /* glsl */`
uniform sampler2D uSA, uSB; uniform vec3 uDye[4]; uniform vec3 uSun, uSunC, uGold; uniform vec4 uClock; uniform float uP, uTime, uCloud, uDusk, uAll, uDim, uWarm, uRays, uCalm, uStain, uLen; uniform vec3 uRel, uRel2; uniform vec2 uEnt[12], uBlow[4]; uniform vec4 uStroke, uLead, uSing[12];
float lh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ln(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1., 0.)), f.x), mix(lh(i + vec2(0., 1.)), lh(i + 1.), f.x), f.y); }
float lf(vec2 p){ return .53 * ln(p) + .27 * ln(p * 2.03 + 7.1) + .13 * ln(p * 4.1 + 3.7) + .07 * ln(p * 8.3 + 1.9); }
/* a ray → (x, arc length) where it meets the cloth's path; s < 0: the warp under the fell; y = 1e6: it misses */
vec2 trace(vec3 o, vec3 d){
  if (d.z < -1e-4 && o.z > ${f(PATH.ZW)}){ float k = (${f(PATH.ZW)} - o.z) / d.z, y = o.y + k * d.y; if (y < ${f(PATH.YC)}) return vec2(o.x + k * d.x, y - ${f(PATH.YF)}); }
  vec2 p = vec2(o.z - (${f(PATH.ZC)}), o.y - ${f(PATH.YC)}), q = d.zy; float A = dot(q, q), B = dot(p, q), C = dot(p, p) - ${f(PATH.RC ** 2)}, D = B * B - A * C;
  if (D > 0.){ float k = (-B + sqrt(D)) / A; vec2 h = p + k * q; if (k > 0. && h.x <= 0. && h.y >= 0.) return vec2(o.x + k * d.x, ${f(PATH.YC - PATH.YF)} + ${f(PATH.RC)} * atan(h.y, -h.x)); }
  if (d.y > 1e-4){ float k = (${f(PATH.YC + PATH.RC)} - o.y) / d.y, z = o.z + k * d.z; if (k > 0. && z >= ${f(PATH.ZC)}) return vec2(o.x + k * d.x, ${f(S_ROOF)} + z - (${f(PATH.ZC)})); }
  return vec2(0., 1e6);
}
/* uClock = (the cloth's clock, its head, its cut end, the warp's clock) */
float wovenAt(float s){ return s >= 0. ? uClock.x - s / ${f(V)} : uClock.w - s / ${f(V)}; }
float isCloth(float s){ return step(uClock.z, s) * step(s, uClock.y) * step(0., s); }
vec2 scoreUV(float x, float t){ return vec2(x / ${f(2 * CLOTH.HALF)} + .5, t / uP); }
/* how strongly a new entry relights the old ones at woven time t: they wake together as it starts, and a front runs through each of
   them note for note with the new one, leaving its light behind it (two of them: the running entry's and the last one's, dying away); on the last chord, uAll, every one of them */
vec2 wave(float t, vec3 r){ if (r.y <= 0.) return vec2(0.); vec2 g = vec2(0.);                  // (x: the light in the thread · y: the spot that runs)
  for (int i = 0; i < 12; i++){ vec2 e = uEnt[i]; if (t >= e.x - .05 && t < e.y && e.x < r.z - .5){ float q = r.x - (t - e.x), h = (q - .16) / .55; g = max(g, vec2(.03 * smoothstep(0., .4, r.x) + smoothstep(-.03, .05, q) * (.34 + 1.8 * exp(-q * 2.6)), exp(-h * h))); } } return g * r.y; }
vec2 relit2(float t){ vec2 a = wave(t, uRel), b = wave(t, uRel2); return vec2(max(max(a.x, b.x), uAll), max(a.y, b.y)); }
float relit(float t){ return relit2(t).x; }
/* the batten's blows run up the cloth (sixty units a second) · the last chord's strokes run back along the roof from the rod */
float blowAt(float s){ float g = 0.; for (int i = 0; i < 4; i++){ float a = uBlow[i].x, d = s - a * 60.; g += uBlow[i].y * exp(-a * .8) * (d > 0. ? exp(-d * d / 2.6) : exp(d / 8.)); } return g * smoothstep(0., 5., s); }
float crestAt(float s){ float g = 0.; for (int i = 0; i < 4; i++){ float a = uBlow[i].x, d = (s - a * 60.) / 1.1; g += uBlow[i].y * exp(-a * .8 - d * d); } return g * smoothstep(0., 5., s); }
vec3 strokeAt(float s){ vec3 g = vec3(0.); for (int i = 0; i < 4; i++){ float a = uStroke[i]; if (a >= 0.){ float d = (s - uLen + a * (i == 0 ? 230. : 150.)) / 15.; g += (i == 0 ? uGold : i == 1 ? uDye[0] : i == 2 ? uDye[2] : uDye[3]) * exp(-d * d - a * (i == 0 ? .7 : .45)) * (i == 0 ? .85 : 1.35); } } return g; }
/* a light held under white: it keeps its hue however hard it is driven */
vec3 held(vec3 c, float m){ float x = max(c.r, max(c.g, c.b)) / m; return x > .7 ? c * ((1. - .3 * exp(-(x - .7) / .3)) / x) : c; }
/* the hour's own colour, on everything the sun does not light: slate for the quiet, deep gold for the end */
vec3 hourly(vec3 c){ float w = max(-uWarm, 0.); c = mix(c, dot(c, vec3(.3, .5, .2)) * vec3(.36, .55, .92), w * .9); return c * mix(vec3(1.), vec3(1.26, .92, .56), max(uWarm, 0.)); }
/* the four voices in one cell: rgb their dye, a how much of the cell is dyed */
vec4 dyeOf(vec4 v){ v = clamp(v * 1.25, 0., 1.); vec4 w = v * v; float s = w.x + w.y + w.z + w.w; vec3 c = (uDye[0] * w.x + uDye[1] * w.y + uDye[2] * w.z + uDye[3] * w.w) / max(s, 1e-4); return vec4(c, max(max(v.x, v.y), max(v.z, v.w))); }
/* the voice with the subject stands in front of the others (uLead, one weight a voice) */
float leadOf(vec4 v){ v = clamp(v * 1.25, 0., 1.); vec4 w = v * v; return (dot(w, uLead) + 1e-4) / (w.x + w.y + w.z + w.w + 1e-4); }
/* the sun at p: white where nothing hangs, the score's own light where the cloth is */
vec3 sunAt(vec3 p, float blur){
  vec2 h = trace(p, uSun); if (h.y > 1e5) return uSunC;
  float edge = 1. - smoothstep(${f(CLOTH.HALF - .3)}, ${f(CLOTH.HALF + .3)}, abs(h.x));
  if (h.y < 0.){ vec4 d = dyeOf(texture2D(uSA, scoreUV(h.x, wovenAt(h.y)), blur)); return uSunC * mix(vec3(1.), mix(vec3(.60), d.rgb * 1.1, d.a * .35), edge); }
  float on = smoothstep(uClock.z - .4, uClock.z + .4, h.y) * smoothstep(uClock.y + .4, uClock.y - .4, h.y) * edge; if (on <= 0.) return uSunC;
  float t = wovenAt(h.y); vec2 uv = scoreUV(h.x, t); vec4 d = dyeOf(texture2D(uSA, uv, blur)), m = texture2D(uSB, uv, blur); float rl = m.r * relit(t), old = smoothstep(4., 16., h.y);
  vec3 c = mix(vec3(.105, .10, .105), d.rgb * mix(1.3, 2.9, m.r) * uStain, d.a) * mix(1., .55, uDim * old * (1. - min(1., rl * 2.))); c += uGold * (m.r * (1. - d.a) * .35 + m.g * 1.8 + rl * .8) + d.rgb * d.a * rl * 1.6 + strokeAt(h.y) * (.10 + .9 * d.a); c *= 1. + .7 * blowAt(h.y);
  return uSunC * mix(vec3(1.), c, on);
}`;

/** …for a vertex shader (no derivatives there: blur is the mip itself) */
export const COMMON_V = COMMON.replace(/texture2D\((\w+), (.*?), blur\)/g, 'textureLod($1, $2, blur)');

/** the uniforms every sunlit thing shares (one object each: set once a frame) */
export function makeLight(){
  const n = SCORE.W * SCORE.H * 4, tex = () => { const t = new THREE.DataTexture(new Uint8Array(n), SCORE.W, SCORE.H, THREE.RGBAFormat); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const A = tex(), B = tex();
  const u = { uSA: { value: A }, uSB: { value: B }, uDye: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(1, 1, 1)) }, uSun: { value: new THREE.Vector3(0, .7, -.7) }, uSunC: { value: new THREE.Vector3(1, .9, .7) }, uGold: { value: new THREE.Vector3(1.0, .78, .38) },
    uClock: { value: new THREE.Vector4(0, 0, 0, 0) }, uP: { value: 1 }, uTime: { value: 0 }, uCloud: { value: 0 }, uDusk: { value: 0 }, uAll: { value: 0 }, uDim: { value: 0 }, uWarm: { value: 0 }, uRays: { value: 1 }, uCalm: { value: 0 }, uStain: { value: 1 }, uLen: { value: 1 }, uRel: { value: new THREE.Vector3() }, uRel2: { value: new THREE.Vector3() }, uBlow: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(99, 0)) }, uStroke: { value: new THREE.Vector4(-1, -1, -1, -1) }, uLead: { value: new THREE.Vector4(1, 1, 1, 1) }, uSing: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uEnt: { value: Array.from({ length: 12 }, () => new THREE.Vector2(1e6, 1e6)) } };
  const rel = [0, 0, 0, 0, 0, 0], li = [0, 0, 0, 0, 0, 1, 0, 1], bl = new Array(8).fill(0), st = [0, 0, 0, 0], ow = [0, 0, 1, 0], AZ = .15, sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const NOON = [1.55, 1.22, .80], COOL = [.62, .84, 1.16], GOLD = [1.95, 1.04, .34];
  return { u, li,
    score(L){ rasterScore(L, SCORE.W, SCORE.H, { a: A.image.data, b: B.image.data }); A.needsUpdate = B.needsUpdate = true; u.uP.value = L.P;
      for (let i = 0; i < 12; i++){ const e = L.entries[i]; u.uEnt.value[i].set(e ? e.t : 1e6, e ? e.end : 1e6); } },
    update(L, t){ u.uTime.value = t; u.uClock.value.set(L.now(t), Math.max(-.01, L.head(t)), L.cut(t), L.warpNow(t)); u.uLen.value = L.L;
      L.relight(t, rel); u.uRel.value.set(rel[0], rel[1], rel[2]); u.uRel2.value.set(rel[3], rel[4], rel[5]); u.uDim.value = Math.max(rel[1] * sm(rel[0] / .6), rel[4]);
      L.blows(t, bl); for (let i = 0; i < 4; i++) u.uBlow.value[i].set(bl[i * 2], bl[i * 2 + 1]); L.strokes(t, st); u.uStroke.value.set(st[0], st[1], st[2], st[3]);
      for (let k = 0; k < 12; k++) for (let v = 0; v < 4; v++) u.uSing.value[k].setComponent(v, L.voices[v] ? L.sound(v, t - k * LAG) : 0);                  // (a note leaves the loom and runs down the building, a bay every LAG)
      L.owner(t, ow); for (let v = 0; v < 4; v++){ const mine = (v === ow[0] ? 1 - ow[2] : 0) + (v === ow[1] ? ow[2] : 0); u.uLead.value.setComponent(v, 1 + ow[3] * (mine * LEAD[0] + (1 - mine) * LEAD[1] - 1)); }
      u.uAll.value = L.blaze(t);
      L.light(t, li); const [sun, cloud, dusk, el, warm, rays, calm, stain] = li; u.uStain.value = stain; u.uCloud.value = cloud; u.uDusk.value = dusk; u.uWarm.value = warm; u.uRays.value = rays; u.uCalm.value = calm; u.uSun.value.set(Math.sin(AZ) * Math.cos(el), Math.sin(el), -Math.cos(AZ) * Math.cos(el));
      const k = sun * (1 - .74 * cloud) * (1 - dusk) ** 1.5, to = warm < 0 ? COOL : GOLD, w = Math.abs(warm), c = i => NOON[i] + (to[i] - NOON[i]) * w; u.uSunC.value.set(c(0) * k, (c(1) - .16 * dusk) * k, (c(2) - .24 * dusk * (1 - w)) * k); },
    dispose(){ A.dispose(); B.dispose(); } };
}

/* ---- surfaces that stand in that sun ---- */
const DETAIL = {
  none: ``,
  /* sawn and oiled timber: grain along the longest way of the piece is not known here, so along y for uprights, else x */
  wood: `{ vec3 an = abs(vLN); vec2 g = vLT > .5 ? vec2(vLP.x + vLP.z, vLP.y) : vec2(vLP.y + vLP.z * .7, vLP.x); float w = lf(vec2(g.x * 5. + 1.2 * ln(vec2(g.x * .6, g.y * .12)) * 3., g.y * .22)); float far = 1. - smoothstep(.12, .8, fwidth(g.x * 5.));
     diffuseColor.rgb *= mix(1., .62 + .72 * w, .85 * far + .1) * (.86 + .28 * ln(g * vec2(.35, .07) + 11.)); roughnessFactor = .58 + .25 * w; }`,
  /* thread wound round and round: fine ridges that fade to flat tone long before they can shimmer */
  thread: `{ vec2 w = normalize(vLP.xz + 1e-4); float y = vLP.y; float f1 = 1. - smoothstep(.2, .7, fwidth(y * 9.)), f2 = 1. - smoothstep(.2, .7, fwidth(y * 2.6));
     float strand = .5 + .5 * sin(y * 56.5 + 3. * ln(w * 1.4 + vec2(0., y * 2.))), band = ln(vec2(w.x * .9 + floor(y * .9) * 3., y * 2.6 + w.y * .9)), big = ln(vec2(w.x + 5., y * .8 + w.y)); diffuseColor.rgb *= (.74 + .42 * big) * mix(1., .62 + .72 * band, f2 * .9 + .1) * mix(.86, .58 + .56 * strand, f1); }`,
  stone: `{ vec2 q = abs(vWNo.y) > .6 ? vWP.xz : (abs(vWNo.x) > abs(vWNo.z) ? vWP.zy : vWP.xy); diffuseColor.rgb *= .78 + .34 * lf(q * .5) + .10 * (ln(q * 6.) - .5) * (1. - smoothstep(.1, .5, fwidth(q.x * 6.))); }`,
  metal: `{ float w = lf(vWP.xy * .9 + vWP.z); diffuseColor.rgb *= .8 + .4 * w; roughnessFactor = clamp(roughnessFactor + .22 * (w - .5), .08, 1.); }`,
};
/** give a MeshStandardMaterial the mill's sun. detail: see DETAIL · back: how much light comes through from behind (thread, cloth) ·
    dye: instances carry aV (a voice, or −1) and take its dye as uIn[v] rises, and glow as it sings ·
    up: the grain runs up · wave: the last chord's strokes run home through it */
export function sunlit(m, light, { detail = 'none', back = 0, dye = null, blur = 2.5, up = 1, gain = 1, wave = 0 } = {}){
  m.onBeforeCompile = s => { Object.assign(s.uniforms, light.u); if (dye) s.uniforms.uIn = dye;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP, vWNo, vLP, vLN; varying float vLT;${dye ? '\nattribute float aV; varying float vV;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec4 q = vec4(transformed, 1.); vec3 n = objectNormal;\n#ifdef USE_INSTANCING\n q = instanceMatrix * q; n = mat3(instanceMatrix) * n;\n#endif\n vWP = (modelMatrix * q).xyz; vWNo = normalize(mat3(modelMatrix) * n); vLP = position; vLN = normal; vLT = ${f(up)};${dye ? ' vV = aV;' : ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP, vWNo, vLP, vLN; varying float vLT;${dye ? ' varying float vV; uniform vec4 uIn; vec3 gSing = vec3(0.);' : ''}\n${COMMON}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n ${dye ? `{ int i = int(vV + .5); if (vV > -.5){ float k = i == 0 ? uIn.x : i == 1 ? uIn.y : i == 2 ? uIn.z : uIn.w, sg = 0.; { float kz = clamp((vWP.z + 38.) / ${f(BAY)}, 0., 11.); int a = int(kz), b = min(a + 1, 11); vec4 S = mix(uSing[a], uSing[b], fract(kz)); sg = i == 0 ? S.x : i == 1 ? S.y : i == 2 ? S.z : S.w; } vec3 d = uDye[0]; if (i == 1) d = uDye[1]; if (i == 2) d = uDye[2]; if (i == 3) d = uDye[3]; diffuseColor.rgb = mix(diffuseColor.rgb, d * d * .24 + d * .26, smoothstep(0., 1., k * 1.5 - .5 * fract(vWP.y * .1))); gSing = (d * d * .7 + d * .25) * k * (.05 + .85 * sg * sg); } }` : ''}\n ${DETAIL[detail]}`)
      // the fill: what the machines get, less, and cooler: the building is the shade they stand out from
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n { vec3 fk = mix(vec3(.40, .44, .60), vec3(.62, .60, .62), clamp((vWP.y + 5.) / 70., 0., 1.)) * (1. - .35 * uDusk) * (1. - .28 * uCloud) * hourly(vec3(1.)); reflectedLight.indirectDiffuse *= fk / (${f(FILL)} * (1. - .45 * uDusk) * (1. - .22 * uCloud)); reflectedLight.directDiffuse *= fk * .8; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n diffuseColor.rgb *= 1. - .8 * uCalm * step(vWP.z, -34.2) * smoothstep(30., 21., vWP.y) * smoothstep(40., 26., abs(vWP.x));\n${dye ? ' totalEmissiveRadiance += gSing;' : ''}${wave ? ` totalEmissiveRadiance += (diffuseColor.rgb * 1.15 + .16) * strokeAt(${f(S_ROOF - PATH.ZC)} + vWP.z);` : ''} { vec3 n = normalize(vWNo) * (gl_FrontFacing ? 1. : -1.); float nl = dot(n, uSun); vec3 L = sunAt(vWP + n * .05, ${f(blur)});
        totalEmissiveRadiance += diffuseColor.rgb * L * (max(nl, 0.) ${back ? `+ ${f(back)} * max(-nl, 0.) * .5 + ${f(back * .12)}` : ''}) * ${f(gain)};${back ? `
        vec3 V = normalize(cameraPosition - vWP); totalEmissiveRadiance += (diffuseColor.rgb * .8 + .12) * L * pow(clamp(1. - abs(dot(n, V)), 0., 1.), 3.) * smoothstep(-.2, .9, dot(-V, uSun)) * ${f(back * 3)};` : ''} }`); };
  const key = `loom:${detail}:${back}:${dye ? 1 : 0}:${blur}:${up}:${gain}:${wave}`; m.customProgramCacheKey = () => key; return m;
}
export const FLOOR_Y = STAGE.FLOOR;
/** the fills (the room's `mood`, dimmed with the day): how much more of them the machines get than the building would need. The building divides it out again */
export const FILL = 2.45; export const fillAt = (cloud, dusk) => (1 - .45 * dusk) * (1 - .22 * cloud);
const LAG = .09, LEAD = [1.6, .68];
