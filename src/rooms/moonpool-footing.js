/* WHAT THE MACHINES STAND ON in the moon pool: rafts of the same six-sided stone, cut off a hand above the water, like the
   stepping stones of the Giant's Causeway. The deck under the machine is level; round it the stones are broken a little
   lower. A lifted machine gets the same raft with its stones run up to it. */
import * as THREE from 'three';
import { quad } from './footing3d.js';
import { canvasTex, rng } from './common.js';
const h2 = (a, b) => { const s = Math.sin(a * 91.7 + b * 213.3) * 43758.5453; return s - Math.floor(s); };
export function raftStyle(){
  let made = null; const P = new Float32Array(12);
  const face = (b, pts, n) => { pts.forEach((p, i) => P.set(p, 3 * i)); quad(b, P, ...n); };
  /** one stone, in the pad's frame: bevelled top at y, down to y0 */
  function stone(k, u, v, r, y, y0, yaw){
    const B = .055, C = [], b = k.slot('base'), t = k.slot('deck'); for (let i = 0; i < 6; i++){ const a = (i + .5) * Math.PI / 3; C.push([Math.cos(a), Math.sin(a)]); }
    const at = (i, q, h) => { const [x, z] = k.w(u + C[i % 6][0] * q, v + C[i % 6][1] * q); return [x, h, z]; };
    for (let i = 0; i < 6; i++){ const a = (i + 1) * Math.PI / 3 - yaw, c = Math.cos(a), s = Math.sin(a); face(b, [at(i, r, y0), at(i, r, y - B), at(i + 1, r, y - B), at(i + 1, r, y0)], [c, 0, s]); face(k.slot('steel'), [at(i, r, y - B), at(i, r - B, y), at(i + 1, r - B, y), at(i + 1, r, y - B)], [c * .7, .714, s * .7]); }
    face(t, [at(0, r - B, y), at(5, r - B, y), at(4, r - B, y), at(3, r - B, y)], [0, 1, 0]); face(t, [at(0, r - B, y), at(3, r - B, y), at(2, r - B, y), at(1, r - B, y)], [0, 1, 0]);
  }
  function raft(p, k){
    if (p.open && p.band !== 'flush') return null;                                                          // (an open stand lifted high keeps the kit's posts)
    const F = k.floor, r = 1.12, dx = Math.sqrt(3) * r, dz = 1.5 * r, hw = p.hw, hd = p.hd, top = p.fixed ? F + .1 : p.open ? F + .12 : p.top, seed = String(p.key).length * 7.3 + p.hw;
    const nu = Math.floor((hw - r) / dx) + 1, nv = Math.floor((hd - r) / dz) + 1, U = Math.max(1e-6, nu * dx), V = Math.max(1e-6, nv * dz);
    // the grid is stretched to fill the pad, so the outer stones stop exactly at its edge
    const su = (hw - r * .87) / U, sv = (hd - r) / V;
    for (let j = -nv; j <= nv; j++) for (let i = -nu; i <= nu; i++){ const u = (i + (j & 1 ? .5 : 0)) * dx * su, v = j * dz * sv; if (Math.abs(u) > hw - r * .86) continue;
      const e = Math.max(Math.abs(u) / (hw - r * .87), Math.abs(v) / (hd - r)), a = h2(i + seed, j), rim = e > .86, corner = Math.abs(u) / hw + Math.abs(v) / hd > 1.52; if (corner && a < .75) continue;
      const y = rim ? top - .05 - .55 * a * Math.min(1, (top - F) / .45) * .6 : top - .001 * a; stone(k, u, v, r * Math.min(su, sv) * .985, Math.max(F + .06, y), F - .15, p.yaw || 0); }
    // under the machine itself the deck is one level sheet a hair lower, so nothing shows between the stones
    if (!p.open && !p.fixed) k.box('base', -hw + r, hw - r, F - .1, top - .06, -hd + r, hd - r);
    return true;
  }
  const R = rng(3), grain = () => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#8d9797'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++){ const v = 90 + R() * 130 | 0; x.fillStyle = `rgba(${v},${v + 6},${v + 8},.16)`; const s = 1 + R() * 5; x.fillRect(R() * w, R() * h, s, s); } }, { repeat: [1, 1] });
  return { key: 'rafts',
    mats(kit, ctx = {}){ if (made) return made; const env = ctx.envMap ?? null, map = grain();
      made = { base: new THREE.MeshStandardMaterial({ map, color: 0x5a5c58, roughness: .5, metalness: 0, envMap: env, envMapIntensity: .35 }),
        deck: new THREE.MeshStandardMaterial({ map, color: 0x4c4a42, roughness: .42, metalness: 0, envMap: env, envMapIntensity: .35 }),
        steel: new THREE.MeshStandardMaterial({ color: 0x4a5458, roughness: .34, metalness: .2, envMap: env, envMapIntensity: .4, emissive: 0x9fc0d0, emissiveIntensity: .012 }) }; return made; },
    edge(){ return true; },                                                                                // (their light is the ring each strike opens on the water)
    flush: raft, low: raft,
    dispose(){ if (made){ for (const m of Object.values(made)){ m.map?.dispose(); m.dispose(); } } made = null; } };
}
