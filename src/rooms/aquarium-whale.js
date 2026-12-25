import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { seaMat } from './aquarium-sea.js';
import { WHALE } from './aquarium-score.js';
/* ============================================================
   THE WHALE: a humpback, 112 u from its chin to the notch of its tail. One skin, lofted from its section curves:
   the flat rostrum with its rows of bumps, the bow of the jaw, the corner of the mouth turned down under the eye,
   lids, 26 throat pleats that really are grooves and end at the navel, the small hooked fin, the narrow tail stock.
   Rest space: x back from the nose, y up, z to its left. The vertex shader lays it along the solved spine
   (aquarium-score.js: STN stations), so a turn or a stroke of the tail bends skin, pleats and all.
   The scale the kalimba runs at the peak goes over the pleats, side to side (uPleat): a harp the size of a street.
   ============================================================ */
const { L, STN, S0, S1 } = WHALE;
const lerpTab = T => u => { let i = 1; while (i < T.length - 1 && T[i][0] < u) i++; const a = T[i - 1], b = T[i], p = T[Math.max(0, i - 2)], q = T[Math.min(T.length - 1, i + 1)], h = b[0] - a[0], x = Math.max(0, Math.min(1, (u - a[0]) / h));
  const m0 = (b[1] - p[1]) / (b[0] - p[0] || 1) * h, m1 = (q[1] - a[1]) / (q[0] - a[0] || 1) * h, x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * a[1] + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * b[1] + (x3 - x2) * m1; };
