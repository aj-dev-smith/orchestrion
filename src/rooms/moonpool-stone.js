/* ============================================================
   THE STONE of the moon pool: basalt, as at Fingal's Cave. A drowned hall of six-sided columns: the shore steps up
   out of the lake all the way round, and the vault is the broken ends of the ones that hang from above. The light comes
   from under the water, so what is lit is every underside.
     · the VAULT shows the lake: where the line from the moon's image to a stone cuts the water, that is the
       water it is lit through, so each ring runs over the roof again, far larger, as a ring of light
     · 88 VOICED columns stand in the shallows, one for each key of the grand: struck, moonlight climbs them
     · the TIPS over the lane, one for each pitch of the tune: its drops hang and fall from them
     · a stone of the vault lights with each note of the arpeggios and stays lit (moonpool-drops.js draws its star)
   One draw for every column. Each is an instance: tip, radius, length, which way it points.
   ============================================================ */
import * as THREE from 'three';
import { STAGE, rng } from './common.js';
import { KEYS, MOON } from './moonpool-score.js';
import { NOISE, RINGS_GLSL } from './moonpool-glsl.js';
export const HALL = { z: -58, RX: 168, RZ: 178, H: 150, CELL: 4.3 };
const F = STAGE.FLOOR;
export const STONES = [[-49, 27, 7], [50, 33, 5], [51, -24, 6], [-55, -34, 5], [-24, 53, 3], [57, 6, 4]];
/** the ellipse the eighty-eight stand on, in open water */
export const KEYS_AT = { RX: 110, RZ: 142, z: -63 };
/** the piers: [x, z, radius]. They stand between the stage and the far wall, dark against it */
export const PIERS = [[-92, -104, 9], [-118, -30, 11], [70, -128, 8], [104, -62, 12], [-72, -176, 7], [116, 18, 10], [-106, 46, 12], [52, -192, 7], [64, 92, 10], [-58, 100, 9]];
const onStage = (x, z) => Math.abs(x) < STAGE.HW + 16 && z > STAGE.BACK - 14 && z < STAGE.FRONT + 14;
const h2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const rho = (x, z) => Math.hypot(x / HALL.RX, (z - HALL.z) / HALL.RZ);
/** how high the vault is over the water here */
export const vaultAt = (x, z) => HALL.H * Math.sqrt(Math.max(0, 1 - rho(x, z) ** 2));

