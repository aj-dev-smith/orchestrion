import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { trs } from './common.js';
import { BOB, V } from './loom-score.js';
import { PATH, sunlit, FLOOR_Y } from './loom-light.js';
import { RAILS } from './loom-cloth.js';
/* ============================================================
   THE LOOM: two timber towers with iron straps, four heddle frames (one a voice), the batten that beats up
   the cloth on the kick, the warp beam in its pit; and the four BOBBINS, one a voice, each wound with exactly
   the thread its voice will need. All of it larger than a house; all of it moved by loom-score.js.
   ============================================================ */
const F = FLOOR_Y, TAU = Math.PI * 2;
/** merge a list of [geometry, matrix] (freeing the parts) */
export function merge(list){ const gs = list.map(([g, m]) => { let q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (m) q.applyMatrix4(m); return q; }); const o = mergeGeometries(gs); gs.forEach(g => g.dispose()); new Set(list.map(l => l[0])).forEach(g => g.dispose()); return o; }
export const rbox = (w, h, d, r = .12) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
/** a beam between two points: w across, d the other way */
export function beam(a, b, w, d = w, r = .1){ const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), L = D.length(), g = rbox(w, L, d, r); return [g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))]; }
/** a spur gear, its axis along z */
export function gear(R, n, d, spokes = 6){ const s = new THREE.Shape(), r1 = R, r0 = R - TAU * R / n * .62; for (let i = 0; i < n * 4; i++){ const a = (i + .5) / (n * 4) * TAU, r = i % 4 === 1 || i % 4 === 2 ? r1 : r0; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const ri = R * .74, rh = R * .24; for (let i = 0; i < spokes; i++){ const a0 = i / spokes * TAU + .13, a1 = (i + 1) / spokes * TAU - .13, p = new THREE.Path(); p.absarc(0, 0, ri, a0, a1, false); p.absarc(0, 0, rh, a1 - .12, a0 + .12, true); p.closePath(); s.holes.push(p); }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -d / 2); }

