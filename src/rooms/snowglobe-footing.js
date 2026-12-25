import * as THREE from 'three';
import { deckDepth } from './footing3d.js';
import { canvasTex } from './common.js';
/* WHAT THE MACHINES STAND ON: Christmas presents. A machine on the floor stands on a low lacquered
   plinth in the snow; a raised one on a wrapped box, or a stack of them, with ribbon and a bow; an
   open stand keeps the kit's posts, in gold. */
const PAPER = ['paperA', 'paperB', 'paperC'];
function paper(a, b, kind){ return canvasTex(256, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.strokeStyle = b;
  if (kind === 0) for (let i = -8; i < 16; i++){ x.save(); x.translate(i * 32, 0); x.transform(1, 0, .5, 1, 0, 0); x.fillRect(0, 0, 9, h); x.restore(); }
  if (kind === 1) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){ const cx = i * 64 + (j % 2 ? 32 : 0) + 16, cy = j * 64 + 32; x.lineWidth = 3.4; for (let k = 0; k < 3; k++){ const t = k * Math.PI / 3; x.beginPath(); x.moveTo(cx - 13 * Math.cos(t), cy - 13 * Math.sin(t)); x.lineTo(cx + 13 * Math.cos(t), cy + 13 * Math.sin(t)); x.stroke(); } }
  if (kind === 2) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++){ x.beginPath(); x.arc(i * 42.7 + (j % 2 ? 21 : 0) + 10, j * 42.7 + 21, 6, 0, 7); x.fill(); } }, { repeat: [1, 1] }); }

export function presentStyle(){
  let made = null;
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  /* one wrapped box: body, lid, two ribbons each way */
  function gift(k, hw, hd, y0, y1, n, lidT = .5){
    const m = PAPER[n % 3], rw = Math.min(.55, hw * .12), lid = Math.min(lidT, (y1 - y0) * .5);
    k.box(m, -hw + .1, hw - .1, y0, y1 - lid, -hd + .1, hd - .1); k.box(m, -hw, hw, y1 - lid, y1, -hd, hd);
    const e = .03; for (const u of [0]){ k.box('steel', u - rw, u + rw, y0, y1 + e, -hd - e, hd + e); k.box('steel', -hw - e, hw + e, y0, y1 + e, u - rw, u + rw); }
  }
  /* a bow on a corner of the lid, clear of the machine: two folded loops and a knot */
  function bow(k, u, y, v, s){ for (const a of [.6, 2.2, 3.7, 5.3]){ const c = Math.cos(a), z = Math.sin(a); k.bar('steel', [u, y, v], [u + c * s, y + s * .55, v + z * s], s * .5, .05); k.bar('steel', [u + c * s, y + s * .55, v + z * s], [u + c * s * .5, y, v + z * s * .5], s * .5, .05); } k.box('steel', u - s * .22, u + s * .22, y, y + s * .4, v - s * .22, v + s * .22); }
  const raised = (p, k) => {
    if (p.open || p.loft) return null;
    const F = k.floor, T = p.top, H = T - F, n = Math.max(1, Math.round(H / 5.5)), h0 = hash(p.key);
    const D = Math.max(.45, deckDepth(p));
    for (let i = 0; i < n; i++) gift(k, p.hw, p.hd, F - .05 + H * i / n, F + H * (i + 1) / n, h0 + i, i === n - 1 ? D : .5);
    k.edge(-p.hw - .02, p.hw + .02, T - D - .1, T - D, p.hd - .08, p.hd + .03, p.color, p.pulse);
    k.edge(-p.hw - .02, p.hw + .02, T - D - .1, T - D, -p.hd - .03, -p.hd + .08, p.color, p.pulse);
    return true;
  };
  return { key: 'presents', paper: PAPER,
    mats(kit, ctx = {}){ if (made) return made;
      const P = (a, b, k) => new THREE.MeshStandardMaterial({ map: paper(a, b, k), roughness: .42, metalness: .12, envMap: ctx.envMap ?? null, envMapIntensity: .5 });
      made = { base: new THREE.MeshStandardMaterial({ color: 0x7d1420, roughness: .35, metalness: .15, envMap: ctx.envMap ?? null, envMapIntensity: .6 }),
        steel: new THREE.MeshStandardMaterial({ color: 0xe2ac4c, roughness: .28, metalness: .85, envMap: ctx.envMap ?? null, envMapIntensity: 1.1, emissive: 0x3a2204, emissiveIntensity: .5 }),
        deck: new THREE.MeshStandardMaterial({ color: 0xdfe9f8, roughness: .8, metalness: 0 }),
        paperA: P('#a3182a', '#e9c06a', 0), paperB: P('#1f5a44', '#e8f1ea', 1), paperC: P('#e6e2d8', '#b3202f', 2) };
      return made; },
    low: raised, mid: raised, high: raised, _bow: bow,
    dispose(){ if (made) for (const m of Object.values(made)){ m.map?.dispose(); m.dispose(); } made = null; } };
}
