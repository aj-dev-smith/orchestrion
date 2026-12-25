import * as THREE from 'three';
import { quad } from './footing3d.js';
/* WHAT THE MACHINES STAND ON: wax. A pack of six-sided columns grown to the machine's height, capped level under it and
   stepping down round its edge like basalt, with a brass hoop round anything tall and the machine's own light at its foot. */
const _Q = new Float32Array(12), S3 = Math.sqrt(3);
const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
export function waxStyle(){
  let made = null;
  /** one column at local (u, v), flat to flat 2a, y0 → y1, its cap a little smaller than its shoulder */
  function column(k, slot, cap, u, v, a, y0, y1){
    const r = a * 2 / S3, b = k.slot(slot), t = k.slot(cap), P = (e, j, y) => { const h = Math.PI / 6 + j * Math.PI / 3, [x, z] = k.w(u + Math.cos(h) * r * e, v + Math.sin(h) * r * e); return [x, y, z]; };
    const put = (buf, A, B, C, D, n) => { _Q.set(A, 0); _Q.set(B, 3); _Q.set(C, 6); _Q.set(D, 9); quad(buf, _Q, n[0], n[1], n[2], null, 0); };
    const bev = Math.min(.12, (y1 - y0) * .4);
    for (let j = 0; j < 6; j++){ const h = (j + 1) * Math.PI / 3, [ox, oz] = k.w(0, 0), [nx, nz] = k.w(Math.cos(h), Math.sin(h)), n = [nx - ox, 0, nz - oz];
      put(b, P(1, j + 1, y0), P(1, j, y0), P(1, j, y1 - bev), P(1, j + 1, y1 - bev), n);
      put(t, P(1, j + 1, y1 - bev), P(1, j, y1 - bev), P(.86, j, y1), P(.86, j + 1, y1), [n[0] * .7, .71, n[2] * .7]); }
    put(t, P(.86, 3, y1), P(.86, 2, y1), P(.86, 1, y1), P(.86, 0, y1), [0, 1, 0]); put(t, P(.86, 5, y1), P(.86, 4, y1), P(.86, 3, y1), P(.86, 0, y1), [0, 1, 0]);
  }
  function pack(p, k, y0){
    const T = p.top, H = T - y0, foot = p.foot || [p.hw * 2 - 1, p.hd * 2 - 1], a = H > 3 ? .92 : .74, R = a * 2 / S3, dv = R * 1.5, nv = Math.max(1, Math.floor((p.hd * 2 - 2 * R) / dv)), v0 = -nv * dv / 2;
    for (let j = 0; j <= nv; j++){ const v = v0 + j * dv, half = p.hw - a - .01, n = Math.floor((2 * half - (j % 2 ? 2 * a : 0)) / (2 * a) + 1e-6), u0 = -n * a;
      for (let i = 0; i <= n; i++){ const u = u0 + i * 2 * a; if (Math.abs(u) > half + .01) continue; const out = Math.max(Math.abs(u) - foot[0] / 2 + .2, Math.abs(v) - foot[1] / 2 + .2), h = hash(u, v, p.x || 0), rim = i === 0 || i === n || j === 0 || j === nv;
        const drop = out > 0 ? H * (.10 + .55 * h) : rim ? H * .22 * h * (H > 1 ? 1 : 0) : 0; column(k, h < .5 ? 'wax' : 'waxB', out > 0 && h > .7 ? 'honey' : 'cap', u, v, a * .985, y0 - .04, Math.max(y0 + .08, T - drop)); } }
  }
  const strip = (p, k) => { const y0 = k.floor + .015, y1 = y0 + .09, c = p.color, q = p.pulse, w = p.hw, d = p.hd; k.edge(-w, w, y0, y1, d - .07, d, c, q); k.edge(-w, w, y0, y1, -d, -d + .07, c, q); k.edge(w - .07, w, y0, y1, -d, d, c, q); k.edge(-w, -w + .07, y0, y1, -d, d, c, q); };
  const hoop = (p, k, y) => { const w = p.hw, d = p.hd, t = .1; k.box('steel', -w, w, y, y + .42, d - t, d); k.box('steel', -w, w, y, y + .42, -d, -d + t); k.box('steel', w - t, w, y, y + .42, -d, d); k.box('steel', -w, -w + t, y, y + .42, -d, d); };
  const stand = (p, k) => { if (p.open || p.fixed || p.loft) return null; const H = p.top - k.floor; pack(p, k, k.floor); if (H > 2) for (let y = k.floor + 1; y < p.top - H * .55; y += 3.2) hoop(p, k, y); strip(p, k); return true; };
  return { key: 'wax', mats(kit, ctx = {}){ if (made) return made; const E = ctx.envMap ?? null, W = (color, emissive, e, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: e, roughness, metalness: .02, envMap: E, envMapIntensity: .35, ...extra });
      return (made = { wax: W(0xc98a3c, 0x7a3206, .42, .62), waxB: W(0xb8742c, 0x6a2604, .42, .66), cap: W(0xe6bf7e, 0x6a3a10, .30, .58), honey: W(0xd47a10, 0xa84a02, .75, .12, { envMapIntensity: 1 }),
        base: W(0xc98a3c, 0x7a3206, .35, .62), deck: W(0xe0b46e, 0x5a2e0a, .3, .6), steel: new THREE.MeshStandardMaterial({ color: 0xcf9a44, metalness: .9, roughness: .3, envMap: E, envMapIntensity: 1.1, emissive: 0x3a1c04, emissiveIntensity: .5 }) }); },
    flush: stand, low: stand, mid: stand, high: stand, loft: (L, k) => { pack({ ...L, foot: [L.hw * 2 - 1.2, L.hd * 2 - 1.2] }, k, k.floor); for (let y = k.floor + 1; y < k.floor + (L.top - k.floor) * .45; y += 3.2) hoop(L, k, y); return true; }, dispose(){ if (made) for (const m of Object.values(made)) m.dispose(); made = null; } };
}
