import * as THREE from 'three';
import { canvasTex, rng } from './common.js';
/* WHAT THE MACHINES STAND ON in the drowned street: the city's own kerbstones, lifted and laid again. A machine on
   the floor has a slab of them, jointed, three tones of the same wet granite; a raised one a short pier in courses with
   a coping; a band of bronze gone green under the top takes the light of its strikes. Open stands keep the kit's posts. */
export function kerbStyle(){
  let made = null;
  const S = ['stoneA', 'stoneB', 'stoneC'], hash = (a, b, c = 0) => Math.abs(Math.sin(a * 12.9898 + b * 78.233 + c * 37.7) * 43758.5453) % 1, pick = (a, b, c) => S[Math.floor(hash(a, b, c) * 3)];
  /* a floor of slabs over [−hw, hw] × [−hd, hd], tops at T: staggered, a joint between */
  function paving(k, hw, hd, y0, T, seed){ const nz = Math.max(1, Math.round(2 * hd / 2.1)), dz = 2 * hd / nz, g = .035; k.box('base', -hw + .05, hw - .05, y0, T - .05, -hd + .05, hd - .05);
    for (let j = 0; j < nz; j++){ const nx = Math.max(1, Math.round(2 * hw / 3.1)), dx = 2 * hw / nx; let u = -hw; for (let i = 0; i <= nx && u < hw - .01; i++){ const e = Math.min(hw, i === 0 && j % 2 ? u + dx * .5 : u + dx); k.box(pick(seed, i, j), u + (i ? g : 0), e - (e < hw ? g : 0), y0, T - .02 * hash(i, j, seed), -hd + j * dz + (j ? g : 0), -hd + (j + 1) * dz - (j < nz - 1 ? g : 0)); u = e; } } }
  const band = (k, hw, hd, y, p) => { for (const s of [-1, 1]){ k.box('steel', -hw - .012, hw + .012, y, y + .09, s * hd - .012, s * hd + .012); k.box('steel', s * hw - .012, s * hw + .012, y, y + .09, -hd, hd); }
    k.edge(-hw, hw, y + .02, y + .07, hd, hd + .018, p.color, p.pulse); k.edge(-hw, hw, y + .02, y + .07, -hd - .018, -hd, p.color, p.pulse); k.edge(hw, hw + .018, y + .02, y + .07, -hd, hd, p.color, p.pulse); k.edge(-hw - .018, -hw, y + .02, y + .07, -hd, hd, p.color, p.pulse); };
  const flush = (p, k) => { if (p.open || p.loft) return null; const F = k.floor, T = p.fixed ? F + .12 : p.top; paving(k, p.hw, p.hd, F - .04, T, p.hw * 3.1 + p.hd); if (!p.fixed) band(k, p.hw, p.hd, T - .20, p); return true; };
  const raised = (p, k) => { if (p.open || p.loft) return null; const F = k.floor, T = p.top, H = T - F - .42, n = Math.max(1, Math.round(H / 1.05)), h = H / n, hw = p.hw - .10, hd = p.hd - .10; k.box('base', -hw + .05, hw - .05, F - .04, T - .3, -hd + .05, hd - .05);
    for (let c = 0; c < n; c++){ const y0 = F + c * h, y1 = y0 + h - .045; for (const s of [-1, 1]) for (const [a, b, along] of [[hw, hd, 1], [hd, hw, 0]]){ const m = Math.max(1, Math.round(2 * a / 2.7)), d = 2 * a / m; let u = -a; for (let i = 0; i <= m && u < a - .01; i++){ const e = Math.min(a, i === 0 && c % 2 ? u + d * .5 : u + d), x0 = u + (i ? .03 : 0), x1 = e - (e < a ? .03 : 0), o = Math.min(s * b, s * (b - .5)), q = Math.max(s * b, s * (b - .5)), t = pick(c, i, s + along * 5); along ? k.box(t, x0, x1, y0, y1, o, q) : k.box(t, o, q, y0, y1, x0, x1); u = e; } } }
    paving(k, p.hw, p.hd, T - .40, T, p.hw + p.hd * 2); band(k, p.hw, p.hd, T - .30, p); return true; };
  return { key: 'aquarium',
    mats(kit, ctx = {}){ if (made) return made; const r = rng(3), grit = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d8d8d2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++){ const v = 120 + 130 * r(); x.fillStyle = `rgba(${v},${v},${v - 8},${.10 + .3 * r()})`; x.fillRect(r() * w, r() * h, 1 + 2.4 * r(), 1 + 2.4 * r()); } for (let i = 0; i < 26; i++){ x.fillStyle = `rgba(${70 + 40 * r()},${100 + 40 * r()},${70 + 30 * r()},.10)`; x.beginPath(); x.arc(r() * w, r() * h, 8 + 30 * r(), 0, 7); x.fill(); } }, { repeat: [.35, .35] });
      const st = c => new THREE.MeshStandardMaterial({ color: c, map: grit, roughness: .58, metalness: .02, envMap: ctx.envMap ?? null, envMapIntensity: .35 });
      made = { base: new THREE.MeshStandardMaterial({ color: 0x23281f, roughness: .9, metalness: 0 }), stoneA: st(0xb0a78a), stoneB: st(0x938e78), stoneC: st(0xa49a83), steel: new THREE.MeshStandardMaterial({ color: 0x6fa48c, roughness: .42, metalness: .75, envMap: ctx.envMap ?? null, envMapIntensity: .8, emissive: 0x0a1c15, emissiveIntensity: 1 }), deck: st(0xa49a83) }; return made; },
    flush, low: raised, mid: raised, high: raised,
    dispose(){ if (made){ made.stoneA.map?.dispose(); for (const m of Object.values(made)) m.dispose(); } made = null; } };
}
