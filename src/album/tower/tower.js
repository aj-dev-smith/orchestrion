/* ============================================================
   THE TOWER: a skeleton clock movement built like a cathedral, 877 u tall. The album's own spine (src/album/spine.js,
   its true size) is the central arbor; round it an eight-sided cage of clustered columns and pierced tracery, wheel
   trains on its front and back that mesh exactly and let go one tooth a beat, and the worlds as drums strung on it.
   makeTower({ metals, from, to, worlds }) builds only what a leg can see. update(beats) turns it.
   ============================================================ */
import * as THREE from 'three';
import { makeSpine, SPINE } from '../spine.js';
import { WORLDS, CAGE, WHEEL_Z, doorIn, doorOut } from './plan.js';
import { Slots, T4, basis, box, cyl, ball, torus, lathe, pipe, cut, bar, glowMat, wheelGeo, wheelHub, pitchR, mesh as meshAngle, tick, jewel, metal } from './kit.js';
import { polar } from './path.js';

export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, W = 2 * CAGE.R * Math.sin(Math.PI / 8), H = CAGE.MOD, DEG = Math.PI / 180;

/* a pointed opening, from its sill */
const lancet = (P, x, y, w, h) => { const a = w / 2, s = h - w * .95; P.moveTo(x - a, y); P.lineTo(x - a, y + s); P.quadraticCurveTo(x - a, y + s + w * .62, x, y + h); P.quadraticCurveTo(x + a, y + s + w * .62, x + a, y + s); P.lineTo(x + a, y); P.closePath(); return P; };
const foil = (x, y, r, n = 4, k = .36, turn = 0) => { const P = new THREE.Path(), N = n * 12; for (let i = 0; i <= N; i++){ const a = i / N * TAU, q = r * (1 - k * (1 - Math.abs(Math.sin(a * n / 2 + turn)) ** .7)); i ? P.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : P.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } return P; };
function tracery(){                                        // one bay of the cage: two lancets under a rose
  const w = W - 1.5, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, H); s.lineTo(-w / 2, H); s.closePath();
  const q = w / 4 - .02; for (const x of [-q, q]) s.holes.push(lancet(new THREE.Path(), x, 1.1, w / 2 - .75, 11.6)); s.holes.push(foil(0, 15.5, 2.55, 6, .3)); for (const x of [-1, 1]) s.holes.push(foil(x * (w / 2 - .95), 12.7, .5, 3, .3, .8), foil(x * (w / 2 - .95), 18.9, .62, 3, .3, .8));
  return s;
}
function cage(metals, lo, hi, skip){
  const G = new THREE.Group(), k0 = Math.floor(lo / H), k1 = Math.ceil(hi / H), P = [], C = [], J = [], L = [];
  for (let k = k0; k < k1; k++){ const y = k * H, hid = skip(y + 1, y + H - 1); for (let i = 0; i < CAGE.N; i++){ const a = (i + .5) / CAGE.N * TAU, c = i / CAGE.N * TAU; if (!hid){ P.push(T4(Math.sin(c) * CAGE.R * Math.cos(Math.PI / 8), y, Math.cos(c) * CAGE.R * Math.cos(Math.PI / 8), 0, c, 0)); C.push(T4(Math.sin(a) * CAGE.R, y, Math.cos(a) * CAGE.R, 0, a, 0)); if ((k + i) % 2) L.push(T4(Math.sin(a) * (CAGE.R + 1.75), y + 6, Math.cos(a) * (CAGE.R + 1.75), 0, a, 0)); } } if (!skip(y - 1, y + 1)) J.push(T4(0, y, 0)); }
  const pan = new Slots().add('bronze', cut(tracery(), .8, .13, 1, 8)); G.add(pan.inst(metals, P));
  const col = new Slots(); col.add('bronze', cyl(.62, H, 16), T4(0, H / 2, 0)); for (let i = 0; i < 6; i++){ const a = i / 6 * TAU; col.add('bronze', cyl(.25, H, 10), T4(Math.cos(a) * .72, H / 2, Math.sin(a) * .72)); } for (const y of [H * .5, H * .5 + .42]) col.add('brass', torus(1.0, .13, 28, 7), T4(0, y, 0, Math.PI / 2)); col.add('brass', lathe([[.9, 0], [1.35, .1], [1.35, .55], [1.05, .75], [1.05, 1.1], [.8, 1.4]], 20)).add('brass', lathe([[.8, H - 1.5], [1.1, H - 1.1], [1.1, H - .8], [1.4, H - .5], [1.4, H]], 20)); G.add(col.inst(metals, C));
  const jn = new Slots(); for (let i = 0; i < 8; i++){ const c = i / 8 * TAU, r = CAGE.R * Math.cos(Math.PI / 8); jn.add('brass', box(W, .5, 1.5), T4(Math.sin(c) * r, .25, Math.cos(c) * r, 0, c, 0)).add('bronze', box(W + .1, .8, 1.1), T4(Math.sin(c) * r, -.4, Math.cos(c) * r, 0, c, 0)); } G.add(jn.inst(metals, J));
  if (L.length){ const lamp = new Slots().add('iron', pipe([[0, 0, -1.1], [0, .5, -.6], [0, .5, 0], [0, .25, 0]], .05, { n: 10, k: 6 })).add('iron', lathe([[0, .3], [.30, .12], [.30, .06], [.05, .06]], 8)).add('iron', cyl(.2, .06, 8), T4(0, -.5, 0)); G.add(lamp.inst(metals, L, { cast: false })); const g = new THREE.InstancedMesh(cyl(.17, .46, 8), glowMat(0xffb35c, 5), L.length); L.forEach((m, i) => g.setMatrixAt(i, m.clone().multiply(T4(0, -.22, 0)))); g.computeBoundingSphere(); G.add(g); }
  // a spiral stair round the spine: the only human size in the building
  const n = Math.floor((hi - lo) / .34), st = new THREE.InstancedMesh(cut((() => { const s = new THREE.Shape(); s.absarc(0, 0, 6.4, -.075, .075, false); s.absarc(0, 0, 3.75, .075, -.075, true); return s; })(), .10, .02, 1, 3).rotateX(-Math.PI / 2), metals.iron, n), po = new THREE.InstancedMesh(cyl(.028, 1.4, 5), metals.brass, n), rl = [];
  for (let i = 0; i < n; i++){ const y = lo + i * .34, a = y * .42; st.setMatrixAt(i, T4(0, y, 0, 0, a, 0)); po.setMatrixAt(i, T4(Math.cos(a) * 6.3, y + .7, -Math.sin(a) * 6.3)); } for (let y = lo; y < hi; y += .5) rl.push([Math.cos(y * .42) * 6.3, y + 1.4, -Math.sin(y * .42) * 6.3]); st.castShadow = true; st.receiveShadow = true;
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rl.map(p => new THREE.Vector3(...p))), rl.length * 2, .055, 6), metals.brass); G.add(st, po, rail);
  return G;
}
/* one plane of wheels between two drums: each hangs from the last at exactly the sum of their pitch radii */
export function planTrain(lo, hi, seed){
  const R = rng(seed), set = [28, 34, 40, 46, 52, 60, 66], out = []; let N = set[3 + (R() * 4 | 0)], x = (R() < .5 ? -1 : 1) * (3 + R() * 6), y = hi - pitchR(N) - 1.5;
  if (y - pitchR(N) < lo) return out; out.push({ N, x, y, r: pitchR(N) });
  for (let g = 0; g < 400 && out.length < 40; g++){ const p = out[out.length - 1], M = set[R() * set.length | 0], r = pitchR(M), d = p.r + r, tx = -Math.sign(p.x || 1) * (1 + R() * 10), dx = Math.max(-d * .9, Math.min(d * .9, tx - p.x)), nx = p.x + dx, ny = p.y - Math.sqrt(d * d - dx * dx); if (ny - r < lo + 1){ if (g % 25 === 24) break; continue; }
    if (out.slice(0, -1).some(q => Math.hypot(q.x - nx, q.y - ny) < q.r + r + 1.4)) continue; out.push({ N: M, x: nx, y: ny, r }); }
  out.forEach((q, i) => { const p = out[i - 1]; q.d = p ? Math.atan2(q.y - p.y, q.x - p.x) : 0; }); return out;
}
/** the angles of a whole train when its first wheel stands at A */
export const trainAngles = (T, A) => { const o = [A]; for (let i = 1; i < T.length; i++) o.push(meshAngle(o[i - 1], T[i - 1].N, T[i].N, T[i].d)); return o; };
function wheels(metals, gaps, omit){
  const G = new THREE.Group(), trains = [], by = new Map();
  gaps.forEach(([lo, hi], gi) => { for (const s of [1, -1]){ const T = planTrain(lo, hi, 71 * gi + (s > 0 ? 5 : 940) + Math.round(lo)); if (!T.length) continue; const t = { T, s, items: [] }; trains.push(t);
    T.forEach((q, i) => { if (omit?.(q, s)) return; const key = q.N; if (!by.has(key)) by.set(key, []); const list = by.get(key); t.items.push([key, list.length, i]); list.push({ q, s, i }); }); } });
  const meshes = new Map(), still = new Slots(); 
  for (const [N, list] of by){ const S = new Slots().add('wheel', wheelGeo(N, { w: 1.15, sp: N > 44 ? 6 : 5 })).merge(wheelHub(pitchR(N), 1.15)); if (N > 40) S.add('brass', torus(pitchR(N) * .80, .10, 72, 6), T4(0, 0, .56)).add('brass', torus(pitchR(N) * .80, .10, 72, 6), T4(0, 0, -.56)); S.add('steel', wheelGeo(12, { w: 1.3, sp: 0 }), T4(0, 0, 1.6)); const g = S.inst(metals, list.map(() => T4())); g.children.forEach(m => { m.frustumCulled = false; }); G.add(g); meshes.set(N, g); }
  // the cocks: bridges that hold each outer pivot, footed on the cage's columns
  for (const [, list] of by) for (const { q, s, i } of list){ const z = s * WHEEL_Z, a = i % 2 ? 1 : -1, fx = Math.max(-9.5, Math.min(9.5, q.x + a * (q.r * .5 + 3))), L = Math.hypot(fx - q.x, q.r * .55), an = Math.atan2(-q.r * .55 * (i % 3 ? 1 : -1), fx - q.x), sh = new THREE.Shape(); sh.absarc(0, 0, 1.25, .75, TAU - .75, false); sh.quadraticCurveTo(L * .45, -.62, L - .9, -1.15); sh.absarc(L, 0, 1.45, -2.2, 2.2, false); sh.quadraticCurveTo(L * .45, .62, .92, .85); const m = T4(q.x, q.y, z + s * 2.75, 0, 0, an);
    still.add('plate', cut(sh, .55, .10, 2, 14), m).add('ruby', torus(.42, .2, 28, 10), m.clone().multiply(T4(0, 0, s * .32))).add('gold', torus(.72, .10, 32, 8), m.clone().multiply(T4(0, 0, s * .30))).add('blued', cyl(.42, .3, 20), m.clone().multiply(T4(L + .2, 0, s * .36, Math.PI / 2))).add('steel', cyl(.34, 8.4, 14), T4(q.x, q.y, z - s * 1.2, Math.PI / 2)); const f = m.clone().multiply(T4(L, 0, 0)), p = new THREE.Vector3().setFromMatrixPosition(f); still.add('bronze', cyl(.75, 7, 16), T4(p.x, p.y, p.z - s * 3.5, Math.PI / 2)).add('brass', torus(.85, .14, 28, 8), T4(p.x, p.y, p.z - s * .7)); }
  if (Object.keys(still.g).length) G.add(still.mesh(metals));
  const _m = new THREE.Matrix4();
  return { group: G, trains, update(beats){ const b = tick(beats); for (const t of trains){ const A = trainAngles(t.T, t.s * b / t.T[0].N * TAU); for (const [N, j, i] of t.items){ const q = t.T[i]; _m.makeRotationZ(A[i]).setPosition(q.x, q.y, t.s * WHEEL_Z); for (const m of meshes.get(N).children) m.setMatrixAt(j, _m); } } for (const g of meshes.values()) for (const m of g.children) m.instanceMatrix.needsUpdate = true; } };
}

