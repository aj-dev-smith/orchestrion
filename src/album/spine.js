/* THE SPINE — the one great brass column that runs through every world and the tower outside: what makes ten
   worlds one machine. A fluted shaft with riveted collars, and two ring gears that turn at one tooth a beat
   (a pure fn of songTime). Every world stands it somewhere behind the belt and may light it, ice it, rust it or
   drown it (pass your own materials), but its size and shape are the same everywhere. No lights, no strikes.
     const s = makeSpine({ envMap, floor: STAGE.FLOOR, top: 60 });  group.add(s.group);  s.update(songTime / beat) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const SPINE = { R: 3.2, COLLAR: 9, TEETH: 48 };
export function makeSpine({ envMap, floor = -5.5, top = 60, brass = null, iron = null } = {}){
  const own = [], mat = (o) => { const m = new THREE.MeshStandardMaterial({ envMap, ...o }); own.push(m); return m; };
  const B = brass || mat({ color: 0xc8903e, metalness: .92, roughness: .34, envMapIntensity: 1.1 }), I = iron || mat({ color: 0x2a2622, metalness: .8, roughness: .5 });
  const group = new THREE.Group(), geos = [], H = top - floor; group.name = 'album:spine';
  const pts = 144, sh = new THREE.Shape(); for (let i = 0; i <= pts; i++){ const a = i / pts * Math.PI * 2, r = SPINE.R * (1 - .055 * (1 - Math.abs(Math.sin(a * 12)))); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const shaft = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false, steps: 1 }).rotateX(-Math.PI / 2).translate(0, floor, 0); geos.push(shaft);
  const parts = [], bolt = new THREE.SphereGeometry(.13, 8, 6);
  for (let y = floor + 1; y < top; y += SPINE.COLLAR){
    parts.push(new THREE.CylinderGeometry(SPINE.R * 1.16, SPINE.R * 1.16, 1.1, 64).translate(0, y, 0), new THREE.TorusGeometry(SPINE.R * 1.16, .14, 8, 64).rotateX(Math.PI / 2).translate(0, y + .55, 0), new THREE.TorusGeometry(SPINE.R * 1.16, .14, 8, 64).rotateX(Math.PI / 2).translate(0, y - .55, 0));
    for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; parts.push(bolt.clone().translate(Math.cos(a) * SPINE.R * 1.17, y, Math.sin(a) * SPINE.R * 1.17)); }
  }
  const collars = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)); geos.push(collars); parts.forEach(g => g.dispose()); bolt.dispose();
  const box = [[-SPINE.R * 1.8, SPINE.R * 1.8, floor, top, -SPINE.R * 1.8, SPINE.R * 1.8]];
  const m1 = new THREE.Mesh(shaft, B), m2 = new THREE.Mesh(collars, I); m1.userData.boxes = m2.userData.boxes = box; group.add(m1, m2);
  const g2 = new THREE.Shape(), n = SPINE.TEETH, r0 = SPINE.R * 1.52, r1 = SPINE.R * 1.68; for (let i = 0; i < n * 4; i++){ const a = i / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? r1 : r0; i ? g2.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g2.moveTo(r, 0); }
  const hole = new THREE.Path(); hole.absarc(0, 0, SPINE.R * 1.02, 0, Math.PI * 2, true); g2.holes.push(hole);
  const gear = new THREE.ExtrudeGeometry(g2, { depth: .7, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }).rotateX(-Math.PI / 2); geos.push(gear);
  const gears = [floor + 14, floor + 32].filter(y => y < top - 2).map((y, i) => { const m = new THREE.Mesh(gear, B); m.position.y = y; m.userData.dir = i % 2 ? -1 : 1; m.userData.boxes = box; group.add(m); return m; });
  return { group, brass: B, iron: I, update(beats){ for (const m of gears) m.rotation.y = m.userData.dir * ((beats % n) + n) % n / n * Math.PI * 2; }, dispose(){ geos.forEach(g => g.dispose()); own.forEach(m => m.dispose()); } };
}