export function makeFrame(light, { envMap } = {}){
  const group = new THREE.Group(); group.name = 'loom'; const add = (g, m, n, boxes) => { const o = new THREE.Mesh(g, m); o.name = n; if (boxes) o.userData.boxes = boxes; group.add(o); return o; };
  const std = o => new THREE.MeshStandardMaterial({ envMap, envMapIntensity: .6, ...o });
  const oak = sunlit(std({ color: 0xa8784a, roughness: .7 }), light, { detail: 'wood', up: 1 }), oakH = sunlit(std({ color: 0xb08052, roughness: .66 }), light, { detail: 'wood', up: 0 }), iron = sunlit(std({ color: 0x34302c, roughness: .5, metalness: .75 }), light, { detail: 'metal' }), brass = sunlit(std({ color: 0xd2994a, roughness: .3, metalness: .85, envMapIntensity: 1.2, emissive: 0x2a1804 }), light, { detail: 'metal', gain: .8 });
  const Z = PATH.ZW, X = 37, TOP = 47;

  // the towers: two posts and a leaning brace each, cross-tied, on stone feet
  const w = [], h = [], ir = [], br = [];
  for (const s of [-1, 1]){ const x = s * X;
    for (const z of [Z - 4.5, Z + 2.2]) w.push(beam([x, F, z], [x, TOP, z], 2.1, 1.7, .22));
    w.push(beam([x, F, Z - 15], [x, TOP - 12, Z - 5], 1.5, 1.3, .18), beam([x + s * 7, F, Z - 1], [x + s * .6, 27, Z - 1], 1.4, 1.2, .18));
    for (let y = 2; y < TOP - 4; y += 10.5){ h.push([rbox(1.3, 1.1, 8.2, .14), trs(x, y, Z - 1.15)]); w.push(beam([x, y + .6, Z - 4], [x, y + 9.8, Z + 1.8], .8, .7, .1), beam([x, y + .6, Z + 1.8], [x, y + 9.8, Z - 4], .8, .7, .1));
      for (const z of [Z - 4.5, Z + 2.2]) ir.push([rbox(2.4, .5, 2, .08), trs(x, y + 1.2, z)], [rbox(2.4, .5, 2, .08), trs(x, y - 1.2, z)]); }
    ir.push([rbox(5.4, .9, 11.5, .2), trs(x, F + .4, Z - 1.2)]); }
  // the castle: the beam the heddles hang from, and the breast beam the shuttles run on
  h.push([rbox(2 * X + 7, 2.6, 2, .25), trs(0, TOP, Z - 4.5)], [rbox(2 * X + 5, 2, 1.5, .22), trs(0, TOP + .3, Z + 2.2)], [rbox(2 * X + 2, 1.3, 1.5, .16), trs(0, 21.1, Z + 1.3)]);
  for (let i = 0; i < 4; i++){ br.push([new THREE.CylinderGeometry(.13, .13, 2 * X - 2, 12).rotateZ(Math.PI / 2), trs(0, RAILS[i][0] - .52, RAILS[i][1])]); for (const s of [-1, 1]) ir.push([rbox(.5, .5, 5.4, .1), trs(s * (X - 1.2), RAILS[1][0] - .7, -35.6)]); }
  for (let i = -4; i <= 4; i++) ir.push([rbox(.22, .3, 4.6, .06), trs(i * 8, 21.7, -35.2, .28)]);                       // (brackets under the rails)
  // the fell bar: the bronze lip the cloth comes over
  br.push([new THREE.CylinderGeometry(.34, .34, 2 * X - 1, 20).rotateZ(Math.PI / 2), trs(0, PATH.YF - .1, Z - .42)]);
  add(merge(w), oak, 'towers', [-1, 1].map(s => [s * X - 4, s * X + 4, F, TOP, Z - 16, Z + 3.5])); add(merge(h), oakH, 'castle', []); add(merge(ir), iron, 'straps', []); add(merge(br), brass, 'rails', []);

  // the great wheels at the towers' feet, one tooth a beat; the warp beam turns with the cloth
  const gg = gear(6.4, 48, .8), hub = new THREE.CylinderGeometry(1, 1, 1.6, 24).rotateX(Math.PI / 2); const wheels = [-1, 1].map(s => { const g = new THREE.Group(), a = new THREE.Mesh(gg, brass), b = new THREE.Mesh(hub, iron); a.userData.boxes = b.userData.boxes = []; g.add(a, b); g.position.set(s * (X + 2.2), 9, Z + 4); group.add(g); return g; });
  /* what is still to come is wound here: yarn in bands, low voices left and high ones right, as the cloth reads */
  const rollG = new THREE.CylinderGeometry(2.3, 2.3, 2 * X - 5, 40, 138).rotateZ(Math.PI / 2).toNonIndexed(), rc = []; { const p = rollG.attributes.position, BAND = [[.05, .12, .42], [.50, .21, .035], [.03, .27, .16], [.46, .035, .06]], LIN = [.30, .22, .14], hs = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < p.count; i += 3){ const xm = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, k = Math.floor((xm + X) / .5), v = Math.min(3, Math.max(0, Math.floor((xm + 30 + 9 * (hs(k) - .5)) / 15))), on = hs(k + 77) < .62, s = .7 + .5 * hs(k + 300); for (let j = 0; j < 3; j++) rc.push(...(on ? BAND[v] : LIN).map(c => c * s)); } }
  rollG.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); const slats = []; for (let i = 0; i < 12; i++){ const a = i / 12 * TAU; for (const [u, w] of [[-23.4, 21.6], [0, 22.2], [23.4, 21.6]]) if (i % 3 === 0) slats.push([rbox(w, .22, .5, .08), trs(u, Math.cos(a) * 2.34, Math.sin(a) * 2.34, a)]); } for (const u of [-11.8, 11.8]) slats.push([new THREE.CylinderGeometry(2.75, 2.75, .7, 40).rotateZ(Math.PI / 2), trs(u, 0, 0)]);
  const flange = [-1, 1].map(s => [new THREE.CylinderGeometry(4, 4, .8, 48).rotateZ(Math.PI / 2), trs(s * (X - 2.8), 0, 0)]);
  const beamG = new THREE.Group(), yarn = sunlit(std({ color: 0xffffff, roughness: .95, vertexColors: true, envMapIntensity: .2 }), light, { back: .3 }); for (const [ge, ma] of [[rollG, yarn], [merge(slats), oakH], [merge(flange), oak]]){ const m = new THREE.Mesh(ge, ma); m.userData.boxes = []; beamG.add(m); } beamG.position.set(0, F + 3.2, Z - 2.6); group.add(beamG);

  /* THE CREEL: a wall of thread behind the loom, as high as the fell. We see its shaded side, so the warp reads against it */
  const cr = [], cones = [], tint = [], C = new THREE.Color(), CZ = Z - 24; let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i <= 12; i++) cr.push([rbox(.8, 29.6, 3.4, .1), trs(-39 + i * 6.5, F + 14.8, CZ)]); for (let j = 0; j <= 9; j++) cr.push([rbox(79, .4, 3.8, .08), trs(0, F + .3 + j * 3.24, CZ)]); cr.push([rbox(80.5, .9, 4.6, .16), trs(0, F + 30, CZ)], [rbox(79, 29.4, .3, .05), trs(0, F + 14.8, CZ - 1.7)]);
  for (let i = 0; i < 48; i++) for (let j = 0; j < 9; j++){ if (rnd() < .05) continue; cones.push(trs(-38.2 + i * 1.625, F + .5 + j * 3.24, CZ + .75, 0, rnd() * 6, 0, 1, .82 + .3 * rnd(), 1)); C.setHSL(.085 + .02 * rnd(), .34 + .1 * rnd(), .048 + .055 * rnd()); tint.push(C.clone()); }
  const dim = sunlit(std({ color: 0x20140d, roughness: .8 }), light, { detail: 'wood' }), coneG = new THREE.LatheGeometry([[.62, 0], [.66, .12], [.36, 2.05], [.30, 2.2], [.12, 2.24], [.12, 2.5]].map(([r, y]) => new THREE.Vector2(r, y)), 9), coneM = sunlit(std({ color: 0xffffff, roughness: .95, envMapIntensity: .1 }), light, { detail: 'thread', back: .12 });
  add(merge(cr), dim, 'creel', []); { const m = new THREE.InstancedMesh(coneG, coneM, cones.length); cones.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, tint[i]); }); m.computeBoundingSphere(); m.name = 'cones'; m.userData.boxes = []; group.add(m); }

  // four heddle frames, one a voice: a pair of ash bars, brass eyes, a painted stripe that lights as it sings
  const bars = [], eyes = []; for (const y of [-3.6, 3.6]) bars.push([rbox(2 * X - 6, .62, .5, .12), trs(0, y, 0)]); for (const i of [-33.6, -11, 11, 33.6]) bars.push([rbox(.26, 7, .3, .06), trs(i, 0, 0)]);
  for (let i = 0; i < 62; i++) eyes.push([new THREE.TorusGeometry(.17, .045, 4, 9), trs(-30.5 + i, 0, .05)], [new THREE.CylinderGeometry(.018, .018, 7, 4), trs(-30.5 + i, 0, 0)]);
  const bg = merge(bars), eg = merge(eyes), sg = rbox(2 * X - 6.4, .2, .08, .03).translate(0, 3.6, .27), cord = merge([-1, 1].map(s => [new THREE.CylinderGeometry(.07, .07, 34, 8), trs(s * 24, 20.6, 0)]));
  const heddles = [0, 1, 2, 3].map(i => { const g = new THREE.Group(), stripe = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (const [ge, ma] of [[bg, oakH], [eg, brass], [sg, stripe], [cord, iron]]){ const m = new THREE.Mesh(ge, ma); m.userData.boxes = []; g.add(m); } g.position.set(0, 11.5, Z + 2.4 - i * 1.15); group.add(g); return { g, stripe }; });

  // the batten: a heavy oak sley with a brass reed, swung on long swords from the floor
  const sley = [[rbox(2 * X - 8, 1.5, 1.2, .2), trs(0, 0, 0)], [rbox(2 * X - 8, .55, .9, .14), trs(0, 4.3, 0)]], swords = [-1, 1].map(s => beam([s * 31.4, -24, 0], [s * 31.4, 4.4, 0], .8, .6, .1)), reed = Array.from({ length: 124 }, (_, i) => [new THREE.BoxGeometry(.06, 3.6, .3), trs(-30.75 + i * .5, 2.4, 0)]);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0xffffff }), lip = [rbox(2 * X - 8.4, .16, .3, .04).translate(0, 4.66, .3), rbox(2 * X - 8.4, .12, .1, .04).translate(0, .3, .64)];
  const batten = new THREE.Group(); { const m = new THREE.Mesh(merge(lip.map(g => [g, null])), edgeM); m.userData.boxes = []; batten.add(m); } for (const [ge, ma] of [[merge(sley), oakH], [merge(swords), oak], [merge(reed), brass]]){ const m = new THREE.Mesh(ge, ma); m.userData.boxes = []; batten.add(m); } group.add(batten);

  /* the bobbins */
  const AT = [[-50, -25, 1.05], [-50.5, 1, 1.2], [50.5, 1, -1.2], [50, -25, -1.05]];                         // by rank, low to high: two a side, outside the stage
  const H = 8.6, spoked = d => { const s = new THREE.Shape(); s.absarc(0, 0, 7.1, 0, TAU, false); for (let i = 0; i < 8; i++){ const a0 = i / 8 * TAU + .10, a1 = (i + 1) / 8 * TAU - .10, p = new THREE.Path(); p.absarc(0, 0, 5.9, a0, a1, false); p.absarc(0, 0, 1.9, a1 - .22, a0 + .22, true); p.closePath(); s.holes.push(p); } return new THREE.ExtrudeGeometry(s, { depth: d - .3, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2).translate(0, .15, 0); };
  const ends = merge([[spoked(1), trs(0, H / 2, 0)], [spoked(1), trs(0, -H / 2 - 1, 0)], [new THREE.CylinderGeometry(1.6, 1.6, H, 32), null]]), trim = [], stand = [], shoes = [];
  for (const y of [H / 2 + 1.02, -H / 2 - 1.02]){ trim.push([new THREE.TorusGeometry(6.2, .13, 8, 72).rotateX(Math.PI / 2), trs(0, y, 0)], [new THREE.TorusGeometry(2.2, .16, 8, 40).rotateX(Math.PI / 2), trs(0, y, 0)]); }
  trim.push([new THREE.CylinderGeometry(.6, .6, H + 6.1, 24), null], [new THREE.SphereGeometry(.6, 24, 8, 0, TAU, 0, Math.PI / 2).scale(1, .45, 1), trs(0, (H / 2 + 3.05), 0)], [new THREE.SphereGeometry(.6, 24, 8, 0, TAU, 0, Math.PI / 2).scale(1, .45, 1).rotateX(Math.PI), trs(0, -(H / 2 + 3.05), 0)]);
  const cy = F + 9.2; for (const s of [-1, 1]){ const v = s * (H / 2 + 2.1); stand.push(beam([-5.4, F, v], [-.3, cy + .4, v], 1.05, .9, .14), beam([5.4, F, v], [.3, cy + .4, v], 1.05, .9, .14), beam([-3.6, F + 3.6, v], [3.6, F + 3.6, v], .8, .7, .1)); shoes.push([rbox(2.4, 1.5, 1.2, .2), trs(0, cy, v)], [rbox(2, .5, 1.6, .1), trs(-5.4, F + .2, v)], [rbox(2, .5, 1.6, .1), trs(5.4, F + .2, v)]); }
  for (const u of [-5.2, 5.2]) stand.push(beam([u, F + .7, -H / 2 - 2.1], [u, F + .7, H / 2 + 2.1], .9, .8, .1));
  const standG = merge(stand), shoeG = merge(shoes), trimG = merge(trim), body = new THREE.CylinderGeometry(1, 1, H, 72, 6); { const p = body.attributes.position; for (let i = 0; i < p.count; i++){ const k = 1 - .05 * (p.getY(i) / (H / 2)) ** 4; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  const bobbins = AT.map(([x, z, yaw]) => { const g = new THREE.Group(), spin = new THREE.Group(), thread = sunlit(std({ color: 0xffffff, roughness: .82, envMapIntensity: .25 }), light, { detail: 'thread', back: .25 });
    const t = new THREE.Mesh(body, thread); for (const [ge, ma] of [[ends, oak], [trimG, brass]]) spin.add(new THREE.Mesh(ge, ma)); spin.add(t); const ax = new THREE.Group(); ax.rotation.x = Math.PI / 2; ax.position.y = cy; ax.add(spin); g.add(ax, new THREE.Mesh(standG, oak), new THREE.Mesh(shoeG, iron)); g.position.set(x, 0, z); g.rotation.y = yaw; group.add(g);
    g.traverse(o => { if (o.isMesh) o.userData.boxes = [[x - 8.5, x + 8.5, F, F + 17, z - 8.5, z + 8.5]]; }); return { g, spin, t, thread, top: new THREE.Vector3(x, cy + BOB.R, z), at: [x, cy, z] }; });

  const bb = [0, 0], blow = new Array(8).fill(0);
  return { group, bobbins, heddles, wheels, batten, beamG, BY: cy,
    /** everything the loom does at t. bobbin, heddle frame and shuttle v are voice v's · dye[v]: its colour */
    update(L, t, dye){
      const b = L.batten(t); batten.position.set(0, 20.6 + 1.1 * b, Z + 6.6 - 5.4 * b); batten.rotation.x = .20 * (1 - b); L.blows(t, blow); { const e = .05 + .85 * blow[1] * Math.exp(-blow[0] * 5) + .12 * b; edgeM.color.setRGB(e, e * .74, e * .34); }                    // (its lip catches the light as it falls: seen from the far end of the nave)
      const beats = L.tooth(t); for (let i = 0; i < 2; i++) wheels[i].rotation.z = (i ? 1 : -1) * beats / 48 * TAU;
      beamG.rotation.x = -(L.warpNow(t) / L.P * Math.round(L.P * V / 2.5 / TAU * 12) / 12 * TAU) % TAU;                    // (twelve battens round it: a lap is a whole number of them)
      const sh = L.shed(t); for (let r = 0; r < 4; r++){ const v = r, q = heddles[r], has = v < L.voices.length; q.g.position.y = 11.5 + (r % 2 ? -1 : 1) * sh * 1.25 * (has ? .12 + .88 * L.entered(v, t) : 0);
        const e = has ? .10 + .5 * L.entered(v, t) + 1.0 * L.sound(v, t) : .05, c = has ? dye[v] : null; q.stripe.color.setRGB(c ? c.x * e : .1, c ? c.y * e : .1, c ? c.z * e : .1);
        const B = bobbins[r]; if (has){ L.bobbin(v, t, bb); B.t.scale.set(bb[0], 1, bb[0]); B.spin.rotation.y = bb[1] % TAU; B.thread.color.setRGB(c.x * .62 + .02, c.y * .62 + .02, c.z * .62 + .02); } else { B.t.scale.set(BOB.CORE, 1, BOB.CORE); B.thread.color.setRGB(.6, .55, .45); } }
    } };
}