/* ---------- the drums ---------- */
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU, i); };
const away = (a, doors, k) => doors.every(d => Math.abs(((a / DEG - d + 540) % 360) - 180) > k);
/** the shell every world shares: corbel, belly, wall, cornice, roof. st: which metals, how the roof runs */
function shell(S, w, { wall = 'bronze', roof = 'roof', rib = 'brass', peak = 8, bays = 24, windows = true, doors, win, group }){
  const { R, y, h } = w, b = y - h / 2, t = y + h / 2, c = CAGE.R + 1.2;
  S.add('verdigris', lathe([[c, b - 8], [c + .5, b - 7.6], [c + .4, b - 6.8], [c + (R - c) * .35, b - 4.2], [R - 1.2, b - 1.2], [R + .2, b - .9], [R + .5, b - .3], [R + .5, b + .5], [R - .1, b + .9]], 96));
  S.add(wall, lathe([[R - .1, b + .8], [R, b + 1.2], [R, t - 3.2], [R + .3, t - 2.9]], 96)); S.add(rib, lathe([[R + .2, t - 3], [R + .7, t - 2.6], [R + .8, t - 1.6], [R + 1.5, t - .9], [R + 1.7, t - .2], [R + 1.5, t + .1], [R + .8, t + .15]], 96));
  if (peak) S.add(roof, lathe([[R + .9, t], [R - .2, t + peak * .16], [R * .86, t + peak * .42], [R * .72 + c * .1, t + peak * .66], [c + 1.6, t + peak * .86], [c + .2, t + peak], [c, t + peak + .8]], 96));
  for (const [r, yy] of [[R + .45, b + 1.5], [R + .15, b + 3.6], [R + .15, t - 4.4]]) S.add(rib, torus(r, .2, 128, 8), T4(0, yy, 0, Math.PI / 2));
  const cor = new THREE.Shape(); cor.moveTo(0, 0); cor.lineTo(R - c + .6, 6.7); cor.lineTo(R - c + .6, 7.4); cor.lineTo(R - c - .3, 7.4); cor.quadraticCurveTo((R - c) * .5, 3.4, -.2, 1.6); cor.closePath(); const cg = cut(cor, .5, .08, 1, 8);
  ring(bays, a => S.add(rib, cg, T4(0, b - 8.2, 0, 0, a, 0).multiply(T4(c + .1, 0, 0))));
  const pil = new Slots().add(rib, box(.5, h - 4.4, .5), T4(0, y - .7, R + .1)).add(rib, box(.85, .5, .8), T4(0, b + 1.7, R + .15)).add(rib, box(.85, .5, .8), T4(0, t - 3.4, R + .2)); const m = [];
  ring(bays, (a, i) => { if (away(a, doors, 16)) S.merge(pil, T4(0, 0, 0, 0, a, 0)); const q = a + Math.PI / bays; if (windows && away(q, doors, 19)) m.push(q); if (peak) S.add(rib, pipe([[R + .8, t + .1, 0], [R - .1, t + peak * .2, 0], [R * .87, t + peak * .45, 0], [c + 1.7, t + peak * .87, 0], [c + .3, t + peak + .1, 0]], .17, { n: 14, k: 6 }), T4(0, 0, 0, 0, a, 0)); });
  if (windows){ const ww = R * TAU / bays - 1.9, wh = h - 9.5, s = lancet(new THREE.Shape(), 0, 0, ww + .7, wh + .6); s.holes.push(lancet(new THREE.Path(), 0, .3, ww, wh)); const fr = cut(s, .5, .09, 1, 10); m.forEach((a, i) => { const M = T4(0, 0, 0, 0, a, 0); S.add(rib, fr, M.clone().multiply(T4(0, b + 4.3, R + .1))); S.add('iron', box(.14, wh * .9, .12), M.clone().multiply(T4(0, b + 4.4 + wh * .45, R + .12))); for (let k = 1; k < 5; k++) S.add('iron', box(ww, .09, .1), M.clone().multiply(T4(0, b + 4.6 + wh * k * .17, R + .12))); win.push({ a, g: new THREE.ShapeGeometry(lancet(new THREE.Shape(), 0, 0, ww, wh), 8).applyMatrix4(M.clone().multiply(T4(0, b + 4.6, R + .06))), i }); }); }
  // the gallery: a walk with a rail, for scale
  S.add('iron', lathe([[R + .3, b + .9], [R + 3.1, b + .9], [R + 3.1, b + 1.12], [R + .3, b + 1.12]], 96)); for (const [yy, r] of [[2.5, .06], [1.75, .03]]) S.add(rib, torus(R + 2.95, r, 160, 6), T4(0, b + yy, 0, Math.PI / 2)); ring(Math.round((R + 3) * 5), (a, i) => S.add(rib, cyl(i % 8 ? .025 : .06, 1.45, 5), T4(Math.sin(a) * (R + 2.95), b + 1.8, Math.cos(a) * (R + 2.95))));
  galleryLamps(group, R + 2.95, b + 2.62);
}
/** a lamp the size of a hand on every tenth post */
function galleryLamps(G, r, y){ const n = Math.round(r * .55), M = []; ring(n, a => M.push(T4(Math.sin(a) * r, y, Math.cos(a) * r))); G.add(instRing(ball(.085, 8), glowMat(0xffc070, 7), M)); }
/** the great toothed belt round a drum's foot */
function belt(metals, w){ const N = 2 * Math.round((w.R + 1.2) / .62), g = new THREE.Mesh(wheelGeo(N, { w: 1.0, sp: 0, m: (w.R + 1.2) * 2 / N }).rotateX(-Math.PI / 2), metals.wheel); g.position.y = w.y - w.h / 2 - .55; g.castShadow = g.receiveShadow = true; g.userData.N = N; return g; }

