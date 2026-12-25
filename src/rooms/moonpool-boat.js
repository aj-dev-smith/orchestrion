/* A rowing boat, moored to the stepping stones: somebody has been here. It is what says how big the hall is, and it
   rides the music's rings (moonpool.js reads the lake's slope under it). Clinker-built: six strakes a side, ribs, three
   thwarts, a pair of oars laid in, a lantern that is not lit. 6.2 u long (about four metres). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const L = 3.1;
const half = u => .98 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), .62) * (u > 0 ? 1 : .94) + (u < -.6 ? (-.6 - u) * .5 : 0), sheer = u => .62 + .34 * u * u + (u > 0 ? .16 * u ** 4 : 0), keel = u => -.26 + .30 * Math.abs(u) ** 5;
/** a point of the hull: u −1 stern … 1 bow, v 0 keel … 1 gunwale */
const at = (u, v, s, o = 0) => { const w = half(u) * Math.pow(Math.sin(v * Math.PI / 2), .62); return [s * (w + o * .8), keel(u) + (sheer(u) - keel(u)) * Math.pow(v, 1.35) - o * .5 * (1 - v), u * L]; };
export function makeBoat({ envMap }){
  const N = 30, K = 6, p = [], ix = [], quad = (a, b, c, d) => { const n = p.length / 3; p.push(...a, ...b, ...c, ...d); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const s of [-1, 1]) for (let k = 0; k < K; k++) for (let i = 0; i < N; i++){ const u0 = -1 + 2 * i / N, u1 = u0 + 2 / N, v0 = k / K, v1 = (k + 1.12) / K, lap = .045, f = (u, v, o) => at(u, Math.min(1, v), s, o);
    const A = f(u0, v0, lap), B = f(u1, v0, lap), C = f(u1, v1, 0), D = f(u0, v1, 0); if (s > 0) quad(A, D, C, B); else quad(A, B, C, D); }
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); hull.setIndex(ix); hull.computeVertexNormals();
  const parts = [], box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => parts.push(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)), tube = (pts, r, n = 40) => parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 7));
  for (const s of [-1, 1]) tube(Array.from({ length: 15 }, (_, i) => at(-1 + 2 * i / 14, 1, s, .02)), .065);                                                  // gunwales
  tube(Array.from({ length: 11 }, (_, i) => { const u = -1 + 2 * i / 10; return [0, keel(u) - .05, u * L]; }), .07); tube([[0, keel(1), L], [0, sheer(1) * .6, L * 1.03], [0, sheer(1) + .16, L * 1.02]], .075, 12);   // keel, stem
  for (const u of [-.7, -.5, -.3, -.1, .1, .3, .5, .7]) for (const s of [-1, 1]) tube([.02, .3, .6, .98].map(v => at(u, v, s, -.05)), .035, 10);                     // ribs
  for (const u of [-.52, .02, .5]) box(2 * half(u) * .9, .07, .42, 0, .34, u * L); box(.95, .55, .06, 0, .38, -L * .985);                                           // thwarts, transom
  for (const s of [-1, 1]){ parts.push(new THREE.CylinderGeometry(.04, .045, 4.3, 8).rotateX(Math.PI / 2 - .03).rotateY(s * .07).translate(s * .42, .46, -.15)); box(.24, .035, .95, s * .57, .39, 2.25, 0, s * .07); }   // oars
  const wood = mergeGeometries(parts.map(g => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (k !== 'position' && k !== 'normal') h.deleteAttribute(k); return h; })); parts.forEach(g => g.dispose());
  const mast = [new THREE.CylinderGeometry(.03, .04, 1.5, 8).translate(0, 1.05, -2.55), new THREE.TorusGeometry(.15, .018, 6, 20).translate(0, 1.72, -2.4), new THREE.CylinderGeometry(.13, .17, .05, 12).translate(0, 1.3, -2.4), new THREE.ConeGeometry(.17, .14, 12).translate(0, 1.68, -2.4), new THREE.CylinderGeometry(.12, .12, .3, 12, 1, true).translate(0, 1.47, -2.4)].map(g => g.toNonIndexed()), iron = mergeGeometries(mast); mast.forEach(g => g.dispose());
  const group = new THREE.Group(); group.name = 'moonpool:boat';
  const M = (g, o, n) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ envMap, ...o })); m.name = 'moonpool:boat-' + n; m.userData.boxes = []; group.add(m); return m; };
  M(hull, { color: 0x7d7468, roughness: .62, side: THREE.DoubleSide, envMapIntensity: .5 }, 'hull'); M(wood, { color: 0xa08f78, roughness: .55, envMapIntensity: .5 }, 'wood'); M(iron, { color: 0x8a7a58, roughness: .4, metalness: .8 }, 'lantern');
  return group;
}
