/* THE CROWN: an iron arch round the top of the ball with four steam rams and the great drop hammer, the Maul, all
   pointing at its heart. Each die meets the metal on its beat (furnace-score.js gap()); the die itself takes the heat.
   Under the ball: the cradle, eight driven rollers in an iron cup over the well, turning it between blows. */
import * as THREE from 'three';
import { Bag, slab, bar, rod, truss, forgeMat, at, F } from './furnace-light.js';
import { SUN, CROWN, TILT, HAMMERS, MAUL } from './furnace-score.js';
export const CROWN_R = 84;
const sector = (r0, r1, a0, a1, n = 60) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; i ? s.lineTo(Math.cos(a) * r1, Math.sin(a) * r1) : s.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); } for (let i = n; i >= 0; i--){ const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); } s.closePath(); return s; };
export function makeHammers(U){
  const group = new THREE.Group(); group.name = 'furnace:crown'; const iron = forgeMat(U, { col: [.075, .072, .078], rg: .26, f0: .36, rust: .45, scale: .22, plates: 5.2 }), dark = forgeMat(U, { col: [.045, .044, .05], rg: .34, f0: .28, rust: .7, scale: .3 }), steel = forgeMat(U, { col: [.12, .12, .13], rg: .12, f0: .62, rust: .05, scale: .5 }), brass = forgeMat(U, { col: [.20, .105, .032], rg: .18, f0: .75, rust: .1, scale: .5 });
  const crown = new THREE.Group(); crown.position.set(SUN.x, SUN.y, SUN.z); crown.rotation.x = TILT; group.add(crown);
  const mesh = (bag, m, to = group) => { const o = new THREE.Mesh(bag.geo(), m); to.add(o); return o; }, TAU = Math.PI * 2;

  // the arch: two webs with lightening holes between broad flanges
  const A = new Bag(), D = new Bag(), a0 = -.12, a1 = Math.PI + .12, R0 = CROWN_R - 7, R1 = CROWN_R + 7;
  for (const z of [-7, 6]){ const s = sector(R0, R1, a0, a1); for (let k = 0; k < 40; k++){ const a = a0 + (a1 - a0) * (k + .5) / 40; if (CROWN.some(c => Math.abs(c - a) < .11)) continue; const h = new THREE.Path(); h.absellipse(Math.cos(a) * CROWN_R, Math.sin(a) * CROWN_R, 3.6, 2.1, 0, TAU, true, a); s.holes.push(h); } A.add(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 10 }), at(0, 0, z)); }
  for (const [r, w] of [[R0 - .6, 1.2], [R1 - .6, 1.2]]) A.add(new THREE.ExtrudeGeometry(sector(r, r + w, a0, a1, 90), { depth: 17, bevelEnabled: false }), at(0, 0, -8.5));
  const bolt = new THREE.SphereGeometry(.42, 6, 4), nut = new THREE.CylinderGeometry(.6, .6, .7, 6);
  for (let k = 0; k <= 150; k++){ const a = a0 + (a1 - a0) * k / 150; for (const r of [R0 + 1.2, R1 - 1.4]) D.add(bolt, at(Math.cos(a) * r, Math.sin(a) * r, 7.1)); }

  // what stands still at each hammer: the cylinder and its gear, the guides; local +y = outward from the ball's heart
  const local = h => at(0, 0, 0, 0, 0, CROWN[h] - Math.PI / 2), put = (bag, sub, m) => { for (const g of sub.g) { g.applyMatrix4(m); bag.g.push(g); } sub.g = []; };
  const S = new Bag(), B = new Bag();
  for (let h = 0; h < HAMMERS; h++){ const big = h === MAUL ? 1.18 : 1, a = new Bag(), d = new Bag(), s = new Bag(), b = new Bag(), m = local(h), cyl = (bag, r, y0, y1, r2 = r, n = 36) => bag.add(new THREE.CylinderGeometry(r2 * big, r * big, y1 - y0, n), at(0, (y0 + y1) / 2, 0));
    cyl(a, 7.2, 80, 112); for (const y of [80.6, 91, 101, 111.6]) cyl(d, 8.3, y - .8, y + .8); cyl(d, 4.6, 76.5, 80, 6.4); cyl(d, 5, 112, 116, 3); cyl(b, 7.35, 84.6, 85.6); cyl(b, 7.35, 106, 107);
    for (const y of [80.6, 111.6]) for (let k = 0; k < 16; k++) d.add(nut, at(Math.cos(k / 16 * TAU) * 7.8 * big, y + 1.1, Math.sin(k / 16 * TAU) * 7.8 * big));
    a.add(slab(5, 22, 5, .5), at(0, 96, 9.4 * big)); rod(s, [0, 78, 10.4 * big], [0, 88, 10.4 * big], .45); for (const y of [88, 104]) rod(d, [0, y, 6], [0, y, 10], 1.6, 14);
    rod(d, [5.4 * big, 114, 0], [16, 128, -9], 1.7, 16); rod(d, [16, 128, -9], [16, 150, -26], 1.7, 16);      // (the exhaust, away into the dark)
    for (const x of [-1, 1]){ truss(a, [x * 14 * big, 41, 0], [x * 14 * big, 82, 0], 2.6, .3); s.add(slab(1.1, 42, 2.2, .15), at(x * 12.2 * big, 61, 0)); d.add(slab(5, 3, 15, .4), at(x * 14 * big, 79, 0)); }
    d.add(slab(32 * big, 2.2, 3, .3), at(0, 80, -4)); d.add(slab(32 * big, 2.2, 3, .3), at(0, 80, 4));
    // a gallery round the cylinder, with a rail: men work here
    for (const y of [90, 105]){ d.add(new THREE.RingGeometry(8.4 * big, 12.4 * big, 40).rotateX(-Math.PI / 2), at(0, y, 0)); d.add(new THREE.CylinderGeometry(12.4 * big, 12.4 * big, .3, 40, 1, true), at(0, y, 0)); for (const r of [1, 1.7]) d.add(new THREE.TorusGeometry(12.3 * big, .07, 4, 48).rotateX(Math.PI / 2), at(0, y + r, 0)); for (let k = 0; k < 20; k++) bar(d, [Math.cos(k / 20 * TAU) * 12.3 * big, y, Math.sin(k / 20 * TAU) * 12.3 * big], [Math.cos(k / 20 * TAU) * 12.3 * big, y + 1.7, Math.sin(k / 20 * TAU) * 12.3 * big], .1); }
    put(A, a, m); put(D, d, m); put(S, s, m); put(B, b, m); }
  mesh(A, iron, crown); mesh(D, dark, crown); mesh(S, steel, crown); mesh(B, brass, crown);

  // what moves: die, head, crosshead, rod (face at y = 0)
  const rams = []; for (let h = 0; h < HAMMERS; h++){ const k = h === MAUL ? 1.18 : 1, g = new THREE.Group(), hot = { value: 0 }, m = forgeMat(U, { col: [.085, .08, .084], rg: .24, f0: .4, rust: .35, scale: .3, hot }), H = new Bag(), hf = (x, y) => y < 3.4 * k ? 1 - y / (3.6 * k) : 0;
    const face = new THREE.CylinderGeometry(8.2 * k, 7.2 * k, 3.2 * k, 8, 1).rotateY(Math.PI / 8); H.add(face, at(0, 1.6 * k, 0), hf);
    H.add(slab(18 * k, 9 * k, 15 * k, .9), at(0, 7.4 * k, 0), 0); H.add(slab(19.4 * k, 1.5, 16.4 * k, .25), at(0, 5.4 * k, 0), 0); H.add(slab(19.4 * k, 1.5, 16.4 * k, .25), at(0, 9.8 * k, 0), 0); H.add(slab(12 * k, 3.4, 10 * k, .7), at(0, 13.2 * k, 0), 0);
    for (const x of [-1, 1]) H.add(slab(3.4, 5.4, 4.6, .4), at(x * 10.6 * k, 7.4 * k, 0), 0);                                                               // (shoes on the guides)
    for (let i = 0; i < 6; i++) for (const y of [5.4, 9.8]) H.add(bolt, at((i - 2.5) * 3 * k, y * k, 8.3 * k), 0);
    const rail = (x0, z0, x1, z1, y) => { for (const r of [.9, 1.6]) bar(H, [x0, y + r, z0], [x1, y + r, z1], .09, .09, 0); for (let i = 0; i <= 6; i++) bar(H, [x0 + (x1 - x0) * i / 6, y, z0 + (z1 - z0) * i / 6], [x0 + (x1 - x0) * i / 6, y + 1.6, z0 + (z1 - z0) * i / 6], .1, .1, 0); };
    rail(-8.6 * k, 7.2 * k, 8.6 * k, 7.2 * k, 11.9 * k); for (const x of [6.4]) { for (const s of [-.4, .4]) bar(H, [x + s, 2.4, 8.7 * k], [x + s, 13, 8.7 * k], .1, .1, 0); for (let i = 0; i < 20; i++) bar(H, [x - .4, 2.6 + i * .52, 8.7 * k], [x + .4, 2.6 + i * .52, 8.7 * k], .07, .07, 0); }
    g.add(new THREE.Mesh(H.geo(), m)); const R = new Bag(); rod(R, [0, 14 * k, 0], [0, 54, 0], 2.7 * k, 28); g.add(new THREE.Mesh(R.geo(), steel)); const C = new Bag(); C.add(new THREE.CylinderGeometry(4.2 * k, 4.6 * k, 2.4, 28), at(0, 15.6 * k, 0)); g.add(new THREE.Mesh(C.geo(), brass));
    g.rotation.z = CROWN[h] - Math.PI / 2; crown.add(g); rams.push({ g, hot, x: Math.cos(CROWN[h]), y: Math.sin(CROWN[h]) }); }

  // the legs of the arch, and the cradle over the well
  const L = new Bag(), LD = new Bag(), legZ = SUN.z, foot = SUN.y - 8;
  for (const x of [-1, 1]){ for (const [dx, dz] of [[-6, -7], [6, -7], [-6, 7], [6, 7]]) L.add(slab(2.6, foot - F, 2.6, .3), at(x * CROWN_R + dx, (foot + F) / 2, legZ + dz)); const n = 6; for (let k = 0; k <= n; k++){ const y = F + 2 + (foot - F - 4) * k / n; LD.add(slab(15, 1.6, 17, .2), at(x * CROWN_R, y, legZ)); if (k < n){ const y1 = F + 2 + (foot - F - 4) * (k + 1) / n; for (const dz of [-7, 7]){ bar(LD, [x * CROWN_R - 6, y, legZ + dz], [x * CROWN_R + 6, y1, legZ + dz], .8); bar(LD, [x * CROWN_R + 6, y, legZ + dz], [x * CROWN_R - 6, y1, legZ + dz], .8); } } }
    L.add(slab(22, 7, 24, 1), at(x * CROWN_R, F + 2.5, legZ)); L.add(slab(18, 8, 20, 1), at(x * CROWN_R, foot + 1, legZ)); }
  const pol = 131 * Math.PI / 180, cr = Math.sin(pol), cy = Math.cos(pol), rr = 3.1, rc = SUN.R + rr, roll = [];
  const cup = r => new THREE.TorusGeometry(r, 1.5, 10, 72).rotateX(Math.PI / 2); L.add(cup(rc * cr + 5.5), at(SUN.x, SUN.y + rc * cy - 4.5, SUN.z)); L.add(cup(24), at(SUN.x, 12, SUN.z)); L.add(cup(22), at(SUN.x, -14, SUN.z));
  const rg = new Bag(); rg.add(new THREE.CylinderGeometry(rr, rr, 6.4, 24).rotateZ(Math.PI / 2)); for (let k = 0; k < 8; k++) rg.add(new THREE.BoxGeometry(6.6, .5, .7), at(0, Math.cos(k / 8 * TAU) * rr, Math.sin(k / 8 * TAU) * rr, -k / 8 * TAU)); const rgeo = rg.geo();
  for (let k = 0; k < 8; k++){ const a = (k + .5) / 8 * TAU, x = Math.sin(a), z = Math.cos(a), P = new THREE.Vector3(SUN.x + x * rc * cr, SUN.y + rc * cy, SUN.z + z * rc * cr), o = new THREE.Group(); o.position.copy(P); o.rotation.y = a; const m = new THREE.Mesh(rgeo, steel); o.add(m); group.add(o); roll.push(m);
    const p = (r, y) => [SUN.x + x * r, y, SUN.z + z * r]; for (const s of [-1, 1]){ const q = new THREE.Matrix4().makeRotationY(a).setPosition(P.x, P.y - 1.6, P.z); L.add(slab(1.3, 5.4, 6, .25).translate(s * 4.4, -1, 1.4), q); }
    bar(L, p(rc * cr + 5, SUN.y + rc * cy - 4), p(24, 12), 2.4, 3.4); bar(L, p(24, 12), p(22, -14), 2.4, 3.4); bar(L, p(22, -14), p(33, -46), 2.4, 3.4); }
  mesh(L, iron); mesh(LD, dark);
  bolt.dispose(); nut.dispose(); group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { group, crown, rams, update(G, t){ const u = G.wrap(t); for (let h = 0; h < HAMMERS; h++){ const r = rams[h], d = SUN.R + G.gap(h, t) ; r.g.position.set(r.x * d, r.y * d, 0); let e = 0; for (let i = G.all.length - 1; i >= 0; i--){ const b = G.all[i]; if (b.h === h && b.t <= u){ e = b.f * Math.exp(-(u - b.t) / 2.6); break; } } r.hot.value = (.12 + .72 * e) * Math.min(1, .25 + 1.1 * U.uHeat.value); }
    const w = G.turned(t) * SUN.R / rr; for (const m of roll) m.rotation.x = w % TAU; } };
}