const NUMERAL = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function numeral(S, slot, str, m, h = 1.7){ const w = { I: .42, V: 1.05, X: 1.05 }, W = [...str].reduce((a, c) => a + w[c] * h * .62, 0); let x = -W / 2; const st = (x0, x1, th) => { const L = Math.hypot(x1 - x0, h), a = Math.atan2(h, x1 - x0); S.add(slot, box(L, th, .12), m.clone().multiply(T4((x0 + x1) / 2, 0, 0, 0, 0, a))); };
  for (const c of str){ const q = w[c] * h * .62; if (c === 'I'){ st(x + q / 2, x + q / 2, .20); for (const s of [-1, 1]) S.add(slot, box(.42, .07, .12), m.clone().multiply(T4(x + q / 2, s * h / 2, 0))); } if (c === 'V'){ st(x + q * .5, x + q * .1, .20); st(x + q * .5, x + q * .9, .08); } if (c === 'X'){ st(x + q * .9, x + q * .1, .22); st(x + q * .1, x + q * .9, .08); } x += q; } }
/** a translucent dial, radius r, lit from behind by the sky itself. → { group, set(hours) } */
export function dial(metals, r){
  const G = new THREE.Group(), S = new Slots(), M = (a, d, z = 0) => T4(Math.sin(a) * d, Math.cos(a) * d, z, 0, 0, -a), milk = metal({ color: 0xf2e6cf, metalness: 0, roughness: .3, grime: .1, back: .7, emissive: 0xffa04a, emissiveIntensity: .16, side: THREE.DoubleSide });
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 96), milk); f.receiveShadow = true; G.add(f);
  S.add('brass', lathe([[r - .1, -.5], [r - .1, .35], [r + .35, .6], [r + .95, .35], [r + 1.05, -.6]], 96), T4(0, 0, 0, Math.PI / 2)).add('gold', torus(r - .15, .10, 96, 8), T4(0, 0, .2)); for (const q of [.94, .66, .30]) S.add('black', torus(r * q, .045, 96, 6), T4(0, 0, .05));
  for (let i = 0; i < 60; i++) S.add('black', box(i % 5 ? .07 : .2, i % 5 ? r * .05 : r * .085, .06), M(i / 60 * TAU, r * .895, .05)); NUMERAL.forEach((n, i) => numeral(S, 'black', n, M(i / 12 * TAU, r * .765, .08), r * .155)); for (let i = 0; i < 12; i++) S.add('black', box(.06, r * .34, .06), M((i + .5) / 12 * TAU, r * .48, .05)); G.add(S.mesh(metals, { cast: false }));
  const hand = (L, w, z) => { const s = new THREE.Shape(); s.moveTo(-w * .4, -L * .2); s.quadraticCurveTo(-w * 1.6, -L * .1, -w * .5, 0); s.lineTo(-w * .5, L * .55); s.quadraticCurveTo(-w * 2.0, L * .70, 0, L); s.quadraticCurveTo(w * 2.0, L * .70, w * .5, L * .55); s.lineTo(w * .5, 0); s.quadraticCurveTo(w * 1.6, -L * .1, w * .4, -L * .2); s.closePath(); const h = new THREE.Path(); h.absellipse(0, L * .70, w * .55, L * .09, 0, TAU, true); s.holes.push(h); const m = new THREE.Mesh(cut(s, .14, .04, 1, 12), metals.blued); m.position.z = z; m.castShadow = true; G.add(m); return m; };
  const a = hand(r * .56, .42, .38), b = hand(r * .86, .30, .62); G.add(new Slots().add('gold', ball(.55, 24), T4(0, 0, .75, 0, 0, 0, 1, 1, .6)).mesh(metals));
  return { group: G, set(h){ a.rotation.z = -h / 12 * TAU; b.rotation.z = -(h % 1) * TAU; } };
}
const instRing = (geo, mat, mats, cols) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, mats.length)); mats.forEach((x, i) => { m.setMatrixAt(i, x); if (cols) m.setColorAt(i, cols[i]); }); m.computeBoundingSphere(); return m; };

