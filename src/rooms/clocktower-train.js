import * as THREE from 'three';
import { makeSpine, SPINE } from '../album/spine.js';
import { TRAIN, MODULE } from './clocktower-score.js';
import { litMat } from './clocktower-light.js';
import { merge, ext, annulus, quadShape, flat } from './clocktower-dial.js';
import { instanced, trs } from './common.js';
/* ============================================================
   THE MOVEMENT: ten wheels as big as houses in two trains either side of the dial, the escapement at the top of the
   right-hand one, the spine with its winding key and a stair round it, the great pendulum, the drive weights.
   All of it only moves as clocktower-score.js says.
   ============================================================ */
const TAU = Math.PI * 2;
const BIG = TRAIN.map((w, k) => k).sort((a, b) => TRAIN[b].R - TRAIN[a].R).slice(0, 4);                 // (the four whose shadows reach the floor)
export const DRAWN = 4.6;                                                     // a wheel out of mesh stands this far forward on its arbor
export const KEY = { x: 40, y: 45, z: -42 }, SPINE_AT = [40, -56], PIVOT = { x: 0, y: 112, z: -62 };

/* a wheel: bevelled rim with cycloidal teeth, curved crossings, a hub, a ring of light let into the rim */
function wheelGeometry(w, k){
  const { N, R, arms } = w, th = R > 15 ? 2.0 : 1.5, L = [], a = TAU / N, add = MODULE * .92, ded = MODULE * 1.12, s = new THREE.Shape();
  for (let i = 0; i < N; i++) for (const [u, r] of [[-.5, R - ded], [-.29, R - ded], [-.245, R - .05], [-.17, R + add * .62], [-.07, R + add], [.07, R + add], [.17, R + add * .62], [.245, R - .05], [.29, R - ded]]){ const x = Math.cos((i + u) * a) * r, y = Math.sin((i + u) * a) * r; i || u > -.5 ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); const inner = R * .84, hole = new THREE.Path(); hole.absarc(0, 0, inner, 0, TAU, true); s.holes.push(hole); L.push(ext(s, th, .13, 0, 48));
  L.push(ext(annulus(inner - .25, inner + R * .035), th + .5, .16, 0, 72));                                    // the inner bead
  for (let i = 0; i < arms; i++){ const c = i / arms * TAU, h0 = R * .14, h1 = inner + .2, w0 = R * .068, w1 = R * .040, bow = R * .085, sh = new THREE.Shape(), n = 12, side = q => Array.from({ length: n + 1 }, (_, j) => { const t = j / n, r = h0 + (h1 - h0) * t, o = Math.sin(t * Math.PI) * bow, ww = (w0 + (w1 - w0) * Math.sin(t * Math.PI * .5)) * (1 + .9 * Math.max(0, t - .82) / .18); return [r, o + q * ww]; });
    const A = side(1), B = side(-1).reverse(); [...A, ...B].forEach(([x, y], j) => j ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath(); L.push(ext(sh, th * .72, .16).rotateZ(c)); }
  const hr = R * .185; L.push(new THREE.CylinderGeometry(hr, hr * 1.06, th + 1.2, 48).rotateX(Math.PI / 2), new THREE.CylinderGeometry(hr * .55, hr * .62, th + 2.6, 32).rotateX(Math.PI / 2), new THREE.TorusGeometry(hr * .8, hr * .08, 10, 40).translate(0, 0, th / 2 + .6));
  for (let i = 0; i < arms; i++){ const c = (i + .5) / arms * TAU; L.push(new THREE.CylinderGeometry(hr * .10, hr * .10, .4, 14).rotateX(Math.PI / 2).translate(Math.cos(c) * hr * .8, Math.sin(c) * hr * .8, th / 2 + .75)); }
  const body = merge(L), lit = ext(annulus(R * .905, R * .905 + Math.max(.14, R * .012)), th + .12, .02, 0, 96), li = flat(lit), n0 = body.attributes.position.count, n1 = li.attributes.position.count;
  const g0 = new Float32Array(n0 * 2), g1 = new Float32Array(n1 * 2); for (let i = 0; i < n0; i++) g0[2 * i] = k; for (let i = 0; i < n1; i++){ g1[2 * i] = k; g1[2 * i + 1] = 1; }
  body.setAttribute('aGlow', new THREE.BufferAttribute(g0, 2)); li.setAttribute('aGlow', new THREE.BufferAttribute(g1, 2));
  return merge([body, li]);
}
function escapeGeometry(){                                                   // 16 pointed teeth: one a tick, on the first wheel's arbor, leaning the way they push
  const s = new THREE.Shape(), n = 16, R = 9.2, r = 7.0; for (let i = 0; i < n; i++){ const a = i / n * TAU, b = TAU / n; const P = [[0, r], [.10, R], [.17, R], [.42, r + .15]]; P.forEach(([u, q], j) => { const x = Math.cos(a + u * b) * q, y = Math.sin(a + u * b) * q; i || j ? s.lineTo(x, y) : s.moveTo(x, y); }); }
  s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, 5.9, 0, TAU, true); s.holes.push(h); const L = [ext(s, .8, .1, 0, 40)]; for (let i = 0; i < 5; i++) L.push(ext(quadShape([[-.32, 0], [.32, 0], [.24, 6.1], [-.24, 6.1]]), .6, .08).rotateZ(i / 5 * TAU)); L.push(new THREE.CylinderGeometry(1.3, 1.3, 1.2, 28).rotateX(Math.PI / 2)); return merge(L);
}
/* the anchor stands so that the lines from its pivot to the two pallets touch the wheel's tooth circle, three and a half teeth apart: as one
   pallet goes in between two teeth the other comes out */
