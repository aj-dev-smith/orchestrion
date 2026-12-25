import * as THREE from 'three';
import { quad } from './footing3d.js';
/* WHAT THE MACHINES STAND ON: giant water-lily pads in cast iron. A flush pad is one leaf: a green glass deck, a
   rim turned up and gilt, forked ribs under its edge. A raised machine stands on the same leaf on a sheaf of
   bowed iron stems, rooted in a spreading foot. An open stand keeps the kit's posts, in the house's green. */
export function lilyStyle(){
  let made = null;
  /* a superellipse round the pad: close to its rectangle, no hard corner */
  const outline = (hw, hd, n = 44) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 9) + Math.pow(Math.abs(s), 9), -1 / 9); return [c * k * hw, s * k * hd, c, s]; });
  function lathe(k, slot, O, prof){                           // prof: [[inset, y]…], outside in
    const b = k.slot(slot); for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < O.length; i++){ const A = O[i], B = O[(i + 1) % O.length], P = (o, [ins, y]) => { const [x, z] = k.w(o[0] - Math.sign(o[0]) * Math.min(Math.abs(o[0]), ins), o[1] - Math.sign(o[1]) * Math.min(Math.abs(o[1]), ins)); return [x, y, z]; };
      const p = [P(A, prof[j]), P(A, prof[j + 1]), P(B, prof[j + 1]), P(B, prof[j])], u = p[1].map((v, q) => v - p[0][q]), w = p[3].map((v, q) => v - p[0][q]); let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue; nx /= l; ny /= l; nz /= l;
      quad(b, p.flat(), nx, ny, nz); }
  }
  function leaf(k, p, T, D){ const O = outline(p.hw, p.hd), y0 = T - D;
    lathe(k, 'base', O, [[.5, y0], [.12, y0 + D * .45], [.05, T - .17]]); lathe(k, 'steel', O, [[.05, T - .17], [0, T - .10], [.02, T - .02], [.10, T + .012], [.20, T - .012]]); lathe(k, 'deck', O, [[.2, T - .01], [99, T]]);
    const n = O.length; for (let i = 0; i < n; i += 2){ const a = O[i]; k.bar('steel', [a[0] * .72, y0 + .02, a[1] * .72], [a[0] * .985, T - .1, a[1] * .985], .07, .10); }
    const e = .012; k.edge(-p.hw * .86, p.hw * .86, T - .27, T - .19, p.hd - .10, p.hd - .035 + e, p.color, p.pulse); k.edge(-p.hw * .86, p.hw * .86, T - .27, T - .19, -p.hd + .035 - e, -p.hd + .10, p.color, p.pulse); }
  const flush = (p, k) => { if (p.top - k.floor < .3){ if (!p.fixed) k.box('deck', -p.hw + .1, p.hw - .1, k.floor - .02, p.top, -p.hd + .1, p.hd - .1); for (const s of [-1, 1]){ k.box('steel', -p.hw, p.hw, k.floor - .02, p.top + .01, s > 0 ? p.hd - .12 : -p.hd, s > 0 ? p.hd : -p.hd + .12); k.box('steel', s > 0 ? p.hw - .12 : -p.hw, s > 0 ? p.hw : -p.hw + .12, k.floor - .02, p.top + .01, -p.hd, p.hd); } return true; }
    if (p.open || p.loft || p.well > .05) return null; leaf(k, p, p.top - .0, Math.min(.38, p.top - k.floor)); return true; };
  const raised = (p, k) => { if (p.open || p.loft || p.well > .05) return null; const F = k.floor, T = p.top, H = T - F, D = .42; leaf(k, p, T, D);
    // stems: a sheaf from one foot in each half, bowing out to the ribs
    const feet = p.hw > p.hd ? [[-p.hw * .48, 0], [p.hw * .48, 0]] : [[0, -p.hd * .48], [0, p.hd * .48]];
    for (const [fu, fv] of feet){ for (const [r, y0, y1] of [[1.15, F - .02, F + .14], [.85, F + .14, F + .28]]) k.box('base', fu - r, fu + r, y0, y1, fv - r * .8, fv + r * .8);
      for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2 + .5, tu = Math.max(-p.hw * .86, Math.min(p.hw * .86, fu + Math.cos(a) * p.hw * .44)), tv = Math.max(-p.hd * .82, Math.min(p.hd * .82, fv + Math.sin(a) * p.hd * .74)); let q = [fu + Math.cos(a) * .4, F + .26, fv + Math.sin(a) * .3]; const N = 7;
        for (let j = 1; j <= N; j++){ const u = j / N, m = u * u * u * .85 + u * .15, r = [fu + Math.cos(a) * .4 + (tu - fu - Math.cos(a) * .4) * m, F + .26 + (H - D - .24) * u, fv + Math.sin(a) * .3 + (tv - fv - Math.sin(a) * .3) * m]; k.bar(j === 1 || j === N ? 'steel' : 'base', q, r, .24 - .09 * u, .24 - .09 * u); q = r; } } }
    return true; };
  return { key: 'lilypads',
    mats(kit, ctx = {}){ if (made) return made; const env = ctx.envMap ?? null;
      made = { base: new THREE.MeshStandardMaterial({ color: 0x2f6e5b, roughness: .42, metalness: .35, envMap: env, envMapIntensity: .6, side: THREE.DoubleSide }),
        steel: new THREE.MeshStandardMaterial({ color: 0xd0a050, roughness: .3, metalness: .85, envMap: env, envMapIntensity: 1.1, emissive: 0x2c1a04, emissiveIntensity: .5, side: THREE.DoubleSide }),
        deck: new THREE.MeshStandardMaterial({ color: 0x33705b, roughness: .3, metalness: .1, envMap: env, envMapIntensity: .7, side: THREE.DoubleSide }) };
      return made; },
    flush, low: raised, mid: raised, high: raised,
    dispose(){ if (made) for (const m of Object.values(made)) m.dispose(); made = null; } };
}