const DRUMS = {
  clock(S, w, X){                                          // the crown: four dials, a spire, the finial with the cup's stem
    shell(S, w, { ...X, wall: 'perl', peak: 0 }); const t = w.y + w.h / 2, G = X.group; X.dials = [];
    for (const d of [0, 90, 180, 270]){ const D = dial(X.metals, 8.2); D.group.applyMatrix4(basis(polar(d, w.R + .75, w.y + .6), polar(d, 1, 0))); G.add(D.group); D.set(5.62); X.dials.push(D); S.add('bronze', lathe([[8.7, 0], [9.6, .1], [9.9, -.4], [9.9, -2.6]], 72), basis(polar(d, w.R + .5, w.y + .6), polar(d, 1, 0)).multiply(T4(0, 0, 0, Math.PI / 2))); }
    const top = t + 26, prof = [[w.R + .8, t], [w.R - .6, t + 1.2], [w.R - 3.5, t + 3.8], [10.2, t + 7], [7.4, t + 11.5], [4.6, t + 17], [2.2, t + 22.5], [1.25, top]]; S.add('roof', lathe(prof, 16)); for (let i = 0; i < 16; i++) S.add('brass', pipe(prof.map(p => [p[0] + .06, p[1] + .05, 0]), .15, { n: 24, k: 6 }), T4(0, 0, 0, 0, i / 16 * TAU, 0));
    for (let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAU, p = T4(0, 0, 0, 0, a, 0).multiply(T4(0, t, w.R + .2)); S.add('bronze', box(1.5, 3, 1.5), p.clone().multiply(T4(0, 1.5, 0))).add('verdigris', lathe([[1.25, 3], [1.1, 3.4], [.5, 5.6], [.12, 7.6]], 8), p).add('gold', ball(.26, 14), p.clone().multiply(T4(0, 7.8, 0))); }
    for (let i = 0; i < 8; i++){ const a = i / 8 * TAU, p = T4(0, 0, 0, 0, a, 0).multiply(T4(0, t + 6.2, 10.3, -.42)); S.add('bronze', cut(lancet(new THREE.Shape(), 0, 0, 2.1, 4), .8, .1), p); S.add('iron', box(.12, 3.2, .12), p.clone().multiply(T4(0, 1.9, .46))).add('iron', box(1.5, .1, .12), p.clone().multiply(T4(0, 1.6, .46))); X.win.push({ a, g: new THREE.ShapeGeometry(lancet(new THREE.Shape(), 0, .4, 1.4, 3), 6).applyMatrix4(p.clone().multiply(T4(0, 0, .43))) }); }
    S.add('brass', lathe([[1.3, top - .4], [1.7, top], [1.7, top + .5], [.7, top + 1.0], [.5, top + 2.0], [1.05, top + 2.7], [.5, top + 3.4], [.34, top + 4]], 32)); },
  garden(S, w, X){
    shell(S, w, { ...X, wall: 'glass', rib: 'iron', roof: 'glass', peak: 9, windows: false }); const G = X.group, R = rng(22), b = w.y - w.h / 2, leaf = new THREE.IcosahedronGeometry(1, 1), M = [], pa = leaf.attributes.position; for (let i = 0; i < pa.count; i++){ const q = Math.sin(pa.getX(i) * 7 + pa.getY(i) * 11 + pa.getZ(i) * 5) * .22 + 1; pa.setXYZ(i, pa.getX(i) * q, pa.getY(i) * q, pa.getZ(i) * q); } leaf.computeVertexNormals();
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .30, .10, .42, 0, 0, .5, 0, 0, 0, 0, 0, .5, -.30, .10, .42, .30, .10, .42, 0, -.06, 1.25, 0, 0, .5, 0, 0, .5, 0, -.06, 1.25, -.30, .10, .42], 3)); lg.computeVertexNormals();
    const green = metal({ color: 0xffffff, metalness: 0, roughness: .62, grime: .1, back: .55, emissive: 0x1c3208, emissiveIntensity: .5, side: THREE.DoubleSide }), dark = metal({ color: 0x0b1a08, metalness: 0, roughness: 1, grime: 0 }); X.own.push(green, dark, leaf, lg); const LM = [], LC = [], tint = q => { const f = R(); return f < .035 ? new THREE.Color().setHSL(.92 + R() * .06, .6, .62) : f < .06 ? new THREE.Color().setHSL(.12, .4, .75) : new THREE.Color().setHSL(.20 + R() * .15, .45 + R() * .3, .07 + R() * .20 * q); };
    for (let i = 0; i < 230; i++){ const a = R() * TAU, r = w.R - 2.4 - R() * 3.6, y = b + 1.2 + (R() ** 1.5) * (R() < .2 ? 21 : 14), s = 1.1 + R() * 1.5, c = [Math.sin(a) * r, y, Math.cos(a) * r]; M.push(T4(...c, R() * 6, R() * 6, 0, s * .85)); for (let k = 0; k < 74; k++){ const u = R() * TAU, v = Math.acos(1 - 1.7 * R()), n = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], q = .8 + R() * .3; if (n[0] * c[0] + n[2] * c[2] < -.35 * r) continue; LM.push(T4(c[0] + n[0] * s * q, c[1] + n[1] * s * q, c[2] + n[2] * s * q, .5 - n[1] * .9 + R() * .8, Math.atan2(n[0], n[2]) + (R() - .5) * 1.6, (R() - .5) * 1.4, .55 + R() * .75)); LC.push(tint(.7 + .5 * n[1])); } }
    G.add(instRing(leaf, dark, M)); const t = w.y + w.h / 2;
    for (let v = 0; v < 58; v++){ const a = R() * TAU; if (!away(a, X.doors, 17)) continue; const L = 3 + R() * 12; for (let k = 0; k < L * 6; k++){ const q = k / 6, r = w.R + .9 + Math.sin(q * 1.3 + v) * .25 + R() * .4; LM.push(T4(Math.sin(a + Math.sin(q * .8 + v) * .03) * r, b + 1.2 - q, Math.cos(a) * r, 1.2 + R(), R() * 6, R() * 2, .4 + R() * .5)); LC.push(tint(1)); } } const lv = instRing(lg, green, LM, LC); lv.receiveShadow = lv.castShadow = true; G.add(lv);
    for (let i = 0; i < 72; i++){ const a = i / 72 * TAU; if (!away(a, X.doors, 15)) continue; S.add('iron', box(.13, w.h - 4, .18), T4(Math.sin(a) * w.R, w.y - .8, Math.cos(a) * w.R, 0, a, 0)); } for (let k = 1; k < 6; k++) S.add('iron', torus(w.R, .07, 144, 6), T4(0, b + 1 + k * 3.55, 0, Math.PI / 2)); for (const [u, r] of [[.16, w.R - .2], [.42, w.R * .86], [.66, w.R * .72 + 1.22]]) S.add('iron', torus(r, .10, 128, 6), T4(0, t + 9 * u, 0, Math.PI / 2)); for (let i = 0; i < 24; i++){ const a = i / 24 * TAU; S.add('iron', pipe([[w.R + .8, t + .1, 0], [w.R - .1, t + 1.8, 0], [w.R * .87, t + 4, 0], [CAGE.R + 2.9, t + 7.8, 0]], .06, { n: 10, k: 5 }), T4(0, 0, 0, 0, a + .087, 0)).add('gold', lathe([[.0, 0], [.22, .1], [.1, .3], [.26, .55], [.05, 1.0], [0, 1.25]], 10), T4(Math.sin(a) * (w.R + 1.5), t + .1, Math.cos(a) * (w.R + 1.5))); } },
  hive(S, w, X){
    const { R, y, h } = w, b = y - h / 2, G = X.group, prof = [], n = 13; prof.push([CAGE.R + 1.4, b - 6]); for (let i = 0; i <= n * 8; i++){ const u = i / (n * 8), e = Math.sin(Math.PI * (.10 + u * .84)) ** .62; prof.push([CAGE.R + 1 + (R - CAGE.R) * e + .62 * Math.abs(Math.sin(u * n * Math.PI)), b - 5 + u * (h + 11)]); } prof.push([CAGE.R + 1.4, b + h + 7]);
    const wax = metal({ color: 0xd98a1c, metalness: .15, roughness: .36, grime: .35, back: .55, emissive: 0xc25a06, emissiveIntensity: .22, clearcoat: .5, clearcoatRoughness: .3 }); X.own.push(wax); const m = new THREE.Mesh(lathe(prof, 128), wax); m.castShadow = m.receiveShadow = true; G.add(m);
    const cell = cut((() => { const s = new THREE.Shape(), k = new THREE.Path(); for (let i = 0; i < 6; i++){ const a = i / 6 * TAU, c = Math.cos(a), q = Math.sin(a); i ? s.lineTo(c * 1.3, q * 1.3) : s.moveTo(1.3, 0); i ? k.lineTo(c * 1.02, q * 1.02) : k.moveTo(1.02, 0); } s.closePath(); k.closePath(); s.holes.push(k); return s; })(), 1.1, .07), lit = new THREE.CircleGeometry(1.05, 6), A = [], B = [], C = [], rr = rng(6);
    for (let r = -2; r <= 2; r++) ring(50, (a0, i) => { const a = a0 + (r % 2 ? TAU / 100 : 0), yy = y + r * 2.32; if (!away(a, X.doors, 18)) return; const q = T4(0, 0, 0, 0, a, 0).multiply(T4(0, yy, R + 1.35, 0, 0, Math.PI / 6)); A.push(q); B.push(q.clone().multiply(T4(0, 0, -.1))); C.push(new THREE.Color(0xff9a22).multiplyScalar(rr() < .3 ? 2.2 + rr() * 3 : .3 + rr() * .6)); }); const cm = instRing(cell, wax, A); cm.castShadow = cm.receiveShadow = true; const lm = glowMat(0xffffff, 1); X.own.push(lm); G.add(cm, instRing(lit, lm, B, C));
    const dr = []; ring(70, (a, i) => { const L = .5 + rr() * 3.4; dr.push(T4(Math.sin(a) * (CAGE.R + 4 + rr()), b - 3.2 - L / 2, Math.cos(a) * (CAGE.R + 4 + rr()), 0, 0, 0, .22 + rr() * .2, L, .22)); }); const hon = metal({ color: 0xffa21f, metalness: 0, roughness: .05, grime: 0, back: 1.2, emissive: 0xd96a00, emissiveIntensity: .35, clearcoat: 1 }); X.own.push(hon); G.add(instRing(lathe([[.0, .5], [.6, .5], [.42, .1], [.5, -.3], [.8, -.45], [.5, -.62], [0, -.7]], 14), hon, dr));
    for (const q of [-1, 1]) S.add('brass', torus(R + 1.3, .3, 128, 8), T4(0, y + q * 7.2, 0, Math.PI / 2)); },
  loom(S, w, X){
    shell(S, w, { ...X, wall: 'wood', peak: 9 }); const G = X.group, R = rng(44), cols = [0x8a1a24, 0x24406e, 0xa87a26, 0xb5ab98], P = [], C = [], t = w.y + w.h / 2;
    for (let i = 0; i < 320; i++){ const a = i / 320 * TAU, u = R(), c = new THREE.Color(cols[(i / 5 | 0) % 4]), p0 = [Math.sin(a) * (w.R + 1.6), t, Math.cos(a) * (w.R + 1.6)], p1 = [Math.sin(a + .3) * (CAGE.R + 1.6), t + 24 + u * 2, Math.cos(a + .3) * (CAGE.R + 1.6)]; for (let k = 0; k < 10; k++) for (const e of [k, k + 1]){ const q = e / 10, s = -Math.sin(q * Math.PI) * 2.2; P.push(p0[0] + (p1[0] - p0[0]) * q, p0[1] + (p1[1] - p0[1]) * q + s, p0[2] + (p1[2] - p0[2]) * q); C.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const lm = new THREE.LineBasicMaterial({ vertexColors: true, fog: false }); X.own.push(g, lm); const l = new THREE.LineSegments(g, lm); l.userData.matte = 'hide'; G.add(l); },
  street(S, w, X){ shell(S, w, { ...X, wall: 'bronze', peak: 6, bays: 20 }); const n = [0xff2f92, 0x24d8ff, 0xffb02e]; n.forEach((c, i) => { const m = glowMat(c, 4); X.own.push(m); const q = new THREE.Mesh(torus(w.R + 1.9 + i * .1, .11, 160, 8), m); q.rotation.x = Math.PI / 2; q.position.y = w.y + w.h / 2 - 1 - i * .55; X.group.add(q); }); },
  aquarium(S, w, X){ shell(S, w, { ...X, wall: 'verdigris', rib: 'bronze', peak: 6, bays: 20 }); },
  furnace(S, w, X){ shell(S, w, { ...X, wall: 'iron', roof: 'iron', rib: 'copper', peak: 7, bays: 22 }); ring(6, a => { S.add('iron', lathe([[1.7, 0], [1.5, 12], [1.9, 12.4], [1.9, 13.4], [1.4, 13.4]], 20), T4(Math.sin(a + .4) * (w.R - 3), w.y + w.h / 2, Math.cos(a + .4) * (w.R - 3))); }); },
  pool(S, w, X){ shell(S, w, { ...X, wall: 'bronze', peak: 8, bays: 28 }); },
  orrery(S, w, X){ [[w.R, 0, 0], [w.R * 1.12, 1.1, .3], [w.R * 1.24, .5, 1.2], [w.R * 1.36, 1.5, .2]].forEach(([r, a, b], i) => S.add(i % 2 ? 'gold' : 'brass', torus(r, .45, 160, 12), T4(0, w.y, 0, a, b, 0)).add('blued', torus(r + .5, .1, 160, 6), T4(0, w.y, 0, a, b, 0))); S.add('gold', ball(3.2, 48), T4(0, w.y, 0)); S.add('bronze', cyl(.5, 40, 16), T4(0, w.y - 18, 0)); },
};
/** one world's drum with its two jewels. → { group, in, out: jewels, belt, update(beats) } */
export function makeDrum(metals, i){
  const w = WORLDS[i], G = new THREE.Group(), S = new Slots(), X = { metals, group: G, own: [], win: [], doors: [w.door, w.exit], glow: w.glow }; G.name = 'world:' + w.key; DRUMS[w.key](S, w, X); G.add(S.mesh(metals));
  if (X.win.length){ const R = rng(i * 77), col = new THREE.Color(w.glow), P = [], N = [], C = []; for (const q of X.win){ const g = q.g.toNonIndexed(), k = .35 + R() * 1.1, a = g.attributes.position; g.computeBoundingBox(); const b0 = g.boundingBox.min.y, bh = g.boundingBox.max.y - b0; for (let j = 0; j < a.count; j++){ const k1 = k * (1.35 - 1.05 * (a.getY(j) - b0) / bh); P.push(a.getX(j), a.getY(j), a.getZ(j)); N.push(0, 1, 0); C.push(col.r * k1, col.g * k1 * .9, col.b * k1 * .75); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = glowMat(0xffffff, 1.2, { side: THREE.DoubleSide }); m.vertexColors = true; G.add(new THREE.Mesh(g, m)); X.windows = m; }
  const J = {}; for (const [k, f] of [['in', doorIn], ['out', doorOut]]){ const d = f(i), q = jewel({ metals, R: 3.4, glow: w.glow, dress: w.jewel }); q.group.applyMatrix4(basis(d.c, d.n)); q.open(0); G.add(q.group); J[k] = q; }
  let B = null; if (!['orrery', 'hive'].includes(w.key)){ B = belt(metals, w); G.add(B); }
  return { group: G, ...J, X, dials: X.dials, update(beats){ if (B) B.rotation.y = tick(beats) / B.userData.N * TAU; } };
}

/** from / to: the stretch of the tower a leg can see · worlds: which drums · omit(wheel, side): leave a wheel out */
export function makeTower({ metals, from, to, worlds, omit = null }){
  const G = new THREE.Group(), drums = {}, W = WORLDS.filter((w, i) => w && i !== 10 && i !== 9), top = Math.min(to, WORLDS[1].y), solid = (a, b) => W.some(w => a > w.y - w.h / 2 - 6 && b < w.y + w.h / 2 + 4);
  for (const i of worlds){ drums[i] = makeDrum(metals, i); G.add(drums[i].group); }
  const s = makeSpine({ floor: 0, top: 63, brass: metals.brass, iron: metals.bronze }), k0 = Math.floor(from / 63), k1 = to > WORLDS[1].y ? 9 : Math.ceil(top / 63), I = Array.from({ length: k1 - k0 }, (_, i) => T4(0, (i + k0) * 63, 0)), parts = s.group.children.slice(0, 2).map(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, I.length); I.forEach((x, i) => q.setMatrixAt(i, x)); q.castShadow = q.receiveShadow = true; q.computeBoundingSphere(); return q; }); G.add(...parts);
  const ys = []; for (let y = Math.ceil(from / 21) * 21 + 9; y < top; y += 21) if (!solid(y, y)) ys.push(y); const cg = s.group.children.find(m => m.userData.dir)?.geometry, crowns = cg ? new THREE.InstancedMesh(cg, metals.wheel, Math.max(1, ys.length)) : null; if (crowns){ crowns.frustumCulled = false; G.add(crowns); }
  G.add(cage(metals, from, top, solid));
  const b = W.map(w => [w.y - w.h / 2 - 9, w.y + w.h / 2 + 10]).sort((a, b) => b[0] - a[0]), gaps = []; for (let i = 0; i + 1 < b.length; i++) gaps.push([b[i + 1][1], b[i][0]]); const wh = wheels(metals, gaps.filter(g => g[1] - g[0] > 16 && g[1] > from && g[0] < to), omit); G.add(wh.group);
  return { group: G, drums, wheels: wh, update(beats){ wh.update(beats); for (const k in drums) drums[k].update(beats); if (crowns){ const q = tick(beats) / SPINE.TEETH * TAU; ys.forEach((y, i) => crowns.setMatrixAt(i, T4(0, y, 0, 0, (i % 2 ? -1 : 1) * q, 0))); crowns.instanceMatrix.needsUpdate = true; } } };
}
