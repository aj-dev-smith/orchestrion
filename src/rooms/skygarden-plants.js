import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { HOUSE } from './skygarden-score.js';
import { leaves, flowers, blossomGeometry } from './skygarden-vine.js';
import { RAINS } from './skygarden-rain.js';
/* ============================================================
   THE PLANTING: a gallery of slender iron round the back of the house with wisteria hanging in it, palms and
   broad leaves and ferns under it, and a bed of flowers round the foot of every machine. A bed is shut until
   its machine first plays; then it opens, and lifts to every strike.
   ============================================================ */
const TAU = Math.PI * 2;
export const GALLERY = { r: 78, y: 17.5, a0: Math.PI * .90, a1: Math.PI * 2.10, n: 22 };
export const MAX_BED = 700;
const GREEN = [[.035, .135, .045], [.065, .20, .055], [.030, .115, .070], [.10, .22, .045], [.05, .16, .09]];

export function makePlants(floor, shared, ironM, brassM){
  const group = new THREE.Group(); group.name = 'plants'; const R = rng(1891), G = GALLERY, C = HOUSE;
  // the gallery: columns with leaf-curl brackets, a walk, a rail of loops
  const ig = [], bg = [], P = (a, r, y) => new THREE.Vector3(C.x + Math.cos(a) * r, y, C.z + Math.sin(a) * r);
  const tube = (pts, r, l, n = 20, s = 7) => l.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, s));
  const col = new THREE.LatheGeometry([[1.0, 0], [1.0, .35], [.62, .7], [.42, 1.6], [.30, 3.2], [.26, 10], [.40, 10.4], [.26, 10.8], [.24, 14.5], [.5, 15.6], [.95, 16.4], [.95, 16.7]].map(p => new THREE.Vector2(...p)), 14), top = G.y, da = (G.a1 - G.a0) / G.n;
  for (let i = 0; i <= G.n; i++){ const a = G.a0 + da * i, p = P(a, G.r, floor); ig.push(col.clone().scale(1, (top - .6 - floor) / 16.7, 1).translate(p.x, floor, p.z));
    for (const k of [-1, 1]){ if ((i === 0 && k < 0) || (i === G.n && k > 0)) continue; const f = (u, y) => P(a + k * da * u, G.r, y);
      tube([f(.01, top - 8), f(.05, top - 5), f(.20, top - 2.2), f(.47, top - .9)], .16, ig, 18); tube([f(.12, top - 3.3), f(.26, top - 4.0), f(.33, top - 3.0), f(.25, top - 2.3), f(.20, top - 3.0), f(.25, top - 3.3)], .085, ig, 22); } }
  const arc = (r, y, t, l, n = 120) => tube(Array.from({ length: 41 }, (_, i) => P(G.a0 + (G.a1 - G.a0) * i / 40, r, y)), t, l, n, 6);
  { const w = [], ix = [], n = 120; for (let i = 0; i <= n; i++) for (const [r, y] of [[G.r - 1.3, top], [G.r + 1.6, top], [G.r + 1.6, top - .35], [G.r - 1.3, top - .35], [G.r - 1.3, top]]){ const p = P(G.a0 + (G.a1 - G.a0) * i / n, r, y); w.push(p.x, p.y, p.z); } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++){ const a = i * 5 + j; ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); ig.push(q); }
  arc(G.r - 1.3, top + 1.6, .09, bg); arc(G.r - 1.3, top - .2, .12, bg);
  { const pts = [], n = G.n * 26; for (let i = 0; i <= n; i++){ const f = i / n, q = f * G.n * 13 * Math.PI; pts.push(P(G.a0 + (G.a1 - G.a0) * f, G.r - 1.3, top + .8 + .72 * Math.sin(q))); } tube(pts, .05, ig, n * 2, 5); }
  const strip = l => mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
  const mk = (l, m, name) => { const x = new THREE.Mesh(strip(l), m); x.userData.boxes = []; x.name = name; group.add(x); }; mk(ig, ironM, 'gallery'); mk(bg, brassM, 'gallery-brass');

  // planting. Every frond, blade and petal is one of two instanced meshes
  const lf = leaves(shared, 13000, 'planting'), fl = flowers(shared, 3600, 'wisteria', null, blossomGeometry(5, 1, 3, 2, 0));
  const g3 = (k = R()) => { const a = GREEN[Math.floor(k * GREEN.length) % GREEN.length], q = .8 + .5 * R(); return [a[0] * q, a[1] * q, a[2] * q]; };
  /* a frond: a rib that arcs over, leaflets either side (each its own blade) */
  const frond = (x, y, z, a, len, rise, n, c, w = .16) => { const cx = Math.cos(a), cz = Math.sin(a); let px = 0, py = 0, f = rise; for (let i = 0; i < n; i++){ const u = i / n, st = len / n; px += Math.cos(f) * st; py += Math.sin(f) * st; f -= 1.75 / n * (.4 + u * 1.3); const l = len * .34 * Math.pow(Math.sin(Math.PI * (.12 + .86 * u)), .8); for (const k of [-1, 1]){ const dx = cx * .55 - cz * k * .85, dz = cz * .55 + cx * k * .85; lf.add(x + cx * px, y + py, z + cz * px, l, dx, Math.sin(f) * .4 - .05, dz, 0, ...c, .55, w, 2, k * .3); } } };
  const blade = (x, y, z, a, s, el, c, w = .30, dr = .8) => lf.add(x, y, z, s, Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el), 0, ...c, dr, w, 2);
  lf.begin(); fl.begin(); const at = (a, r) => [C.x + Math.cos(a) * r, C.z + Math.sin(a) * r];
  // clumps round the back wall, thinner toward the front
  const spots = []; for (let i = 0; i < 50; i++){ const a = Math.PI * (.82 + 1.36 * (i + .5) / 50) + (R() - .5) * .03, r = 73.5 + 5 * R(); const [x, z] = at(a, r); spots.push([x, z, a, i]); }
  for (let i = 0; i < 17; i++){ const a = Math.PI * (1.04 + .92 * (i + .5) / 17), r = 30 + 26 * ((i * 7) % 5) / 4 + 3 * R(), [x, z] = at(a, r); spots.push([x, z, a, i * 3 + (i % 2)]); }     // (the garden behind the orchestra)
  for (const [x, z, a, i] of spots){ const kind = i % 5, c = g3();
    if (kind === 0 || kind === 3){ const n = 7; for (let k = 0; k < n; k++) frond(x, floor + .3, z, k / n * TAU + R(), 6 + 4.5 * R(), 1.05 + .35 * R(), 13, c, .13); }
    else if (kind === 1){ const h = 9 + 9 * R(), n = 9; for (let k = 0; k < n; k++) frond(x + .5 * Math.sin(h), floor + h, z, k / n * TAU + R() * .5, 7.5 + 2 * R(), .75 + .5 * R(), 14, c, .12); for (let k = 0; k < 14; k++) blade(x + .5 * Math.sin(h) * k / 14, floor + h * k / 14, z, k * 2.4, 1.0, 1.0, [.10, .085, .045], .5, .1); }
    else if (kind === 2){ for (let k = 0; k < 9; k++) blade(x + R() - .5, floor + .4 + k * .55, z + R() - .5, k * 2.4 + R(), 6.5 + 4 * R(), .75 + .4 * R(), c, .20, 1.0); }
    else { for (let k = 0; k < 16; k++) blade(x + 2 * (R() - .5), floor + .3, z + 2 * (R() - .5), R() * TAU, 3.0 + 2.5 * R(), .5 + .7 * R(), c, .34, .9); }
    for (let k = 0; k < 7; k++){ const [q, w] = at(a + (R() - .5) * .09, Math.hypot(x - C.x, z - C.z) - 2.4 + 2.4 * (R() - .5)); blade(q, floor, w, R() * TAU, 1.5 + 1.3 * R(), .6 + .6 * R(), g3(), .30, .8); }
  }
  // wisteria from the gallery's edge: racemes, long in the middle of each bay
  const WIS = [[.30, .17, .70], [.46, .27, .84], [.70, .52, .90], [.86, .60, .66]];
  for (let i = 0; i < G.n; i++) for (let k = 0; k < 6; k++){ const u = (k + .5 + (R() - .5) * .5) / 6, a = G.a0 + da * (i + u), r = G.r - 1.2 + (R() - .5) * 1.2, L = 2.4 + 5.2 * Math.sin(Math.PI * u) * (.55 + .6 * R()), [x, z] = at(a, r), c = WIS[Math.floor(R() * 4)], n = Math.round(L * 3.0);
    for (let j = 0; j < n; j++){ const f = j / n, q = j * 2.4, w = .55 * (1 - f) + .1, k2 = 1 - .35 * f; fl.add(x + Math.cos(q) * w, top - .4 - f * L, z + Math.sin(q) * w, .62 * (1 - .55 * f), Math.cos(q), -.25, Math.sin(q), -99, c[0] * k2, c[1] * k2, c[2] * (1 - .1 * f), 1); }
    for (let j = 0; j < 7; j++) lf.add(x + (R() - .5) * 1.6, top + .1 - R() * .9, z + (R() - .5) * 1.6, 1.5 + R(), Math.cos(j * 2.1), -.2, Math.sin(j * 2.1), 0, ...g3(.3 * R()), 1.0, .28, 2); }
  // the foot of the spine, and moss-green tufts at the rain stems
  for (let k = 0; k < 90; k++){ const a = R() * TAU, r = 8.5 + 4.5 * R(); blade(Math.cos(a) * r, floor, C.z + Math.sin(a) * r, R() * TAU, 2.2 + 3 * R(), .6 + .7 * R(), g3(), .28, .9); }
  for (const s of [-1, 1]) for (let k = 0; k < 26; k++){ const a = R() * TAU, r = 1.0 + .9 * R(); blade(s * RAINS.x + Math.cos(a) * r, floor, RAINS.z - 2.6 + Math.sin(a) * r * .6 - .5, a + (R() - .5), 1.2 + 1.4 * R(), .7 + .6 * R(), g3(), .26, .8); }
  const nl = lf.end(); fl.end(); group.add(lf.m, fl.m); void nl;

  // the beds: filled in place()
  const uPulse = { value: new Float32Array(24) }, bed = flowers(shared, MAX_BED, 'beds', uPulse, blossomGeometry(6, 2, 4, 2, 5)), green = leaves(shared, MAX_BED * 5, 'bed-leaves'); group.add(bed.m, green.m); let live = [];
  return { group, leaves: lf, wisteria: fl, bed, green,
    /** list: { x, z, yaw, hw, hd, first, pulse, r, g, b }; blocked(x, z) → true where nothing may grow */
    place(list, blocked){ live = list.slice(0, 24); bed.begin(); green.begin(); live.forEach((a, i) => { const Q = rng(31 + i * 17), c = Math.cos(a.yaw), s = Math.sin(a.yaw), per = 4 * (a.hw + a.hd), n = Math.min(40, Math.round(per / 1.25)); let d = 0;
        for (let k = 0; k < n; k++){ d = (k + .2 + .6 * Q()) / n * per; let q = d, u, v, nu = 0, nv = 0; const W = 2 * a.hw, H = 2 * a.hd; if (q < W){ u = q - a.hw; v = a.hd; nv = 1; } else if ((q -= W) < H){ u = a.hw; v = a.hd - q; nu = 1; } else if ((q -= H) < W){ u = a.hw - q; v = -a.hd; nv = -1; } else { q -= W; u = -a.hw; v = q - a.hd; nu = -1; }
          const o = .55 + .55 * Q(); u += nu * o; v += nv * o; const x = a.x + c * u + s * v, z = a.z - s * u + c * v; if (blocked(x, z)) continue;
          const ox = c * nu + s * nv, oz = -s * nu + c * nv; for (let j = 0; j < 3; j++) green.add(x, floor, z, .75 + .7 * Q(), ox * .6 + Q() - .5, .5 + .7 * Q(), oz * .6 + Q() - .5, 0, ...GREEN[j], .7, .30, 2);
          // …and over the pad's edge: leaves that lie on it, and taller ones before it (a machine's own plain base is behind them)
          if (a.h < 1.2){ const e = (.2 + .75 * Q()) + o; for (let j = 0; j < 3; j++){ const f = Q() - .5; green.add(x - ox * e - oz * f, floor + a.h * .98, z - oz * e + ox * f, .8 + .7 * Q(), -ox * .55 + (Q() - .5) * 1.2, .22 + .45 * Q(), -oz * .55 + (Q() - .5) * 1.2, 0, ...GREEN[(j + k) % 5], .6, .32, 2); }
            if (k % 2) green.add(x, floor, z, 1.5 + .9 * Q(), ox * .3 + (Q() - .5) * .7, 1.1, oz * .3 + (Q() - .5) * .7, 0, ...GREEN[k % 5], .8, .2, 2); }
          if (k % 3 === 2) continue; const w = .35 + .5 * Q(), m = Q() < .3 ? .75 : .2; bed.add(x, floor + .22 + .5 * Q(), z, .38 + .34 * Q(), ox * .5 + .4 * (Q() - .5), 1, oz * .5 + .4 * (Q() - .5), a.first + .5 * Q(), w * a.r * (1 - m) + .8 * m, w * a.g * (1 - m) + .66 * m, w * a.b * (1 - m) + .55 * m, 1.2, i); } }); bed.end(); green.end(); },
    update(t, S){ const o = S.out(t), x = t < 0 ? -9 : S.tau(t); bed.u.uOut.value = o; bed.u.uTau.value = x; fl.u.uTau.value = 0; for (let i = 0; i < 24; i++) uPulse.value[i] = live[i] ? live[i].pulse.at(t) : 0; } };
}