/** every column: { x, z, y (its tip), r, len, dir (1 stands, −1 hangs), key (−1, or 0..87) } */
export function columns(){
  const out = [], C = HALL.CELL, dx = Math.sqrt(3) * C, dz = 1.5 * C;
  for (let j = -Math.ceil(HALL.RZ / dz) - 1; j <= HALL.RZ / dz + 1; j++) for (let i = -Math.ceil(HALL.RX / dx) - 1; i <= HALL.RX / dx + 1; i++){
    const x = (i + (j & 1 ? .5 : 0)) * dx, z = HALL.z + j * dz, p = rho(x, z); if (p > 1.06) continue;
    const a = h2(i, j), b = h2(i + 31, j - 17), n = noise(x * .03 + 9, z * .03), v = vaultAt(x, z), r = C * (.93 + .06 * a);
    // the vault: great hanging masses, in terraces, each stone broken at its own height
    const drop = (n - .5) * 13 + (noise(x * .0135 + 3, z * .0135 + 7) - .42) * 58 + (b < .13 ? 9 * a + 5 : 0), dm = Math.hypot(x - MOON.x, z - MOON.z), tip = p >= .985 ? 0 : Math.max(dm < MOON.R ? 81 + Math.sqrt(MOON.R ** 2 - dm * dm) : 12, Math.round((v - 6 - drop) / 2.2) * 2.2 + a * 1.1);
    // the shore: it stands back where the moon comes up, and runs out into the lake in tongues; and the PIERS, clusters that carry the roof
    const back = z < HALL.z ? Math.min(1, (HALL.z - z) / 90) : 0, edge = .76 + .12 * back - .17 * Math.max(0, noise(x * .021 + 40, z * .021) - .52) * 2.2 * (1 - back), t = (p - edge) / (1 - edge);
    let y = -9; if (t > 0) y = .5 + Math.floor((t * 2.6 + t * t * 92 * (.35 + 1.2 * n)) / 1.6) * 1.6 + 2.6 * a * Math.min(1, t * 6);
    for (const [px, pz, pr] of PIERS){ const d = Math.hypot(x - px, z - pz) - pr * (.8 + .4 * a); if (d < 0) y = 999; else if (d < 26) y = Math.max(y, 1 + (1 - d / 26) ** 3 * 34 * (.4 + b)); }
    if (y < 900 && Math.hypot(x / (KEYS_AT.RX + 9), (z - KEYS_AT.z) / (KEYS_AT.RZ + 9)) < 1) y = -9;
    if (p > .96) y = Math.max(y, 40 + 500 * (p - .96)); if (onStage(x, z)) y = -9;
    if (y > tip - 2){ out.push({ x, z, y: F + HALL.H + 14, r, len: HALL.H + 20, dir: 1, key: -1, p }); continue; }
    if (tip) out.push({ x, z, y: F + tip, r, len: HALL.H + 14 - tip, dir: -1, key: -1, p });
    if (y > 0) out.push({ x, z, y: F + y, r, len: y + 4, dir: 1, key: -1, p });
  }
  // stepping stones, near: a few broken ones at the edge of the stage's water, and by the boat
  for (const [cx, cz, m] of STONES) for (let q = 0; q < m; q++){ const a = q * 2.4 + cx, d = 2.05 * Math.sqrt(q) * 1.32, b = h2(q + cx, cz); out.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, y: F + .25 + 1.7 * b * b, r: 1.5 + .45 * b, len: 4, dir: 1, key: -2, p: .5 }); }
  // the grand's eighty-eight, low at the left horn, high at the right
  for (let k = 0; k < KEYS; k++){ const u = k / (KEYS - 1), th = (-1.92 + 3.84 * u), R = 1 + .02 * Math.sin(k * 2.4), x = Math.sin(th) * KEYS_AT.RX * R, z = KEYS_AT.z - Math.cos(th) * KEYS_AT.RZ * R, blk = [1, 3, 6, 8, 10].includes((k + 9) % 12);
    out.push({ x, z, y: F + 40 - 23 * u + 2.5 * Math.sin(k * 1.7) - (blk ? 5 : 0), r: 2.35 - .85 * u, len: 60, dir: 1, key: k, p: rho(x, z) }); }
  return out;
}
/* one six-sided column, bevelled at its tip. y = 0 the tip, −1 where the bevel ends (in bevels), −2 the far end */
function hexGeometry(){
  const p = [], n = [], ix = [], B = .13, q = (a, b, c, d, N) => { const v = p.length / 3; for (const x of [a, b, c, d]) p.push(...x), n.push(...N); ix.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  const at = (k, r, y) => { const a = (k + .5) * Math.PI / 3; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let k = 0; k < 6; k++){ const a = (k + 1) * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    q(at(k, 1, -2), at(k, 1, -1), at(k + 1, 1, -1), at(k + 1, 1, -2), [c, 0, s]);
    q(at(k, 1, -1), at(k, 1 - B, 0), at(k + 1, 1 - B, 0), at(k + 1, 1, -1), [c * .7, .714, s * .7]); }
  q(at(0, 1 - B, 0), at(5, 1 - B, 0), at(4, 1 - B, 0), at(3, 1 - B, 0), [0, 1, 0]); q(at(0, 1 - B, 0), at(3, 1 - B, 0), at(2, 1 - B, 0), at(1, 1 - B, 0), [0, 1, 0]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}
export const STONE_VERT = /* glsl */`
  attribute vec4 iTip; attribute vec4 iForm; attribute vec4 iNote;                  // tip + radius · length, direction, key, chance · lit from, till, how much, gold
  uniform float uKey[${2 * KEYS}];
  varying vec3 vW, vN; varying vec4 vF; varying vec3 vK; varying vec4 vS; varying vec3 vC;
  uniform float uT;
  void main(){
    float bev = iTip.w * .12, y = position.y < -1.5 ? -iForm.x : position.y * bev;
    vec3 p = vec3(iTip.x + position.x * iTip.w, iTip.y + y * iForm.y, iTip.z + position.z * iTip.w * iForm.y);     // (a hanging one is the same stone turned over)
    vC = iTip.xyz; vW = p; vN = vec3(normal.x, normal.y * iForm.y, normal.z * iForm.y); vF = vec4(-y, iForm.yzw);
    int k = int(iForm.z + .5); vK = iForm.z < 0. ? vec3(0., 9., 0.) : vec3(uKey[2 * k], uKey[2 * k + 1], 1.);
    float on = step(iNote.x, uT) * step(uT, iNote.y + 1.) * step(.001, iNote.z), a = max(0., uT - iNote.x);
    vS = vec4(on * iNote.z * (1. - smoothstep(iNote.y, iNote.y + 1., uT)), on * iNote.z * exp(-a * 1.1), iNote.w, 0.);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
export const STONE_FRAG = /* glsl */`
  precision highp float;
  varying vec3 vW, vN; varying vec4 vF; varying vec3 vK; varying vec4 vS; varying vec3 vC;
  uniform vec4 uMoon; uniform float uLight, uUp, uLoud; uniform vec3 uNight; uniform vec4 uEmber; uniform float uDawn; ${NOISE} ${RINGS_GLSL}
  const float FL = ${F.toFixed(2)};
  void main(){
    vec3 n = normalize(vN); float hy = vW.y - FL, dist = distance(cameraPosition, vW), hang = step(vF.y, 0.), capf = smoothstep(.6, .95, abs(n.y));
    // the stone: pale where it is dry, streaked where water has run down it, jointed every few u like stacked drums
    float gr = fbm(vec3(vW.x * .5, vW.y * .09, vW.z * .5)), fine = vn(vW * 2.1), run = smoothstep(.45, .75, vn(vec3(vW.x * 1.3, vW.y * .05, vW.z * 1.3)));
    float jl = 5. + 9. * fract(vF.w * 7.3), jy = vF.x / jl + vF.w * 5. + .03 * gr, jn = abs(fract(jy) - .5) * jl, joint = (1. - capf) * (1. - smoothstep(.02, .20 + dist * .0008, jn)) * step(1.2, vF.x) * (.35 + .65 * step(.35, fract(floor(jy) * .37 + vF.w * 3.)));
    vec3 alb = mix(vec3(.060, .088, .115), vec3(.31, .385, .41), clamp(.18 + .75 * gr + .30 * (vF.w - .5) + .1 * (fine - .5), 0., 1.));
    alb *= mix(1., .55, (1. - hang) * step(vF.x + hy, 5.5)) * mix(1., .75, (1. - hang) * capf);
    alb *= (1. - .45 * run * (1. - capf)) * (1. - .34 * joint);
    // light from the moon's image under the lake; and, once it is up, from the moon itself
    float ya = max(abs(uMoon.y), 14.); vec3 I = vec3(uMoon.x, FL - ya, uMoon.z), d = I - vW; float q = length(d); vec3 L = d / q;
    float under = max(0., dot(n, L) * .72 + .28); under = under * under * 2.7 / (1. + q * q / 4600.);
    vec3 e = vec3(uMoon.x, FL + uMoon.y, uMoon.z) - vW; float eq = length(e); float over = max(0., dot(n, e / eq) * .85 + .15) * 1.75 / (1. + eq * eq / 2700.);
    float ao = mix(1., .16 + .84 * exp(-vF.x / 15.), hang) * mix(.5 + .5 * smoothstep(0., .5, n.y + .5), 1., hang);
    // the lake's rings, thrown on the stone: one stone, one light
    vec2 w = hall(vec3(vC.x, mix(vW.y, vC.y, capf), vC.z)) * (.55 + .45 * max(0., -n.y) + .25 * (1. - hang)); float lines = w.x * 46.; lines = lines / (1. + .25 * lines);
    // how dark: near the moon, far from it, and where the edge is (moonpool-score.js hush). At its darkest only the moon's own neighbours have a rim of light
    float night = nightAt(uNight, distance(vW.xz, uMoon.xz)), dim = 1. - .90 * night, caus = under * .62;
    vec3 silver = vec3(.66, .87, 1.), ivory = vec3(1., .945, .83);
    vec3 col = alb * ao * (silver * (caus * uLight * mix(1.35, .8, uUp) + .035 + .085 * (1. - uLight) + uLight * (.012 + .16 * exp(-max(hy, 0.) / 18.))) + ivory * over * uUp * (1.15 - .17 * smoothstep(90., 170., eq)) * (1. - .7 * night * hang * capf)) * dim;
    col += alb * ao * silver * lines * (.42 + 1.1 * under) * uLight * (1. + .7 * uUp) * (1. - .55 * night);
    col += alb * ao * vec3(1., .72, .3) * w.y * 9.;
    col *= col * 1.25 / (col + .10);                                             // (deeper shadows: it is night in here)
    // before the moon: just enough of the nearest stone to know that there is a hall, and the marble's own light going down it
    vec3 em = uEmber.xyz - vW; float ed = length(em); col += alb * uDawn * (silver * 1.15 * exp(-max(0., dist - 30.) / 70.) * (.4 + .6 * exp(-max(hy, 0.) / 40.)) + vec3(1., .62, .26) * uEmber.w * (.25 + .75 * max(0., dot(n, em / ed))) * 26. / (60. + ed * ed));
    // wet at the water: a dark tide band, and one bright hair where the lake touches it
    float wet = 1. - smoothstep(.5, 3.4, hy); col *= 1. - .5 * wet; col += silver * uLight * (.16 - .10 * night) * smoothstep(.04 + dist * .0026, .0, abs(hy - .05)) * (.6 + .8 * vn(vec3(vW.xz * .6, uMoon.y * .1)));
    // the stepping stones are near enough to touch: broken, wet, with the moon on their edges
    if (vF.z < -1.5){ vec3 v = normalize(cameraPosition - vW), nn = normalize(n + .8 * (vec3(vn(vW * 2.7), vn(vW * 2.7 + 9.), vn(vW * 2.7 + 17.)) - .5) + .35 * (vec3(vn(vW * 9.), vn(vW * 9. + 9.), vn(vW * 9. + 17.)) - .5)); float crack = 1. - .7 * smoothstep(.05, .0, abs(vn(vW * vec3(1.1, 2.4, 1.1) + 3.) - .5));
      float sheen = pow(max(0., dot(reflect(-v, nn), e / eq)), 9.), edge = pow(1. - abs(dot(nn, v)), 3.); col *= .6; col += uLight * crack * silver * (alb * (.07 + .10 * max(0., nn.y)) + .10 * edge * (.4 + .6 * vn(vW * 5.)) + sheen * (.05 + .5 * uUp)) * (1. - .5 * wet); }
    // a voiced column: the note climbs it from the water
    float top = 46. * vK.y + 1.5, blaze = uUp * uLoud * uLoud, climb = vK.x * (1. + 1.7 * night + 2.1 * blaze) * (1. - smoothstep(top - 2., top + 2., hy)) * (.42 + .9 * exp(-abs(hy - top) * .13)); col *= 1. - vK.z * .55 * uUp * (1. - night); col += vK.z * alb * silver * (.10 + .5 * exp(-max(hy, 0.) / 9.)) * uLight * (1. - .75 * night); col += climb * (.35 + 1.2 * alb.g) * mix(vec3(.72, .88, 1.), mix(ivory, vec3(1., .80, .46), blaze), .35 + .6 * blaze) * 2.6 * (.55 + .45 * smoothstep(.1, .5, jn));
    // a stone of the roof that has been played
    float face = hang * capf; col += face * mix(vec3(.62, .82, 1.), vec3(1., .66, .22), vS.z) * (vS.x * (.10 + .30 * vS.z) + vS.y * 1.3);
    vec2 toI = normalize(vec2(uMoon.x, uMoon.z) - cameraPosition.xz), look = normalize(vW.xz - cameraPosition.xz); float ahead = pow(max(0., dot(toI, look)), 7.);
    float hz = 1. - exp(-dist * .0024 - smoothstep(60., 260., dist) * .5 * exp(-max(hy, 0.) / 26.)); vec3 haze = mix(vec3(.014, .021, .030), vec3(.030, .050, .068) + vec3(.055, .080, .092) * ahead * exp(-max(hy, 0.) / 90.), uLight) * (1. - .72 * night);
    col = mix(col, haze, clamp(hz, 0., 1.));
    // (clamped: one bad sub-sample, and bloom smears it over the whole frame)
    gl_FragColor = vec4(clamp(col, 0., 4.), cameraPosition.y < FL ? 0. : 1.);                     // (in the lake's own picture alpha says "far": moonpool-water.js bends it more)
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const GOLD = { x0: -84, dx: 112, z: -146, dz: 22 };
export function makeStone(U){
  const R = rng(8), cols = columns(), hang = cols.filter(c => c.dir < 0), g = hexGeometry(), N = cols.length;
  const tip = new Float32Array(4 * N), form = new Float32Array(4 * N), note = new Float32Array(4 * N);
  cols.forEach((c, i) => { tip.set([c.x, c.y, c.z, c.r], 4 * i); form.set([c.len, c.dir, c.key, R()], 4 * i); c.i = i; });
  g.setAttribute('iTip', new THREE.InstancedBufferAttribute(tip, 4)); g.setAttribute('iForm', new THREE.InstancedBufferAttribute(form, 4));
  const nA = new THREE.InstancedBufferAttribute(note, 4); g.setAttribute('iNote', nA); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uKey: U.uKey, uRA: U.uRA, uRB: U.uRB, uMoon: U.uMoon, uLight: U.uLight, uUp: U.uUp, uLoud: U.uLoud, uNight: U.uNight, uEmber: U.uEmber, uDawn: U.uDawn }, vertexShader: STONE_VERT, fragmentShader: STONE_FRAG });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'moonpool:stone';
  // the TIPS over the lane: one long stone for each pitch of the tune, with shorter ones round it (rebuilt per song)
  const MAXT = 48, tg = hexGeometry(), tT = new Float32Array(16 * MAXT), tF = new Float32Array(16 * MAXT), tN = new Float32Array(16 * MAXT);
  tg.setAttribute('iTip', new THREE.InstancedBufferAttribute(tT, 4)); tg.setAttribute('iForm', new THREE.InstancedBufferAttribute(tF, 4)); tg.setAttribute('iNote', new THREE.InstancedBufferAttribute(tN, 4)); tg.instanceCount = 0;
  const tips = new THREE.Mesh(tg, m); tips.frustumCulled = false; tips.name = 'moonpool:tips';
  return { meshes: [mesh, tips], cols, hang,
    /** give each star a stone of the roof → its place under that stone */
    score(Q){
      note.fill(0); const used = new Set(), at = [];
      for (const s of Q.stars){ const g = s.row < 0, th = (-1.32 + 2.64 * s.p) + .03 * (s.row - 2), pr = .93 - .56 * s.u - .025 * s.row, x = g ? GOLD.x0 + GOLD.dx * s.p : Math.sin(th) * HALL.RX * pr, z = g ? GOLD.z + GOLD.dz * s.u : HALL.z - Math.cos(th) * HALL.RZ * pr;     // (the six gold ones: an arch over the moon, in front of it and clear of the spine)
        let best = null, bd = 1e9; for (const c of hang){ if (used.has(c)) continue; const e = (c.x - x) ** 2 + (c.z - z) ** 2; if (e < bd){ bd = e; best = c; } }
        if (!best) break; used.add(best); note.set([s.t, s.off, s.w, s.gold], 4 * best.i); at.push([best.x, best.y - .5, best.z]); }
      nA.needsUpdate = true;
      let n = 0; const put = (x, y, z, r, len) => { if (n >= 4 * MAXT) return; tT.set([x, y, z, r], 4 * n); tF.set([len, -1, -1, h2(x, z)], 4 * n); n++; };
      for (const t of Q.tips.slice(0, MAXT)){ const v = F + vaultAt(t.x, t.z); put(t.x, F + t.h, t.z, .62, v - F - t.h); for (const [a, k] of [[.4, 7], [2.4, 12], [4.5, 19]]) put(t.x + Math.cos(a + t.m) * 1.15, F + t.h + k + 5 * h2(t.m, k), t.z + Math.sin(a + t.m) * 1.15, .6, v - F - t.h - k + 6); }
      tg.instanceCount = n; for (const k of ['iTip', 'iForm', 'iNote']) tg.attributes[k].needsUpdate = true;
      return at; } };
}