const PITCH = TAU / 16, HALF = 3.5 * PITCH / 2, ESC_R = 9.2, UP = ESC_R / Math.cos(HALF);
const ESC_OFF = Math.PI / 2 + HALF - .40 * PITCH;                            // (a tooth rests against the entry pallet)
function palletGeometry(){ const px = ESC_R * Math.sin(HALF), py = ESC_R * Math.cos(HALF) - UP, X = k => v => k * v; return merge([-1, 1].map(k => { const x = X(k); return ext(quadShape([[x(px + .56), py - .42], [x(px + 1.05), py + .60], [x(px + .10), py + 1.1], [x(px - .62), py + .16]]), 1.7, .17); })); }   // two rubies
function anchorGeometry(){
  const px = ESC_R * Math.sin(HALF), py = ESC_R * Math.cos(HALF) - UP, q = [];
  for (const k of [-1, 1]){ const s = new THREE.Shape(), X = v => k * v; s.moveTo(X(.3), .95); s.quadraticCurveTo(X(px + 1.4), 1.5, X(px + 1.15), py + .7); s.lineTo(X(px + .42), py - .25); s.lineTo(X(px - .50), py + .30); s.lineTo(X(px + .1), py + 1.3); s.quadraticCurveTo(X(px - .5), -.1, X(.3), -.75); s.closePath(); q.push(ext(s, 1.1, .12, 0, 24)); }
  q.push(new THREE.CylinderGeometry(1.35, 1.35, 1.9, 32).rotateX(Math.PI / 2), new THREE.TorusGeometry(1.0, .16, 10, 32).translate(0, 0, .95)); return merge(q);
}
/** the key: two flat leaves, each pierced with a drop, on a square shaft that goes into the spine. A clock key and nothing else */
const LEAF = [[.9, 1.6], [3.2, 2.0, 3.6, 7.6, 8.2, 8.6], [11.6, 9.3, 14.4, 6.0, 14.4, 0], [14.4, -6.0, 11.6, -9.3, 8.2, -8.6], [3.6, -7.6, 3.2, -2.0, .9, -1.6]];
const DROP = [[5.0, 0], [6.6, .8, 7.0, 3.7, 9.2, 3.7], [10.9, 3.7, 11.6, 1.9, 11.6, 0], [11.6, -1.9, 10.9, -3.7, 9.2, -3.7], [7.0, -3.7, 6.6, -.8, 5.0, 0]];
const trace = (s, P) => { s.moveTo(...P[0]); for (const c of P.slice(1)) s.bezierCurveTo(...c); s.closePath?.(); return s; };
const SHAFT = 11.2;                                                          // from the leaves back to the keyhole
function keyGeometry(){
  const wing = trace(new THREE.Shape(), LEAF); wing.holes.push(trace(new THREE.Path(), DROP)); const L = [];
  for (const a of [0, Math.PI]) L.push(ext(wing, .95, .26, 0, 40).rotateZ(a));
  L.push(new THREE.CylinderGeometry(1.75, 1.75, 1.9, 48).rotateX(Math.PI / 2), new THREE.SphereGeometry(1.1, 32, 16).scale(1, 1, .55).translate(0, 0, 1.0));
  L.push(new THREE.CylinderGeometry(1.45, 1.75, 1.6, 40).rotateX(Math.PI / 2).translate(0, 0, -1.7), new THREE.TorusGeometry(1.5, .28, 12, 40).translate(0, 0, -2.6));
  L.push(new THREE.BoxGeometry(1.7, 1.7, SHAFT - 2.6).translate(0, 0, -2.6 - (SHAFT - 2.6) / 2));                             // the square
  return merge(L);
}
/** blued steel let into it: a bead round each piercing, a second one following the leaf's edge, collars on the square */
function keyTrim(){ const L = []; class Bead extends THREE.Curve { constructor(p, k, at, z, s){ super(); Object.assign(this, { p, k, at, z, s }); } getPoint(t, o = new THREE.Vector3()){ const q = this.p.getPoint(t % 1); return o.set(this.s * (this.at + (q.x - this.at) * this.k), this.s * q.y * this.k, this.z); } }
  const d = trace(new THREE.Path(), DROP), e = trace(new THREE.Path(), LEAF); for (const s of [-1, 1]) for (const z of [-.5, .5]){ L.push(new THREE.TubeGeometry(new Bead(d, 1.06, 8.8, z, s), 64, .22, 6, true), new THREE.TubeGeometry(new Bead(e, .84, 8.6, z, s), 80, .13, 6, true)); }
  for (const z of [-3.6, -6.4]) L.push(new THREE.BoxGeometry(2.1, 2.1, .5).translate(0, 0, z)); return merge(L); }
