import * as THREE from 'three';
import { deckDepth, ring } from './footing3d.js';
import { sunlit } from './loom-light.js';
/* ============================================================
   WHAT THE MACHINES STAND ON: the mill's own furniture. A machine on the floor stands on a low oak pallet
   strapped with iron; a raised one on a loom bench: ash legs on bobbin feet, stretchers, crossed braces, a
   plank deck. The light round a pad is a wound thread, in the colour of the voice its machine sings
   (`voiceOf`: machine → colour; a machine with no voice keeps its own).
   ============================================================ */
export function benchStyle(light, voiceOf){
  let made = null; const col = p => voiceOf[p.key] || p.color;
  const thread = (k, p, y) => { const o = .03, h = .16; for (const i of [0, 1]){ const y0 = y + i * .2, y1 = y0 + h * .62; k.edge(-p.hw - o, p.hw + o, y0, y1, p.hd - .02, p.hd + o, col(p), p.pulse); k.edge(-p.hw - o, p.hw + o, y0, y1, -p.hd - o, -p.hd + .02, col(p), p.pulse); k.edge(p.hw - .02, p.hw + o, y0, y1, -p.hd, p.hd, col(p), p.pulse); k.edge(-p.hw - o, -p.hw + .02, y0, y1, -p.hd, p.hd, col(p), p.pulse); } };
  const flush = (p, k) => { if (p.open || p.fixed || p.loft) return null; const F = k.floor, T = p.top, H = T - F; if (H < .2) return null;
    k.box('base', -p.hw, p.hw, F - .04, T, -p.hd, p.hd); const n = Math.max(2, Math.round(p.hw / 2.4)); for (let i = 0; i <= n; i++){ const u = -p.hw + .3 + (2 * p.hw - .6) * i / n; k.box('steel', u - .11, u + .11, F, T + .012, -p.hd - .03, p.hd + .03); }
    k.edge(-p.hw - .03, p.hw + .03, F + .10, F + .20, p.hd - .02, p.hd + .03, col(p), p.pulse); k.edge(-p.hw - .03, p.hw + .03, F + .10, F + .20, -p.hd - .03, -p.hd + .02, col(p), p.pulse); k.edge(p.hw - .02, p.hw + .03, F + .10, F + .20, -p.hd, p.hd, col(p), p.pulse); k.edge(-p.hw - .03, -p.hw + .02, F + .10, F + .20, -p.hd, p.hd, col(p), p.pulse); return true; };
  const raised = (p, k) => { if (p.open || p.loft || p.keys) return null; const F = k.floor, T = p.top, D = Math.max(.5, deckDepth(p)), H = T - F; if (H < 1.1) return null; const hw = p.hw, hd = p.hd, hu = hw - .5, hv = hd - .45, L = ring(hu, hv, 5.2);
    k.box('deck', -hw, hw, T - D, T, -hd, hd); k.box('base', -hw + .12, hw - .12, T - D - .7, T - D, -hd + .12, -hd + .62); k.box('base', -hw + .12, hw - .12, T - D - .7, T - D, hd - .62, hd - .12); k.box('base', -hw + .12, -hw + .62, T - D - .7, T - D, -hd + .6, hd - .6); k.box('base', hw - .62, hw - .12, T - D - .7, T - D, -hd + .6, hd - .6);
    for (const [u, v] of L){ k.box('base', u - .3, u + .3, F + .5, T - D, v - .3, v + .3); k.box('steel', u - .40, u + .40, F, F + .16, v - .40, v + .40); k.box('base', u - .22, u + .22, F + .16, F + .42, v - .22, v + .22); k.box('steel', u - .38, u + .38, F + .42, F + .56, v - .38, v + .38); k.box('steel', u - .34, u + .34, T - D - .95, T - D - .7, v - .34, v + .34); }
    const tiers = Math.max(1, Math.round(H / 7)); for (let i = 0; i < tiers; i++){ const y0 = F + .9 + (H - D - 1.6) * i / tiers, y1 = F + .9 + (H - D - 1.6) * (i + 1) / tiers; if (y1 - y0 < 1) continue;
      for (let j = 0; j < L.length; j++){ const a = L[j], b = L[(j + 1) % L.length]; k.bar('base', [a[0], y0, a[1]], [b[0], y0, b[1]], .3, .3); k.bar('steel', [a[0], y0, a[1]], [b[0], y1, b[1]], .1, .1); k.bar('steel', [b[0], y0, b[1]], [a[0], y1, a[1]], .1, .1); } }
    thread(k, p, T - D + .06); return true; };
  return { key: 'loom-bench', flush, low: raised, mid: raised, high: raised,
    mats(kit, ctx = {}){ if (made) return made; const M = o => new THREE.MeshStandardMaterial({ envMap: ctx.envMap ?? null, envMapIntensity: .45, ...o });
      made = { base: sunlit(M({ color: 0xa97c4e, roughness: .7 }), light, { detail: 'wood', up: 0 }), steel: sunlit(M({ color: 0x3b3631, roughness: .48, metalness: .7 }), light, { detail: 'metal' }), deck: sunlit(M({ color: 0xbd9668, roughness: .72 }), light, { detail: 'wood', up: 0 }) }; return made; },
    dispose(){ if (made) for (const m of Object.values(made)) m.dispose(); made = null; } };
}