// over the axis, under it, half its width (in lengths)
const TOP = lerpTab([[0, .002], [.012, .010], [.04, .019], [.09, .028], [.15, .038], [.22, .054], [.30, .067], [.40, .074], [.50, .072], [.60, .063], [.70, .051], [.80, .038], [.88, .028], [.94, .020], [1, .010]]);
const BOT = lerpTab([[0, .003], [.012, .018], [.04, .038], [.09, .062], [.15, .082], [.22, .095], [.30, .099], [.40, .092], [.50, .077], [.60, .060], [.70, .046], [.80, .034], [.88, .026], [.94, .019], [1, .009]]);
const WID = lerpTab([[0, .003], [.012, .017], [.04, .032], [.09, .048], [.15, .063], [.22, .078], [.30, .087], [.40, .085], [.50, .073], [.60, .056], [.70, .039], [.80, .024], [.88, .015], [.94, .010], [1, .006]]);
const R = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const EYE = { u: .212, th: 97 * R, r: .95 }, PLEATS = 26, TH0 = 108 * R;
/** where the mouth runs: degrees from the top of the head, at u (it turns down at its corner) */
const mouth = u => (78 + 6 * sm(0, .05, u) - 5 * Math.sin(Math.PI * clamp(u / .16)) + 30 * sm(.145, .205, u) ** 1.4) * R;
const bumps = (() => { const r = rng(9), l = []; for (const s of [-1, 1]){ for (let i = 0; i < 9; i++) l.push([.012 + i * .0165, s * (26 + 10 * i / 9 + 4 * r()) * R, .0042]); for (let i = 0; i < 8; i++) l.push([.02 + i * .017, s * (56 + 6 * r()) * R, .0036]); for (let i = 0; i < 10; i++) l.push([.008 + i * .014, s * (98 + 6 * r() + 5 * (i % 2)) * R, .0042]); } for (let i = 0; i < 9; i++) l.push([.016 + i * .0155, 0, .0040]); return l; })();
export function skin(u, th, out){                                                             // th from the top, toward its left
  const a = Math.atan2(Math.sin(th), Math.cos(th)), s = Math.sin(a), c = Math.cos(a), side = Math.abs(a), t = TOP(u), b = BOT(u), w = WID(u), m = mouth(u), jaw = sm(.225, .16, u);
  const ex = c > 0 ? .92 : .86; let z = w * Math.sign(s) * Math.abs(s) ** .88, y = c > 0 ? t * c ** ex : -b * (-c) ** ex;
  // the lower jaw is the wider one: it bows out round the rostrum
  const under = sm(m - .05, m + .10, side); z *= 1 + jaw * (.13 * under - .10 * (1 - under) * sm(20 * R, 70 * R, side)); y -= jaw * (1 - under) * t * .10;
  let d = 0; const lip = Math.exp(-(((side - m) / .035) ** 2)) * sm(.215, .195, u) * sm(0, .01, u); d -= .0045 * lip; d += .0026 * Math.exp(-(((side - m - .11) / .07) ** 2)) * sm(.21, .18, u);
  // pleats
  const pl = sm(TH0, TH0 + .10, side) * sm(m + .10, m + .24, side + (1 - jaw) * 1) * sm(.010, .035, u) * sm(.575 + .02 * Math.cos(a * 9), .50, u), x = (a < 0 ? a + 2 * Math.PI : a), f = (x - TH0) / (2 * Math.PI - 2 * TH0) * PLEATS;
  const v = Math.abs(((f % 1) + 1) % 1 - .5) * 2; d += pl * .0062 * Math.min(1, u / .09) * ((1 - v ** 5) - .75);
  // the eye: a swelling, and the hollow the ball sits in
  const eu = (u - EYE.u) * L, ea = (side - EYE.th) * w * L, er = Math.hypot(eu * .86, ea * 1.5); d += .009 * Math.exp(-((er / 3.2) ** 2)) + .0022 * Math.exp(-(((er - 1.35) / .34) ** 2)) - .0055 * Math.exp(-((er / 1.02) ** 4));
  for (const [bu, ba, br] of bumps){ const k = (((u - bu) * L) ** 2 + ((a - ba) * w * L) ** 2) / (br * L * 1.5) ** 2; if (k < 6) d += br * .55 * Math.exp(-k * 1.6); }
  // the blowhole's splash guard, the fin on its low hump, knuckles down the tail stock
  d += .007 * Math.exp(-(((u - .185) / .018) ** 2) - (a / .30) ** 2) - .004 * Math.exp(-(((u - .197) / .006) ** 2) - ((side - .12) / .05) ** 2);
  const fin = (u - .655) / .045; if (fin > -1 && fin < 1.6) d += .030 * Math.exp(-((a / .13) ** 2)) * (fin < .35 ? sm(-1, .35, fin) : 1 - sm(.35, .62 + .4 * Math.exp(-((a / .1) ** 2)), fin)) + .008 * Math.exp(-((a / .4) ** 2)) * sm(-1, 0, fin) * sm(1.6, .4, fin);
  d += .0035 * Math.exp(-((a / .12) ** 2)) * sm(.70, .74, u) * sm(.93, .88, u) * (.5 + .5 * Math.cos(u * 190));
  const l = Math.hypot(z / w, y / (c > 0 ? t : b)) || 1, nz = z / w / l, ny = y / (c > 0 ? t : b) / l;
  out[0] = u * L; out[1] = (y + ny * d) * L; out[2] = (z + nz * d) * L; out[3] = pl; out[4] = f; return out;
}
function loft(){
  const nu = 300, vs = []; for (let i = 0; i <= 44; i++) vs.push(i / 44 * TH0); for (let i = 1; i < PLEATS * 8; i++) vs.push(TH0 + (2 * Math.PI - 2 * TH0) * i / (PLEATS * 8)); for (let i = 0; i <= 44; i++) vs.push(2 * Math.PI - TH0 + i / 44 * TH0);
  const nv = vs.length, P = new Float32Array((nu + 1) * nv * 3), K = new Float32Array((nu + 1) * nv * 4), UV = new Float32Array((nu + 1) * nv * 2), ix = [], o = [0, 0, 0, 0, 0];
  for (let i = 0; i <= nu; i++){ const x = i / nu, u = x < .5 ? .30 * (x / .5) ** 1.35 : .30 + .70 * (x - .5) / .5; for (let j = 0; j < nv; j++){ skin(u, vs[j], o); const k = i * nv + j; P.set(o.slice(0, 3), 3 * k); K.set([0, o[3], o[4], 0], 4 * k); UV.set([u, vs[j]], 2 * k); if (i < nu && j < nv - 1) ix.push(k, k + 1, k + nv, k + 1, k + nv + 1, k + nv); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 4)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= nu; i++){ const a = i * nv, b = a + nv - 1, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z); N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
/** a thin foil over a planform: lead(t), trail(t) (chordwise x at span t 0..1), its half thickness; put(t, x, h) → [x, y, z] */
function foil(lead, trail, thick, put, part, nt = 60, nc = 14){
  const P = [], K = [], UV = [], ix = []; for (const s of [1, -1]) for (let i = 0; i <= nt; i++) for (let j = 0; j <= nc; j++){ const t = i / nt, c = j / nc, a = lead(t), b = trail(t), h = thick(t) * 2.6 * Math.sqrt(c) * (1 - c) * s; P.push(...put(t, a + (b - a) * c, h)); K.push(part, 0, 0, t); UV.push(t, s > 0 ? c : -c - 1e-3); }
  const n = nc + 1, off = (nt + 1) * n; for (let i = 0; i < nt; i++) for (let j = 0; j < nc; j++){ const a = i * n + j, b = a + n; ix.push(a, a + 1, b, a + 1, b + 1, b); const c = a + off, d = b + off; ix.push(c, d, c + 1, c + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function fins(){
  const A = [], span = .175 * L;
  for (const s of [1, -1]){
    // the fluke: swept, a long S behind, the notch in the middle (part 3: it goes with the last of the spine)
    A.push(foil(t => (.945 + .062 * t ** 1.25 + .040 * t ** 5) * L, t => (.992 + .030 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + .052 * t ** 2.2 + .005 * Math.sin(t * 46) * (1 - t)) * L, t => (.0085 * (1 - t) ** 1.2 + .0008) * L, (t, x, h) => [x, h + 1.4 * t * t, s * (t * span + .002 * L)], 3));
    // the flipper: a third of the animal, knobbed along its leading edge (part 1 / 2: out from the shoulder, then the shader turns it)
    const len = .295 * L, kn = t => .0045 * Math.exp(-((((t * 9.5 + .3) % 1 - .5) / .22) ** 2)) * sm(.08, .2, t); const root = t => .42 + .58 * sm(.02, .24, t); A.push(foil(t => (-.034 * (1 - .75 * t ** 2.4) - kn(t) - .006 * Math.sin(Math.PI * t)) * root(t) * L, t => root(t) * (.036 * (1 - t ** 1.7) ** .8 + .004 * Math.sin(t * 60) * (1 - t) - .008 * t) * L, t => (.0125 * (1 - t) ** .8 + .0010 + .006 * sm(.24, .05, t)) * L, (t, x, h) => [x, h, s * (t * 1.1 - .1) * len], s > 0 ? 1 : 2, 90));
  }
  return A;
}

/** a point of a flipper at rest: t 0 the shoulder … 1 the tip, on its left (sd 1) or right (−1), turned as fins() says */
export function flipperPoint(f, t, sd, out){ const a = t * .295 * L, dr = f[1] + f[3] * t; out[0] = .285 * L + Math.sin(f[0]) * a; out[1] = -.052 * L - Math.sin(dr) * Math.cos(f[0]) * a; out[2] = sd * (.070 * L + Math.cos(dr) * Math.cos(f[0]) * a); return out; }

/** the water between us and it: thin over the stage (it is a big thing, near), solid 270 u out, where it comes from and goes */
const THIN = 'mix(.42, 3., smoothstep(120., 290., length(vP.xz)))';

export function makeWhale(U){
  const group = new THREE.Group(); group.name = 'aquarium:whale'; group.visible = false;
  const st = n => Array.from({ length: n }, () => new THREE.Vector3());
  const u = { uP: { value: st(STN) }, uN: { value: st(STN) }, uFl: { value: new THREE.Vector4(.5, .3, 0, 0) }, uPleat: { value: -1 }, uLid: { value: 1 }, uGold: { value: new THREE.Vector3(0, 6, -9) } };
  const BEND = /* glsl */`uniform vec3 uP[${STN}], uN[${STN}]; uniform vec4 uFl;
    vec3 cr(vec3 a, vec3 b, vec3 c, vec3 d, float t){ return .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t); }
    vec3 crd(vec3 a, vec3 b, vec3 c, vec3 d, float t){ return .5 * ((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * t + 3. * (3. * b - a - 3. * c + d) * t * t); }
    // rest point q, rest normal m → the world
    void bend(inout vec3 q, inout vec3 m){ float s = clamp((q.x / ${L.toFixed(1)} - (${S0})) / ${(S1 - S0).toFixed(4)}, 0., .9999) * ${(STN - 1).toFixed(1)}; int i = int(s); float t = s - float(i); int a = max(0, i - 1), d = min(${STN - 1}, i + 2);
      vec3 P = cr(uP[a], uP[i], uP[i + 1], uP[d], t), T = -normalize(crd(uP[a], uP[i], uP[i + 1], uP[d], t)), N = normalize(mix(uN[i], uN[i + 1], t)); N = normalize(N - T * dot(N, T)); vec3 B = cross(N, T);
      q = P + N * q.y + B * q.z; m = -T * m.x + N * m.y + B * m.z; }
    // a flipper turns about its shoulder: uFl = sweep back, droop, twist, flex
    void flipper(inout vec3 q, inout vec3 m, float sd, float t){ float a = q.z * sd, sw = uFl.x, dr = uFl.y + uFl.w * t; vec3 o = vec3(sin(sw), -sin(dr) * cos(sw), cos(dr) * cos(sw) * sd), c = normalize(vec3(cos(sw), 0., -sin(sw) * sd) + vec3(0., uFl.z, 0.)); c = normalize(c - o * dot(c, o)); vec3 n = cross(o, c) * sd; if (n.y < 0.) n = -n;
      vec3 r = vec3(${(.285 * L).toFixed(2)}, ${(-.052 * L).toFixed(2)}, sd * ${(.070 * L).toFixed(2)}); q = r + o * a + c * q.x + n * q.y; m = o * m.z * sd + c * m.x + n * m.y; }`;
  const parts = [loft(), ...fins()], geo = mergeGeometries(parts); parts.forEach(g => g.dispose());
  const mat = seaMat(U, { name: 'aquarium-whale', haze: THIN, side: THREE.DoubleSide, uniforms: u, vdecl: `attribute vec4 aK; varying vec4 vK; varying vec3 vR; ${BEND}`,
    v: /* glsl */`vK = aK; vR = position; vec3 q = position, m = normal; if (aK.x > .5 && aK.x < 2.5) flipper(q, m, aK.x < 1.5 ? 1. : -1., aK.w); bend(q, m); w = vec4(q, 1.); n = m;`,
    fdecl: 'varying vec4 vK; varying vec3 vR; uniform float uPleat;',
    f: /* glsl */`{ float u = vUv.x, th = vUv.y, part = vK.x; bool body = part < .5; vec2 sk = body ? vec2(vR.x, min(th, 6.28318 - th) * 7.) : vR.xz * 1.;
      float blotch = fbm(sk * .13), fine = fbm(sk * .9 + 4.), grain = vn(sk * 7.) * .6 + vn(sk * 19.) * .4; float side = body ? min(th, 6.28318 - th) / 3.14159 : 0.;
      vec3 dark = mix(vec3(.062, .086, .098), vec3(.135, .168, .172), fine), pale = mix(vec3(.36, .40, .37), vec3(.62, .63, .55), fine) * (part < .5 ? .55 + .6 * smoothstep(.35, .62, blotch) : .85 + .3 * blotch);
      float white = body ? smoothstep(.60, .74, side + .30 * (blotch - .5) - .35 * smoothstep(.52, .75, u) + .10 * smoothstep(.2, .02, u)) : part > 2.5 ? (vUv.y < 0. ? smoothstep(.40, .60, blotch + .25 * (1. - vUv.x)) * smoothstep(-1.02, -.85, vUv.y) : .0) : smoothstep(.30, .52, blotch + (vUv.y < 0. ? .35 : .06) - .12 * (1. - vUv.x));
      A = mix(dark, pale, white); A *= .80 + .35 * grain;
      // old scars, and the pale rings of old barnacles
      float sc = abs(fbm(sk * vec2(.10, .55) + 20.) - .5); A = mix(A, vec3(.62, .64, .58), smoothstep(.012, .003, sc) * smoothstep(.45, .7, vn(sk * .21 + 3.)) * .55);
      for (int oct = 0; oct < 2; oct++){ float fq = oct == 0 ? 1.5 : 3.1; vec2 g = sk * fq + float(oct) * 17., c = floor(g), f = fract(g) - .5; float k = h21(c + 5.), sz = .16 + .20 * h21(c + 9.); f += (vec2(h21(c + 1.), h21(c + 2.)) - .5) * .55; f *= vec2(1., .8 + .4 * h21(c + 3.)); float rr = length(f), where = smoothstep(.60, .74, fbm(sk * .22 + 40.) + (part > .5 && part < 2.5 ? .20 * smoothstep(.30, .0, abs(vUv.y)) : 0.) + .16 * smoothstep(.09, .0, u) * step(part, .5)); float b = smoothstep(sz, sz * .8, rr) * step(.62 - .2 * where, k) * where; A = mix(A, mix(vec3(.66, .64, .53), vec3(.16, .15, .13), smoothstep(sz * .42, sz * .25, rr)) * (.7 + .5 * grain), b * .9); N = normalize(N + vec3(f.x, 0., f.y) * b * 1.6); }
      if (body){ float x = abs(fract(vK.z) - .5) * 2., gr = smoothstep(.62, 1., x) * vK.y; A = mix(A, vec3(.20, .11, .10), gr * .82); ao *= 1. - .55 * gr;
        float id = floor(vK.z) / ${PLEATS}., along = smoothstep(.02, .10, u) * smoothstep(.58, .40, u); if (uPleat > -.5){ float a = uPleat - id; float lit = a < 0. ? exp(a * 30.) : exp(-a * 2.4) * smoothstep(1.75, 1.1, uPleat); E += vec3(.35, 1., .78) * lit * vK.y * along * (.10 + 1.1 * pow(1. - x, .7)) * (.75 + .25 * sin(vR.x * .55 - uT * 9.)) * .75; } }
      // wrinkles round the eye
      if (body){ vec2 e = vec2(vR.x - ${(EYE.u * L).toFixed(2)}, (min(th, 6.28318 - th) - ${EYE.th.toFixed(4)}) * ${(WID(EYE.u) * L).toFixed(2)}); float r = length(e * vec2(1., 1.15)); float fold = abs(vn(vec2(r * 2.6 + 2.2 * fbm(e * .7), 9. + 1.6 * e.x / (r + .01))) - .5) * 2., near = smoothstep(4.6, 1.8, r) * smoothstep(1.0, 1.5, r); A *= 1. - .55 * near * smoothstep(.30, .0, fold) * (.4 + .6 * abs(e.y) / (r + .01)); A *= 1. + .25 * near * smoothstep(.4, .9, fold); ao *= 1. - .75 * smoothstep(1.55, 1.05, r); }
      gloss = .30 - .16 * white; float rim = pow(1. - max(0., dot(N, V)), 3.); E += seaCol(vec3(0., .8, -.2)) * rim * .22 * uLight; float below = max(0., -N.y); E += A * vec3(.20, .30, .24) * below * (.30 + .5 * uLight) + A * vec3(.16, .26, .24) * (1. - abs(N.y)) * (.35 + .5 * uLight); }` });
  const skinM = new THREE.Mesh(geo, mat); skinM.frustumCulled = false; skinM.userData.boxes = []; skinM.name = 'aquarium:whale-skin'; group.add(skinM);

  // THE EYES: a dark wet ball, a slit of pupil, a lid from above and one from below; in it, one gold point: the marble
  const eyes = []; for (const s of [1, -1]){ const o = [0, 0, 0, 0, 0]; skin(EYE.u, s * EYE.th, o); const w = WID(EYE.u) * L, c = [EYE.u * L, o[1] + .15, s * (Math.abs(o[2]) - .10)];
    const ball = new THREE.SphereGeometry(EYE.r * 1.25, 36, 26); const p = ball.attributes.position, rest = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++){ rest.set([p.getX(i), p.getY(i), p.getZ(i), s], 4 * i); p.setXYZ(i, p.getX(i) + c[0], p.getY(i) * .86 + c[1], p.getZ(i) * .74 + c[2]); } ball.setAttribute('aE', new THREE.BufferAttribute(rest, 4)); eyes.push(ball); }
  const eg = mergeGeometries(eyes); eyes.forEach(g => g.dispose());
  const em = new THREE.Mesh(eg, seaMat(U, { name: 'aquarium-eye', haze: THIN, uniforms: u, vdecl: `attribute vec4 aE; varying vec4 vE; ${BEND}`, v: 'vE = aE; vec3 q = position, m = normal; bend(q, m); w = vec4(q, 1.); n = m;', fdecl: 'varying vec4 vE; uniform float uLid; uniform vec3 uGold;',
    f: /* glsl */`{ vec3 e = normalize(vE.xyz); float up = e.y, open = mix(-.10, .50, uLid), lid = smoothstep(open - .02, open + .02, up + .22 * e.x * e.x) + smoothstep(-open * .75 + .02, -open * .75 - .02, up - .18 * e.x * e.x); lid = clamp(lid, 0., 1.);
      float r = length(e.xy * vec2(1., 1.)); vec3 iris = mix(vec3(.20, .12, .05), vec3(.44, .28, .12), smoothstep(.62, .30, r) * (.6 + .4 * vn(vec2(atan(e.y, e.x) * 9., r * 6.)))); float pupil = smoothstep(.02, -.02, length(e.xy * vec2(.62, 1.35)) - .20);
      A = mix(vec3(.20, .17, .14), iris, smoothstep(.78, .62, r)); A = mix(A, vec3(.004), pupil); gloss = 3.; vec3 g = normalize(uGold - vP), Hh = normalize(g + V); float sp = pow(max(0., dot(N, Hh)), 900.);
      E += vec3(1., .68, .22) * (sp * 9. + pow(max(0., dot(N, Hh)), 90.) * .35); E *= 1. - lid; vec3 skin = vec3(.070, .092, .098) * (.7 + .6 * vn(vec2(e.x * 4., e.y * 26.))); A = mix(A, skin, lid); E += lid * skin * vec3(.6, 1.1, .9) * (.16 + .30 * uLight) * (.75 + .25 * up); gloss = mix(gloss, .10, lid); ao *= 1. - .6 * smoothstep(.06, .0, abs(up - open)) * (1. - lid); }` }));
  em.frustumCulled = false; em.userData.boxes = []; em.name = 'aquarium:whale-eyes'; group.add(em);

  const st8 = new Float64Array(7 * STN), fl = [0, 0, 0, 0], RAD = [.05, .070, .088, .096, .088, .070, .050, .032, .062];
  return { group, u, stations: st8,
    update(G, t){
      const on = G.whale(t, st8); group.visible = on; U.uWOn.value = on ? 1 : 0; if (!on) return false;
      for (let k = 0; k < STN; k++){ u.uP.value[k].set(st8[7 * k], st8[7 * k + 1], st8[7 * k + 2]); u.uN.value[k].set(st8[7 * k + 3], st8[7 * k + 4], st8[7 * k + 5]); }
      for (let i = 0; i < U.uWh.value.length; i++){ const k = Math.round(i / (U.uWh.value.length - 1) * (STN - 1)) * 7; U.uWh.value[i].set(st8[k], st8[k + 1], st8[k + 2], RAD[i] * L * .92); }
      G.fins(t, fl); u.uFl.value.set(fl[0], fl[1], fl[2], fl[3]);
      u.uPleat.value = G.pleat(t); u.uLid.value = G.eye(t); return true; } };
}