/** the keyhole plate, screwed to the spine: a disc with the hole through it */
function plateGeometry(){ const L = [ext(annulus(1.45, 5.2), .8, .16, 0, 64), new THREE.TorusGeometry(4.9, .32, 12, 72).translate(0, 0, .35), new THREE.TorusGeometry(1.6, .26, 12, 48).translate(0, 0, .45)];
  for (let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAU; L.push(new THREE.SphereGeometry(.42, 14, 8).scale(1, 1, .6).translate(Math.cos(a) * 3.4, Math.sin(a) * 3.4, .5)); } return merge(L); }

export function makeTrain(U, envMap, floor, walls){
  const group = new THREE.Group(); group.name = 'movement';
  const wear = `{ float n = n2(vLP.xy * .35 + vLP.z) * .6 + .4 * n2(vLP.xy * 1.9); diffuseColor.rgb *= .60 + .60 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .19, .17), smoothstep(.70, .92, n2(vLP.xy * .22 + 40.)) * .35); roughnessFactor = clamp(.20 + .42 * n, .1, 1.); }`;
  const brass = litMat(U, { color: 0xc08a42, metalness: .95, roughness: .34, envMap, envMapIntensity: .8 }, { glow: true, detail: wear }), plain = litMat(U, { color: 0xc28e48, metalness: .95, roughness: .32, envMap, envMapIntensity: .95 }, { detail: wear });
  const { iron, blue } = walls.mats, ruby = new THREE.MeshPhysicalMaterial({ color: 0x6a0718, roughness: .05, metalness: 0, ior: 1.77, clearcoat: 1, clearcoatRoughness: .03, envMap, envMapIntensity: 2.4, emissive: 0x9c0a1c, emissiveIntensity: .13 });
  const none = o => { o.userData.boxes = []; return o; }, M = (g, m, name, to = group) => { const o = none(new THREE.Mesh(g, m)); o.name = name; to.add(o); return o; };

  // the wheels
  const wheels = TRAIN.map((w, k) => { const g = new THREE.Group(); g.position.set(w.x, w.y, w.z); M(wheelGeometry(w, k), brass, `wheel ${w.N}`, g); group.add(g); return g; });
  const jewels = TRAIN.map(w => trs(w.x, w.y, w.z + 2.0, 0, 0, 0, w.R * .055 + .28, w.R * .055 + .28, .5)); const jw = none(instanced(new THREE.SphereGeometry(1, 24, 14), ruby, jewels)); jw.name = 'rubies'; jw.frustumCulled = false; group.add(jw);
  // their frames: two iron plates of open work, with the arbors through them, ladders and a gallery a clockmaker could walk
  const F = [], pipe = (a, b, r = .5) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); F.push(new THREE.CylinderGeometry(r, r, l, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)); };
  for (const c of [0, 1]){ const W = TRAIN.filter(w => w.chain === c), z = W[0].z, sx = c ? -1 : 1, xo = sx * 60;
    for (const dz of [-4.4]){ for (const x of [xo, sx * 66]) pipe([x, -75, z + dz], [x, 106, z + dz], 1.0); for (let y = -30; y < 106; y += 9){ pipe([xo, y, z + dz], [sx * 66, y, z + dz], .4); pipe([xo, y, z + dz], [sx * 66, y + 9, z + dz], .28); }
      for (const w of W){ pipe([w.x, w.y, z + dz], [xo, w.y, z + dz], .75); pipe([w.x, w.y, z + dz], [xo, w.y - 7, z + dz], .34); pipe([w.x, w.y, z + dz], [xo, w.y + 7, z + dz], .34); F.push(new THREE.CylinderGeometry(w.R * .11 + .4, w.R * .11 + .4, 1.6, 28).rotateX(Math.PI / 2).translate(w.x, w.y, z + dz), new THREE.CylinderGeometry(w.R * .06 + .2, w.R * .06 + .2, 7, 20).rotateX(Math.PI / 2).translate(w.x, w.y, z - 2)); } } }
  // the beam the pendulum hangs from, and the beams that carry the key's arbor
  for (const y of [112, 116]) pipe([-68, y, PIVOT.z], [68, y, PIVOT.z], .9); for (let i = -8; i < 8; i++) pipe([i * 8.5, i % 2 ? 112 : 116, PIVOT.z], [(i + 1) * 8.5, i % 2 ? 116 : 112, PIVOT.z], .4);
  for (const x of [-60, 60]) pipe([x, 114, PIVOT.z], [x, 114, -92], .8); F.push(new THREE.BoxGeometry(5, 7, 4).translate(0, 112, PIVOT.z)); for (const s of [-1, 1]) pipe([s * 91, 118, -87], [s * 89.2, 118, -76], .55);
  M(merge(F), iron, 'frames');

  // the escapement, in front of the first wheel
  const e0 = TRAIN[0], esc = M(escapeGeometry(), plain, 'escape wheel'); esc.position.set(e0.x, e0.y, e0.z + 4.6);
  const anc = M(anchorGeometry(), plain, 'anchor'); M(palletGeometry(), ruby, 'pallets', anc); anc.position.set(e0.x, e0.y + UP, e0.z + 4.6);

  // THE SPINE, its stair, and THE KEY
  const spine = makeSpine({ envMap, floor: -75, top: 150, brass: plain, iron }); spine.group.position.set(SPINE_AT[0], 0, SPINE_AT[1]); spine.group.traverse(o => { if (o.isMesh) o.userData.boxes = [[SPINE_AT[0] - 8, SPINE_AT[0] + 8, floor, 150, SPINE_AT[1] - 8, SPINE_AT[1] + 8]]; }); group.add(spine.group);
  spine.group.children.filter(o => o.userData.dir).forEach((m, i) => { m.position.y = [18, 62][i]; });
  { const tr = [], post = [], H = [], n = 128, dy = .30, r0 = SPINE.R * 1.22, r1 = 7.2, da = TAU / 26; for (let i = 0; i < n; i++){ const a = i * da + 1.2, y = floor + .2 + i * dy; tr.push(trs(SPINE_AT[0] + Math.cos(a) * (r0 + r1) / 2, y, SPINE_AT[1] + Math.sin(a) * (r0 + r1) / 2, 0, -a, 0)); post.push(trs(SPINE_AT[0] + Math.cos(a) * r1, y + .75, SPINE_AT[1] + Math.sin(a) * r1)); }
    const T = none(instanced(new THREE.BoxGeometry(r1 - r0, .10, 1.25), iron, tr)), Q = none(instanced(new THREE.CylinderGeometry(.045, .045, 1.5, 6), plain, post)); T.name = 'stair'; Q.name = 'stair posts'; group.add(T, Q);
    class Helix extends THREE.Curve { getPoint(t, o = new THREE.Vector3()){ const i = t * (n - 1), a = i * da + 1.2; return o.set(SPINE_AT[0] + Math.cos(a) * r1, floor + 1.7 + i * dy, SPINE_AT[1] + Math.sin(a) * r1); } }
    H.push(new THREE.TubeGeometry(new Helix(), 420, .085, 6)); { const y = floor + .2 + n * dy; H.push(ext(annulus(SPINE.R * 1.2, r1 + .5), .3, .06, 0, 48).rotateX(-Math.PI / 2).translate(SPINE_AT[0], y, SPINE_AT[1])); for (const h of [.8, 1.5]) H.push(new THREE.TorusGeometry(r1 + .3, .07, 8, 72).rotateX(Math.PI / 2).translate(SPINE_AT[0], y + h, SPINE_AT[1])); for (let i = 0; i < 24; i++) H.push(new THREE.CylinderGeometry(.05, .05, 1.5, 6).translate(SPINE_AT[0] + Math.cos(i / 24 * TAU) * (r1 + .3), y + .75, SPINE_AT[1] + Math.sin(i / 24 * TAU) * (r1 + .3))); } M(merge(H), plain, 'stair rail'); }
  const gilt = litMat(U, { color: 0xb07e34, metalness: .95, roughness: .30, envMap, envMapIntensity: 1.35, emissive: 0x5a300c, emissiveIntensity: .30 }, { sheen: 1.25, lamp: .55, cap: 2.6, detail: `{ float n = n2(vec2(length(vLP.xy) * 3.4, atan(vLP.y, vLP.x) * 1.6)) * .55 + n2(vLP.xy * 1.1) * .45; diffuseColor.rgb *= .72 + .52 * n; roughnessFactor = clamp(.16 + .42 * n, .1, 1.); }` });
  const key = M(keyGeometry(), gilt, 'the key'); key.position.set(KEY.x, KEY.y, KEY.z); M(keyTrim(), blue, 'key trim', key);
  { const z = KEY.z - SHAFT + 1.2; M(merge([plateGeometry().translate(KEY.x, KEY.y, z), new THREE.CylinderGeometry(3.5, 4.2, z + 56 - 2.6, 48, 1, true).rotateX(Math.PI / 2).translate(KEY.x, KEY.y, (z - 56 + 2.6) / 2)]), gilt, 'keyhole plate'); M(new THREE.CircleGeometry(1.7, 32).translate(KEY.x, KEY.y, z - .3), iron, 'the hole'); }

  // THE PENDULUM: a brass lens on a gridiron rod
  const pend = new THREE.Group(); pend.position.set(PIVOT.x, PIVOT.y, PIVOT.z); group.add(pend); pend.name = 'the great pendulum';
  const rods = M(merge([-.9, -.45, 0, .45, .9].map((x, i) => new THREE.CylinderGeometry(i % 2 ? .14 : .19, i % 2 ? .14 : .19, 1, 10).translate(x, -.5, 0))), plain, 'rod', pend);
  const lens = new THREE.LatheGeometry([[0, -1.35], [2.2, -1.2], [4.2, -.72], [5.2, -.24], [5.5, -.16], [5.62, 0], [5.5, .16], [5.2, .24], [4.2, .72], [2.2, 1.2], [0, 1.35]].map(([x, y]) => new THREE.Vector2(x, y)), 72).rotateX(Math.PI / 2);
  const bob = M(merge([lens, new THREE.TorusGeometry(3.4, .10, 8, 64).translate(0, 0, .98), ext(quadShape([[-1.5, 5], [1.5, 5], [1.2, 7.4], [-1.2, 7.4]]), 1.4, .2), new THREE.CylinderGeometry(.6, .6, 2.4, 6).translate(0, -6.6, 0), new THREE.ConeGeometry(.42, 1.6, 20).rotateX(Math.PI).translate(0, -8.4, 0)]), litMat(U, { color: 0xe0b060, metalness: 1, roughness: .16, envMap, envMapIntensity: 1.3 }, { sheen: 1.5 }), 'bob', pend);

  // THE WEIGHTS, on their chains, in the open corners at the back
  const WX = 86, WZ = -76, TOPY = 118, SPR = 3.2, LINK = 1.5, LINKS = 90, wt = none(new THREE.InstancedMesh(merge([new THREE.CylinderGeometry(3.4, 3.4, 15, 48), new THREE.CylinderGeometry(3.7, 3.7, .9, 48).translate(0, 6, 0), new THREE.CylinderGeometry(3.7, 3.7, .9, 48).translate(0, -6, 0), new THREE.ConeGeometry(3.4, 2.6, 48).translate(0, 8.8, 0), new THREE.TorusGeometry(.9, .24, 8, 24).translate(0, 10.8, 0)]), plain, 2)); wt.name = 'weights'; wt.frustumCulled = false; group.add(wt);
  const ring = new THREE.TorusGeometry(.62, .17, 8, 18).scale(.62, 1.42, 1), ch = none(new THREE.InstancedMesh(ring, iron, 2 * LINKS)); ch.name = 'chains'; ch.frustumCulled = false; group.add(ch);      // real links: they go up over the wheel as the weight comes down
  // the wheel each chain goes over, with a ratchet beside it, on a bracket from the pier
  const chg = () => { const s = new THREE.Shape(), n = 14; for (let i = 0; i < n; i++) for (const [u, r] of [[0, SPR + .1], [.62, SPR + .9], [.70, SPR + .1]]){ const a = (i + u) / n * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r; i || u ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, SPR * .72, 0, TAU, true); s.holes.push(h);
    const L = [ext(s, .7, .08, -1.1, 24), ext(annulus(SPR * .70, SPR), 1.2, .14, .3, 48), new THREE.CylinderGeometry(.75, .75, 3.6, 24).rotateX(Math.PI / 2)]; for (let i = 0; i < 5; i++) L.push(ext(quadShape([[-.26, .5], [.26, .5], [.2, SPR * .74], [-.2, SPR * .74]]), .7, .08, 0).rotateZ(i / 5 * TAU)); return merge(L); };
  const cw = none(new THREE.InstancedMesh(chg(), plain, 2)); cw.name = 'chain wheels'; cw.frustumCulled = false; group.add(cw);

  const hide = new THREE.Matrix4().makeScale(0, 0, 0), quarter = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), qz = new THREE.Quaternion(), zAx = new THREE.Vector3(0, 0, 1), mt = new THREE.Matrix4(), sc = new THREE.Vector3(1, 1, 1), qi = new THREE.Quaternion(), pv = new THREE.Vector3();
  return { group, spine, wheels,
    update(G, t, wakes){
      for (let k = 0; k < TRAIN.length; k++){ const w = TRAIN[k], teeth = G.wheel(k, t, wakes[k]), s = G.slip(k, t, wakes[k]), f = G.flash(k, t, wakes[k]), g = wheels[k], r = w.R * .055 + .28;
        g.rotation.z = w.phase + w.dir * (teeth % w.N) / w.N * TAU; g.position.z = w.z + DRAWN * s + .55 * f * Math.sin(Math.min(1, (1 - f) * 2.2) * Math.PI);      // (it seats with a small bounce)
        jw.setMatrixAt(k, mt.compose(pv.set(w.x, w.y, g.position.z + 2.0), qi, sc.set(r, r, .5))); } jw.instanceMatrix.needsUpdate = true;
      const u = G.free(t); esc.rotation.z = ESC_OFF + TRAIN[0].dir * (G.escape(t) % 16) * PITCH; anc.rotation.z = -.085 * G.tick(t) * (1 - u); anc.position.y = e0.y + UP + 1.5 * u;    // (when the train runs, the anchor is lifted clear of it)
      key.rotation.z = -G.key(t); spine.update(G.turn(t));
      const a = G.pendulum(t); pend.rotation.z = a; rods.scale.y = G.rod - 5; bob.position.y = -G.rod;
      const y = -12 + 90 * G.weight(t); for (const i of [0, 1]){ const x = i ? WX : -WX; wt.setMatrixAt(i, mt.compose(pv.set(x, y, WZ), qi, sc.set(1, 1, 1))); for (let j = 0; j < LINKS; j++){ const ly = y + 11.6 + j * LINK; ch.setMatrixAt(i * LINKS + j, ly > TOPY + .4 ? hide : mt.compose(pv.set(x, ly, WZ), j % 2 ? quarter : qi, sc.set(1, 1, 1))); }
        cw.setMatrixAt(i, mt.compose(pv.set(x + (i ? SPR : -SPR), TOPY, WZ), qz.setFromAxisAngle(zAx, (i ? 1 : -1) * y / SPR), sc.set(1, 1, 1))); } cw.instanceMatrix.needsUpdate = true; wt.instanceMatrix.needsUpdate = ch.instanceMatrix.needsUpdate = true;
      U.uBob.value.set(PIVOT.x + Math.sin(a) * G.rod, PIVOT.y - Math.cos(a) * G.rod, PIVOT.z, 5.6);
      BIG.forEach((k, i) => { const w = TRAIN[k]; U.uGear.value[i].set(w.x, w.y, wheels[k].position.z, w.R); U.uGearA.value[i].set(wheels[k].rotation.z % TAU, w.arms); });
    },
    dispose(){ spine.dispose(); } };
}
