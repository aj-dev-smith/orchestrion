import * as THREE from 'three';
import { rng, trs } from './common.js';
import { writer, frame, SHOPS, signRect } from './nightstreet-kit.js';
import { NIGHT } from './nightstreet-shade.js';
import { NR, NB, NL } from './nightstreet-score.js';
/* ============================================================
   THE TWO WALLS: brick, brownstone, cast iron and glazed tile, 1899. No two houses are alike, every window is a real
   opening with a sill, a lintel and a room behind it. The wall planes are x = ±46, outside the stage walls; the cross street
   (z −40 … −67) is where the elevated railway turns. Beyond z −190 (and behind the audience) the houses are plain blocks
   whose windows are drawn by the shader, on to a vanishing point.
   A window has two lives: over the street the RIGHT HAND lights it (it owns the pitch of its height: four in five), in the wet
   street the LEFT HAND does (the lower storeys); or somebody is simply still up. Shop fronts belong to the machines (shopOf).
   ============================================================ */
const X = NIGHT.X, H1 = 7.4, S = 5.2;                                          // a ground floor; a storey
export const CROSS = [-40, -67], YTOP = 46;               // (a seven-storey street: its highest right-hand row is in reach of every second house)
export const heightOf = y => Math.max(0, Math.min(1, (y - 3) / (YTOP - 10)));    // a window's height on the wall → 0..1 (score: a pitch)
export const yOfHeight = h => 3 + h * (YTOP - 10);

export function makeFacades(floor, cityMat, winMat, shopKeys){
  const R = rng(1899), W = writer(), wins = [], frames = [], escapes = [], boxes = [], group = new THREE.Group(); group.name = 'nightstreet:facades';
  const names = Object.keys(SHOPS), KEYS = names.filter(k => k[0] !== '_'), OTHERS = names.filter(k => k[0] === '_'); let nShop = 0, nOther = 0;
  const pick = l => l[Math.floor(R() * l.length)];
  const nR = () => Math.floor(R() * 1e6);
  /* one window in the wall frame f at (u, y) bottom centre, w × h; v = the glass */
  const window_ = (f, yaw, u, y, w, h, o = {}) => { const p = f(u, y + h / 2, -.62); wins.push({ m: trs(p[0], p[1], p[2], 0, yaw, 0, w, h, 1), y: y + h / 2, x: p[0], z: p[2], ...o }); const q = f(u, y, 0); if (!o.bare) frames.push(trs(q[0], q[1], q[2], 0, yaw, 0, w / 2.2, h / 3.3, 1)); };
  const HOODS = [[[0, 0], [.34, .05], [.34, .22], [.5, .34], [.5, .5], [0, .5]]];

  /* a HOUSE: f its wall frame (u 0..w), yaw of its windows. o: { w, n storeys, bays, kind, wall, trim, iron, escape: [bay…], shops: [key…], cornice, tank, deep } */
  function house(f, yaw, o){
    const { w, n, bays, kind = 'brick', wall, trim, deep = 34 } = o, top = floor + H1 + n * S, ww = o.ww || 2.3, wh = o.wh || 3.3, step = w / bays;
    W.at(f).kind(kind);
    W.box(0, w, floor, top + .4, -deep, -.8, wall, 'df');                                      // the body
    boxes.push(aabb(f, 0, w, floor, top + 2, -deep, .9));
    // walls round real openings: a band under and over each row, piers between
    for (let k = 0; k < n; k++){ const y0 = floor + H1 + k * S, ys = y0 + 1.15, yt = ys + wh;
      W.kind(kind); W.box(0, w, y0, ys, -.8, 0, wall, 'db'); W.box(0, w, yt, y0 + S, -.8, 0, wall, 'bu');
      for (let b = 0; b <= bays; b++){ const c = b * step, a = b ? c - step / 2 + ww / 2 : 0, z = b < bays ? c + step / 2 - ww / 2 : w; W.box(a, z, ys, yt, -.8, 0, wall, 'dub'); }
      W.kind('stone');
      if (k === 0 || (o.belts && k % o.belts === 0)) W.run([[0, y0 - .16], [.28, y0 - .10], [.34, y0 + .10], [.22, y0 + .26], [0, y0 + .30]], 0, w, trim);
      for (let b = 0; b < bays; b++){ const c = (b + .5) * step, y = ys + floorless(0); window_(f, yaw, c, y, ww, wh, { k, b, col: o.id });
        if (o.hood === 1) W.run(HOODS[0].map(([v, q]) => [v, yt + q]), c - ww / 2 - .3, c + ww / 2 + .3, trim);
        else if (o.hood === 2){ W.box(c - ww / 2 - .22, c + ww / 2 + .22, yt, yt + .5, 0, .16, trim, 'b'); W.box(c - .22, c + .22, yt - .05, yt + .7, 0, .28, trim, 'b'); }
        else if (o.hood === 3) W.poly([[c - ww / 2 - .4, yt + .1, .4], [c + ww / 2 + .4, yt + .1, .4], [c, yt + .95, .4]], trim), W.box(c - ww / 2 - .4, c + ww / 2 + .4, yt, yt + .14, 0, .44, trim, 'b'); } }
    if (o.pilasters) for (let b = 0; b <= bays; b++){ const c = Math.min(w - .45, Math.max(.45, b * step)); W.kind(o.iron ? 'iron' : 'stone').box(c - .42, c + .42, floor + H1, top, 0, .42, trim, 'bd'); for (let k = 0; k < n; k++) W.box(c - .56, c + .56, floor + H1 + (k + 1) * S - .8, floor + H1 + (k + 1) * S - .35, 0, .6, trim, 'b'); }
    // the cornice: a moulding on brackets, a parapet behind
    const cs = o.cornice || 1.5; W.kind(o.iron ? 'iron' : 'stone').run([[0, top - .6 * cs], [.18 * cs, top - .55 * cs], [.24 * cs, top - .2 * cs], [.75 * cs, top + .12 * cs], [.95 * cs, top + .2 * cs], [.95 * cs, top + .5 * cs], [1.15 * cs, top + .78 * cs], [1.15 * cs, top + .9 * cs], [0, top + 1.0 * cs]], -.05, w + .05, trim);
    for (let i = 0, m = Math.round(w / 1.5); i <= m; i++){ const c = .4 + (w - .8) * i / m; W.box(c - .16, c + .16, top - .75 * cs, top + .12 * cs, 0, .62 * cs, trim, 'bu'); }
    if (o.name) W.kind('stone').box(w / 2 - 3.2, w / 2 + 3.2, top + cs, top + cs + 1.9, -.5, .1, trim).poly([[w / 2 - 3.6, top + cs + 1.9, .2], [w / 2 + 3.6, top + cs + 1.9, .2], [w / 2, top + cs + 3.4, .2]], trim);
    // the roof
    W.kind('brick'); for (let i = 0; i < 2 + nR() % 2; i++){ const c = 2 + R() * (w - 4), d = -4 - R() * 18, q = 2.4 + R() * 2.6; W.box(c - .8, c + .8, top, top + q, d - .8, d + .8, wall, 'd'); W.lathe([[.32, top + q], [.28, top + q + .9], [.36, top + q + 1]], c - .3, d, 0x7a4a34, 8); W.lathe([[.3, top + q], [.26, top + q + .7]], c + .4, d, 0x7a4a34, 8); }
    if (o.tank) tank(o.tank === true ? w * .5 : o.tank, -7, top);
    // the ground floor
    const m = o.shops ? o.shops.length : 0; if (m){ const sw = w / m; for (let i = 0; i < m; i++) shop(f, yaw, i * sw, sw, o.shops[i], o, i); } else stoop(f, yaw, w, o, bays, step);
    for (const b of o.escape || []) for (let k = 1; k < n; k++){ const p = f((b + 1) * step, floor + H1 + k * S + .55, 0); escapes.push({ m: trs(p[0], p[1], p[2], 0, yaw + 0, 0, 1, 1, k % 2 ? 1 : 1), k, n }); }
    if (o.escape) for (const b of o.escape){ const c = (b + 1) * step; W.kind('iron'); for (const s of [-.35, .35]) W.box(c - 2.8 + s - .04, c - 2.8 + s + .04, floor + 3.4, floor + H1 + S + .6, 1.7, 1.78, 0x1c2124); for (let y = floor + 3.7; y < floor + H1 + S; y += .55) W.box(c - 3.15, c - 2.45, y, y + .06, 1.71, 1.77, 0x1c2124); }
  }
  const floorless = x => x;
  const aabb = (f, u0, u1, y0, y1, v0, v1) => { const a = f(u0, y0, v0), b = f(u1, y1, v1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2])]; };
  function tank(u, v, top){ W.kind('iron'); const r = 2.9, y = top + 5.2; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){ W.bar([u + a * 2, top, v + b * 2], [u + a * 1.8, y, v + b * 1.8], .24, 0x1d2022); W.bar([u + a * 2, top + .4, v + b * 2], [u - b * 1.9, y - .6, v + a * 1.9], .1, 0x1d2022); }
    W.box(u - 2.6, u + 2.6, y - .3, y, v - 2.6, v + 2.6, 0x2a2622); W.kind('wood').lathe([[r, y], [r * 1.02, y + 2.6], [r * .96, y + 5.4]], u, v, 0x5a4230, 28); W.kind('iron'); for (const q of [.5, 1.7, 3, 4.6]) W.lathe([[r * 1.03, y + q], [r * 1.05, y + q + .09], [r * 1.03, y + q + .18]], u, v, 0x15181a, 28); W.lathe([[r * 1.12, y + 5.3], [.12, y + 7.6], [0, y + 8.2]], u, v, 0x2c3436, 28); }
  /* a shop: iron columns, plate glass, a panelled bulkhead, a recessed door, the board over it, an awning on some */
  function shop(f, yaw, u0, w, key, o, i){
    const y = floor, dark = o.front || pick([0x18302a, 0x3a1512, 0x1c2530, 0x2b1d12]), known = KEYS.includes(key), slot = known ? shopKeys.indexOf(key) : -1, dz = o.door ?? (i % 2 ? .22 : .78), dc = u0 + w * dz, dw = 2.6;
    W.at(f).kind('stone').box(u0, u0 + w, y, y + .25, -3, .5, 0x4a463f, 'd');
    W.kind('wood').box(u0, u0 + w, y + H1 - 1.9, y + H1, -.9, 0, dark, 'b');
    for (const c of [u0 + .35, u0 + w - .35]){ W.kind('iron').box(c - .35, c + .35, y + .2, y + H1, -.6, .16, dark, 'bd').box(c - .45, c + .45, y + .2, y + 1.1, -.6, .28, dark, 'bd').box(c - .48, c + .48, y + H1 - 2.4, y + H1 - 1.9, -.6, .34, dark, 'b'); }
    W.kind('stone').run([[0, y + H1 - .25], [.5, y + H1 - .1], [.62, y + H1 + .12], [0, y + H1 + .2]], u0, u0 + w, dark);
    const id = names.indexOf(key), r = signRect(id); W.kind('sign', slot >= 0 ? slot : 24); W.pane(u0 + .9, u0 + w - .9, y + H1 - 1.78, y + H1 - .3, .06, '#ffffff', r);
    const pane = (a, b) => { if (b - a < .8) return; W.kind('wood').box(a, b, y + .2, y + 1.5, -.5, -.1, dark, 'bd').box(a + .3, b - .3, y + .45, y + 1.25, -.1, -.02, dark, 'b'); const c = (a + b) / 2, q = f(c, y + 3.45, -.35); wins.push({ m: trs(q[0], q[1], q[2], 0, yaw, 0, b - a, 3.9, 1), y: y + 3.4, x: q[0], z: q[2], shop: slot >= 0 ? slot : 23 });
      W.kind('iron'); for (let j = 0, n = Math.max(1, Math.round((b - a) / 3)); j <= n; j++){ const c2 = a + (b - a) * j / n; W.box(c2 - .07, c2 + .07, y + 1.5, y + H1 - 1.9, -.36, -.18, dark, 'bd'); } W.box(a, b, y + 4.4, y + 4.55, -.36, -.18, dark, 'b'); };
    pane(u0 + .7, dc - dw / 2); pane(dc + dw / 2, u0 + w - .7);
    W.kind('wood').box(dc - 1.05, dc + 1.05, y + .25, y + 4.4, -2.1, -1.95, dark, 'bd').box(dc - dw / 2, dc - dw / 2 + .1, y, y + H1 - 1.9, -2.1, -.2, dark).box(dc + dw / 2 - .1, dc + dw / 2, y, y + H1 - 1.9, -2.1, -.2, dark); { const q = f(dc, y + 3.1, -1.93); wins.push({ m: trs(q[0], q[1], q[2], 0, yaw, 0, 1.5, 2, 1), y: y + 3, x: q[0], z: q[2], shop: slot >= 0 ? slot : 23 }); }
    if (key !== 'horns' && R() > .45){ const hex = pick([0x8a2a22, 0x20503f, 0x274463, 0x9a6a24]), ya = y + H1 - 2, yb = ya - 1.7, vb = 3.3; W.kind('awning'); const n = Math.round((w - 1.4) / .9), a = u0 + .7, b = u0 + w - .7; W.poly([[a, yb, vb], [b, yb, vb], [b, ya, .1], [a, ya, .1]], hex, [[0, 0], [n, 0], [n, 1], [0, 1]]); W.poly([[a, yb - .5, vb], [b, yb - .5, vb], [b, yb, vb], [a, yb, vb]], hex, [[0, 0], [n, 0], [n, 1], [0, 1]]); W.kind('iron').bar([a, yb, vb], [a, yb, 0], .07, 0x1c2124); W.bar([b, yb, vb], [b, yb, 0], .07, 0x1c2124); }
    if (key === 'horns') marquee(f, u0, w, slot); if (key === 'bass') globes(f, u0 + w * .5, slot); if (key === 'strum') pole(f, dc + dw / 2 + .9, slot);
  }
  /* the THEATRE's marquee: an iron canopy hung on chains, its edge a row of bulbs that chase */
  function marquee(f, u0, w, slot){ const y = floor + H1 - 1.2, v = 6.2, a = u0 + 1.2, b = u0 + w - 1.2; W.at(f).kind('iron').box(a, b, y, y + .35, 0, v, 0x3a1512).box(a - .1, b + .1, y - .1, y + 1.5, v - .1, v + .15, 0x5a1a14).box(a - .1, a + .1, y - .1, y + 1.5, 0, v, 0x5a1a14).box(b - .1, b + .1, y - .1, y + 1.5, 0, v, 0x5a1a14);
    W.kind('sign', slot).pane(a + 1, b - 1, y + .15, y + 1.3, v + .19, '#ffffff', signRect(names.indexOf('horns')));
    let i = 0; const bulb = (u, yy, vv) => { W.kind('bulb', slot); const g = .15; const c = 0xffd9a0, uv = [[i, 0], [i, 0], [i, 0], [i, 0]]; for (const q of [[[u - g, yy - g, vv + g], [u + g, yy - g, vv + g], [u + g, yy + g, vv + g], [u - g, yy + g, vv + g]], [[u - g, yy - g, vv - g], [u + g, yy - g, vv - g], [u + g, yy - g, vv + g], [u - g, yy - g, vv + g]], [[u + g, yy - g, vv - g], [u + g, yy - g, vv + g], [u + g, yy + g, vv + g], [u + g, yy + g, vv - g]], [[u - g, yy - g, vv - g], [u - g, yy - g, vv + g], [u - g, yy + g, vv + g], [u - g, yy + g, vv - g]]]) W.poly(q, c, uv); i++; };
    for (let u = a; u <= b + .01; u += .62){ bulb(u, y - .02, v + .22); bulb(u, y + 1.46, v + .22); } for (let q = v; q > .4; q -= .62) for (const u of [a - .2, b + .2]){ bulb(u, y - .02, q); bulb(u, y + 1.46, q); }
    for (let u = a + 1; u < b; u += 1.6) for (let q = 1; q < v; q += 1.6) bulb(u, y - .12, q);
    W.kind('iron'); for (const u of [a + .5, b - .5]) W.bar([u, y + 1.5, v - .4], [u, y + 6.5, .2], .13, 0x1c2124); }
  function globes(f, u, slot){ const y = floor + H1 + 2.6, v = 3; W.at(f).kind('iron').bar([u, y + 1.6, 0], [u, y + 1.6, v + .8], .16, 0x1c2124).bar([u, y + 3, 0], [u, y + 1.7, v], .09, 0x1c2124); for (const [a, b, c] of [[-.85, .3, v], [.85, .3, v], [0, -1.1, v]]){ W.kind('bulb', slot); W.lathe(Array.from({ length: 9 }, (_, i) => { const t = -Math.PI / 2 + Math.PI * i / 8; return [.62 * Math.cos(t), y + b + .62 * Math.sin(t)]; }), u + a, c, 0xd9a24a, 16); W.kind('iron').bar([u + a, y + b + .6, c], [u + a * .4, y + 1.6, c], .05, 0x1c2124); } }
  function pole(f, u, slot){ const y = floor + .4, v = .9; W.at(f).kind('iron').lathe([[.42, y], [.42, y + .5], [.3, y + .7]], u, v, 0xb9a27c, 16); const n = 12; for (let i = 0; i < n; i++){ W.kind('sign', slot); W.kind(i % 3 === 0 ? 'bulb' : 'wood', slot); W.lathe([[.27, y + .7 + i * .25], [.27, y + .95 + i * .25]], u, v, [0xb01c20, 0xf0e6d2, 0x24407a][i % 3], 14); } W.kind('iron').lathe([[.3, y + 3.7], [.44, y + 3.9], [.44, y + 4.1], [.3, y + 4.5], [.05, y + 4.9]], u, v, 0xb9a27c, 16); }
  /* a brownstone's ground floor: tall steps to the door, iron rails, windows either side */
  function stoop(f, yaw, w, o, bays, step){ const { wall, trim, kind = 'brick' } = o, y = floor; W.at(f).kind('stone').box(0, w, y, y + 2, -.8, .12, trim, 'bd').kind(kind).box(0, w, y + 5.7, y + H1, -.8, 0, wall, 'b'); const db = o.door ?? 0;
    for (let b = 0; b <= bays; b++){ const c = b * step, a = b ? c - step / 2 + 1.25 : 0, z = b < bays ? c + step / 2 - 1.25 : w; W.kind(kind).box(a, z, y + 2, y + 5.7, -.8, 0, wall, 'dub'); }
    for (let b = 0; b < bays; b++){ const c = (b + .5) * step; if (b !== db){ window_(f, yaw, c, y + 2.2, 2.5, 3.4, { k: -1, b }); continue; }
      W.kind('wood').box(c - 1.2, c + 1.2, y + 2, y + 5.7, -.8, -.6, 0x2b1610, 'b'); W.kind('stone').box(c - 1.75, c - 1.2, y + 2, y + 6, 0, .5, trim, 'b').box(c + 1.2, c + 1.75, y + 2, y + 6, 0, .5, trim, 'b').run([[0, y + 6], [.9, y + 6.1], [1, y + 6.5], [0, y + 6.7]], c - 2.1, c + 2.1, trim); { const q = f(c, y + 4.6, -.58); wins.push({ m: trs(q[0], q[1], q[2], 0, yaw, 0, 1.5, 1.5, 1), y: y + 4, x: q[0], z: q[2], shop: 23 }); }
      for (let i = 0; i < 7; i++) W.box(c - 1.9, c + 1.9, y, y + 2 - i * .285, i * .42, (i + 1) * .42, trim, 'db'); W.kind('iron'); for (const s of [-1.8, 1.8]){ W.bar([c + s, y + 3.4, 0], [c + s, y + 1.4, 2.9], .1, 0x14181a); for (let i = 0; i < 8; i++) W.bar([c + s, y + 2 - i * .285, .2 + i * .4], [c + s, y + 3.25 - i * .28, .2 + i * .4], .05, 0x14181a); } } }

  // ---- the plan: [side][block] houses from the cross street outwards. z runs away from the corner
  const PLAN = {
    L0: [ { w: 21, n: 6, bays: 6, kind: 'brick', wall: 0x7c3a2c, trim: 0xb49a78, hood: 3, belts: 3, cornice: 1.9, name: 1, shops: ['horns'], pilasters: 1, tank: 15 },
      { w: 17, n: 8, bays: 5, wall: 0x8a4a34, trim: 0x8d7a62, hood: 2, escape: [0, 2], shops: ['strum', '_1'], cornice: 1.3, tank: 9 }, { w: 15, n: 5, bays: 4, kind: 'stone', wall: 0x6d4a3a, trim: 0x86604a, hood: 1, cornice: 1.7, door: 3 },
      { w: 19, n: 7, bays: 5, kind: 'stone', iron: 1, wall: 0x7d8078, trim: 0x8f9388, pilasters: 1, ww: 2.9, wh: 3.7, shops: ['dulcimer'], cornice: 1.8 }, { w: 14, n: 6, bays: 4, wall: 0x5f2f2a, trim: 0x9a8468, hood: 2, escape: [1], shops: ['_2', 'bells'], tank: true }, { w: 18, n: 5, bays: 5, wall: 0x93603e, trim: 0xb49a78, hood: 1, shops: ['_4', '_5'] }, { w: 20, n: 7, bays: 6, wall: 0x7c3a2c, trim: 0x8d7a62, hood: 2, shops: ['_9', '_10'], tank: true } ],
    R0: [ { w: 19, n: 7, bays: 5, kind: 'glazed', wall: 0xb8bcae, trim: 0xa8a58c, hood: 1, belts: 2, cornice: 1.7, shops: ['marimba'], turret: 1 },
      { w: 16, n: 6, bays: 5, wall: 0x74382e, trim: 0x97805f, hood: 2, escape: [1, 3], shops: ['bass', 'kalimba'], cornice: 1.4, tank: 5 }, { w: 18, n: 9, bays: 5, kind: 'stone', iron: 1, wall: 0x84796a, trim: 0x9c917e, pilasters: 1, ww: 2.7, wh: 3.6, shops: ['belt'], cornice: 1.8, name: 1 },
      { w: 14, n: 5, bays: 4, kind: 'stone', wall: 0x5e4034, trim: 0x7d5a48, hood: 1, cornice: 1.6, door: 0, tank: true }, { w: 18, n: 7, bays: 6, wall: 0x8f5238, trim: 0x8d7a62, hood: 3, escape: [2], shops: ['staircase', 'drums'], tank: 6 }, { w: 19, n: 6, bays: 5, wall: 0x6a332b, trim: 0xb49a78, hood: 2, shops: ['_3', '_6'] }, { w: 20, n: 8, bays: 6, wall: 0x8a4a34, trim: 0x8d7a62, hood: 1, shops: ['_7', '_8'] } ],
    L1: [ { w: 20, n: 9, bays: 6, kind: 'glazed', wall: 0x9aa39a, trim: 0x8f9388, hood: 2, belts: 4, shops: ['_6', '_9'], cornice: 1.9, tank: true }, { w: 18, n: 6, bays: 5, wall: 0x7c3a2c, trim: 0x97805f, hood: 1, escape: [1], shops: ['_10', '_5'] }, { w: 22, n: 8, bays: 6, wall: 0x6a332b, trim: 0x8d7a62, hood: 2, escape: [3], shops: ['_4', '_2'], tank: true }, { w: 20, n: 7, bays: 6, wall: 0x8f5238, trim: 0xb49a78, hood: 3, shops: ['_8', '_1'] }, { w: 22, n: 10, bays: 6, wall: 0x74382e, trim: 0x97805f, hood: 1, shops: ['_3', '_7'], tank: true } ],
    R1: [ { w: 21, n: 7, bays: 6, wall: 0x7a4030, trim: 0xb49a78, hood: 3, belts: 2, shops: ['_4', '_1'], cornice: 1.9, name: 1 }, { w: 17, n: 10, bays: 5, kind: 'stone', iron: 1, wall: 0x7d8078, trim: 0x8f9388, pilasters: 1, ww: 2.7, wh: 3.6, shops: ['_2', '_5'], tank: true }, { w: 21, n: 6, bays: 6, wall: 0x8a4a34, trim: 0x8d7a62, hood: 2, escape: [2], shops: ['_9', '_6'] }, { w: 21, n: 8, bays: 6, wall: 0x5f2f2a, trim: 0x97805f, hood: 1, shops: ['_7', '_10'], tank: true }, { w: 22, n: 7, bays: 6, wall: 0x93603e, trim: 0xb49a78, hood: 2, shops: ['_8', '_3'] } ],
  };
  for (const [k, l] of Object.entries(PLAN)){ const left = k[0] === 'L', s = left ? -1 : 1, near = k[1] === '0'; let z = CROSS[near ? 0 : 1];
    l.forEach((o, i) => { o.id = k + i; const dir = near ? 1 : -1, f = frame(s * X, z, [0, dir], [-s, 0]); house(f, left ? Math.PI / 2 : -Math.PI / 2, o);
      if (i === 0) side(k, s, z, o); z += dir * (o.w + .05); }); }
  /* the corner houses turn the corner: a second front on the cross street */
  function side(k, s, z, o){ const near = k[1] === '0', V = near ? -1 : 1, w = 34, f = frame(s * X, z, [s, 0], [0, V]), yaw = near ? Math.PI : 0, top = floor + H1 + o.n * S, kind = o.kind || 'brick', step = w / 7; W.at(f).kind(kind);
    for (let q = 0; q < o.n; q++) for (let b = 0; b < 7; b++){ const c = (b + .5) * step, y = floor + H1 + q * S + 1.15, p = f(c, y + 1.65, .03); wins.push({ m: trs(p[0], p[1], p[2], 0, yaw, 0, 2.2, 3.3, 1), y: y + 1.6, x: p[0], z: p[2], k: q, b }); const g = f(c, y, .62); void g; frames.push(trs(...f(c, y, .1), 0, yaw, 0, 1, 1, 1)); }
    W.kind('stone').run([[0, top - .9], [.4, top - .8], [1.4, top + .3], [1.8, top + .9], [1.8, top + 1.3], [0, top + 1.5]], -.05, w, o.trim).run([[0, floor + H1 - .3], [.5, floor + H1 - .1], [.5, floor + H1 + .2], [0, floor + H1 + .3]], 0, w, o.trim);
    for (let i = 0; i < 4; i++){ const a = 1 + i * 8.2, p = f(a + 3.4, floor + 3.3, .05); wins.push({ m: trs(p[0], p[1], p[2], 0, yaw, 0, 6, 3.8, 1), y: floor + 3.3, x: p[0], z: p[2], shop: 23 }); W.kind('wood').box(a - .1, a + 6.9, floor + 5.5, floor + 6.9, 0, .2, 0x2b1d12, 'b'); W.kind('sign', 24).pane(a + .1, a + 6.7, floor + 5.65, floor + 6.75, .24, '#ffffff', signRect(names.indexOf(OTHERS[(nOther++) % OTHERS.length]))); }
    if (o.turret){ const cx = s * (X + .6), cz = z + .6, r = 4.4, g = (u, y, v) => [cx + u, y, cz + v], T = top + 3.5; W.at(g).kind(kind).lathe([[r, floor + H1 - .2], [r, T]], 0, 0, o.wall, 32); W.kind('stone'); for (let q = 0; q <= o.n; q++){ const y = floor + H1 + q * S; W.lathe([[r, y - .2], [r + .35, y - .1], [r + .4, y + .15], [r, y + .3]], 0, 0, o.trim, 32); }
      W.lathe([[.6, floor + H1 - 3.4], [2.2, floor + H1 - 2.4], [r * .8, floor + H1 - 1.1], [r + .2, floor + H1 - .2]], 0, 0, o.trim, 32); W.lathe([[r, T - .6], [r + .9, T], [r + 1, T + .5], [r + .5, T + .8]], 0, 0, o.trim, 32); W.kind('iron').lathe([[r + .7, T + .8], [r * .9, T + 2.6], [r * .62, T + 6.2], [r * .28, T + 10.4], [.18, T + 13]], 0, 0, 0x35564c, 32).lathe([[.1, T + 12.6], [.5, T + 13.3], [.1, T + 14], [.05, T + 16.5]], 0, 0, 0xb08a4a, 10);
      for (let q = 0; q < o.n; q++) for (let j = 0; j < 5; j++){ const a = (s > 0 ? Math.PI : 0) + (j - 2) * .72 - s * .55, y = floor + H1 + q * S + 1.3; const px = cx + Math.cos(a) * (r + .03), pz = cz + Math.sin(a) * (r + .03), ya = Math.atan2(Math.cos(a), Math.sin(a)); wins.push({ m: trs(px, y + 1.6, pz, 0, ya, 0, 1.75, 3.2, 1), y: y + 1.6, x: px, z: pz, k: q, b: j }); frames.push(trs(px - Math.cos(a) * .04, y, pz - Math.sin(a) * .04, 0, ya, 0, .8, .97, 1)); }
      boxes.push([cx - 5, cx + 5, floor + 4, T + 13, cz - 5, cz + 5]); } }

  // ---- kerbs, pavements, lamps, hydrants
  W.at(null); for (const s of [-1, 1]) for (const [z0, z1] of [[CROSS[0] + .5, 96], [-196, CROSS[1] - .5]]){ const a = s * NIGHT.KERB, b = s * (X + 1); W.kind('paving').box(Math.min(a, b), Math.max(a, b), floor - .1, floor + .34, z0, z1, 0x6c6860, 'd'); W.kind('stone').box(s > 0 ? a - .35 : a, s > 0 ? a : a + .35, floor - .1, floor + .38, z0, z1, 0x8a857a, 'd'); }
  const L = NIGHT.LAMP, lamps = []; for (let z = L.z0; z >= L.z1; z -= L.dz){ if (z < CROSS[0] + 1 && z > CROSS[1] - 1) continue; for (const s of [-1, 1]){ const u = s * L.x, y = floor + .3, t = L.y; lamps.push([u, t, z]);
    W.kind('iron').lathe([[.62, y], [.62, y + .4], [.5, y + .6], [.42, y + 1.5], [.5, y + 1.7], [.24, y + 1.9], [.2, t - 2.2], [.34, t - 2], [.2, t - 1.8], [.16, t - 1.1], [.42, t - .85]], u, z, 0x1a211f, 14).box(u - 1, u + 1, t - 2.6, t - 2.48, z - .06, z + .06, 0x1a211f);
    W.lathe([[.86, t + .85], [.2, t + 1.5], [.28, t + 1.62], [.06, t + 2]], u, z, 0x1a211f, 6); for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; W.bar([u + Math.cos(a) * .42, t - .85, z + Math.sin(a) * .42], [u + Math.cos(a) * .82, t + .85, z + Math.sin(a) * .82], .06, 0x1a211f); }
    W.kind('lamp', 0, 1.9).lathe([[.38, t - .8], [.74, t + .8]], u, z, 0xffc27a, 6); } }
  W.kind('iron'); for (const [x, z] of [[-40.6, 34], [40.7, 6]]) W.lathe([[.42, floor + .3], [.42, floor + .5], [.3, floor + .6], [.3, floor + 1.5], [.4, floor + 1.6], [.3, floor + 1.9], [.08, floor + 2.1]], x, z, 0x7a2018, 14).box(x - .55, x + .55, floor + 1.15, floor + 1.4, z - .14, z + .14, 0x7a2018);
  // washing across the street: what is left of the loom
  W.kind('iron'); const cloths = [0xb8402e, 0x2f6a8a, 0xd9a83c, 0x3f7a4c]; for (const [z, y, c0] of [[2, 50, 0]]){ const sag = u => y - 2.6 * (1 - (u / X) ** 2); for (let i = 0; i < 16; i++) W.kind('iron').bar([-X + i * X / 8, sag(-X + i * X / 8), z], [-X + (i + 1) * X / 8, sag(-X + (i + 1) * X / 8), z], .07, 0x9a9484);
    const put = (u, w, h, hex, j) => { const n = 5; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++){ const u0 = u + w * a / n, u1 = u + w * (a + 1) / n, t0 = b / n, t1 = (b + 1) / n, Y = (q, t) => sag(q) - t * h, S1 = t0 * t0, S2 = t1 * t1; const c = (q, t, s) => { W.kind('cloth', 0, s * 1.4, j); return [q, Y(q, t), z]; };
        const w4 = [[u0, t0, S1], [u1, t0, S1], [u1, t1, S2], [u0, t1, S2]]; for (const tri of [[0, 1, 2], [0, 2, 3]]){ const from = W.B.k.length; const pts = tri.map(i2 => c(...w4[i2])); W.poly(pts, hex); for (let i2 = 0; i2 < 3; i2++) W.B.k[from + i2 * 4 + 2] = w4[tri[i2]][2] * 1.4; } } };
    [[-39, 6], [-30.5, 4.4], [-23, 5.6], [18, 5], [27, 6.6]].forEach(([u, w], j) => put(u, w, j % 2 ? 6.4 : 4.6, cloths[(j + c0) % 4], j * 1.7)); }

  // ---- the avenue beyond: plain blocks, their windows in the shader; and taller towers behind the near roofs
  const far = (x0, x1, z0, z1, h, hex, id) => { W.at(null).kind('far', id); const face = (pts, w) => W.poly(pts, hex, [[0, 0], [w / 3.4, 0], [w / 3.4, h / S], [0, h / S]]); const y1 = floor + h; face([[x0, floor, z1], [x1, floor, z1], [x1, y1, z1], [x0, y1, z1]], x1 - x0); face([[x1, floor, z1], [x1, floor, z0], [x1, y1, z0], [x1, y1, z1]], z1 - z0); face([[x0, floor, z0], [x0, floor, z1], [x0, y1, z1], [x0, y1, z0]], z1 - z0); face([[x1, floor, z0], [x0, floor, z0], [x0, y1, z0], [x1, y1, z0]], x1 - x0); W.kind('stone').box(x0 - .8, x1 + .8, y1 - .6, y1 + 1, z0 - .8, z1 + .8, hex, 'd'); };
  const BR = [0x5a3328, 0x6a4a3c, 0x57504a, 0x44352f, 0x4d5450]; let id = 0;
  for (const s of [-1, 1]){ for (let z = -176; z > -940;){ const w = 18 + R() * 16, h = 28 + R() * 34; far(s > 0 ? X : -X - 40, s > 0 ? X + 40 : -X, z - w, z, h, pick(BR), ++id); z -= w + .1; } for (let z = 96; z < 420;){ const w = 20 + R() * 16; far(s > 0 ? X : -X - 40, s > 0 ? X + 40 : -X, z, z + w, 28 + R() * 30, pick(BR), ++id); z += w; }
    for (const [z0, z1] of [[-39.8, -8], [-100, -67.2]]) for (let a = X + 34.5; a < 290;){ const w = 18 + R() * 14; far(s > 0 ? a : -a - w, s > 0 ? a + w : -a, z0, z1, 26 + R() * 26, pick(BR), ++id); a += w; }      // the cross street
    for (let i = 0; i < 26; i++){ const z = 60 - i * 26 - R() * 12, a = X + 42 + R() * 90, w = 16 + R() * 20, h = 58 + R() * 62; far(s > 0 ? a : -a - w, s > 0 ? a + w : -a, z - w, z, h, pick(BR), ++id); if (i % 3 === 0) far(s > 0 ? a + w * .25 : -a - w * .75, s > 0 ? a + w * .75 : -a - w * .25, z - w * .75, z - w * .25, h + 14 + R() * 14, pick(BR), ++id); } }
  const body = new THREE.Mesh(W.geo(), cityMat); body.name = 'nightstreet:walls'; body.userData.boxes = boxes; body.frustumCulled = false; group.add(body);

  // ---- the window frames: a sill, a surround, two sashes (instanced)
  const f1 = writer(), T = 0x8f8068, D = 0x1c1a17, w = 2.2, h = 3.3; f1.kind('stone').run([[0, -.34], [.34, -.28], [.40, -.06], [0, 0]], -w / 2 - .25, w / 2 + .25, T); f1.kind('wood'); for (const u of [-w / 2, w / 2 - .14]) f1.box(u, u + .14, 0, h, -.62, -.34, D, 'b'); f1.box(-w / 2, w / 2, h - .14, h, -.62, -.34, D, 'b').box(-w / 2, w / 2, 0, .16, -.62, -.34, D, 'b').box(-w / 2, w / 2, h * .5 - .06, h * .5 + .06, -.6, -.42, D, 'b').box(-.04, .04, h * .5, h, -.6, -.46, D, 'b');
  const inst = (geo, l, name) => { const m = new THREE.InstancedMesh(geo, cityMat, l.length); l.forEach((q, i) => m.setMatrixAt(i, q)); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.name = name; m.userData.boxes = []; group.add(m); return m; };
  inst(f1.geo(), frames, 'nightstreet:frames');
  // ---- the fire escapes: one landing + one flight, instanced up the wall
  const e = writer(), I = 0x1e2628, EW = 3.4, ED = 1.8; e.kind('iron'); for (let i = 0; i <= 9; i++) e.box(-EW, EW, 0, .07, .12 + i * .185, .20 + i * .185, I); e.box(-EW, EW, -.12, .1, ED - .06, ED + .04, I).box(-EW, -EW + .08, -.12, .1, 0, ED, I).box(EW - .08, EW, -.12, .1, 0, ED, I);
  for (const y of [.75, 1.4]) e.box(-EW, EW, y, y + .07, ED - .03, ED + .03, I).box(-EW, -EW + .06, y, y + .07, 0, ED, I).box(EW - .06, EW, y, y + .07, 0, ED, I); for (let i = 0; i <= 22; i++) e.box(-EW + i * EW / 11 - .025, -EW + i * EW / 11 + .025, 0, 1.45, ED - .025, ED + .025, I); for (let i = 1; i < 6; i++) for (const s of [-EW + .03, EW - .03]) e.box(s - .025, s + .025, 0, 1.45, i * ED / 6 - .025, i * ED / 6 + .025, I);
  for (const u of [-EW + .4, EW - .4]) e.bar([u, 0, ED - .2], [u, -1.4, .02], .1, I); for (let i = 0; i < 13; i++){ const t = i / 13; e.box(-2.6 + t * 4.4 - .02, -2.6 + t * 4.4 + .36, t * S, t * S + .05, .75, 1.5, I); } for (const v of [.74, 1.5]){ e.bar([-2.6, 0, v], [1.8, S, v], .09, I, .16); e.bar([-2.6, 1.2, v], [1.8, S + 1.2, v], .05, I); }
  inst(e.geo(), escapes.map(q => q.m), 'nightstreet:escapes');

  // ---- who lives where. Four in five answer the right hand (the pitch of their height), in the lower storeys half answer the left as well, down in the water
  const H = rng(24); let hero = 0; const heroes = wins.filter(q => q.shop === undefined && q.z > -38 && q.z < 34 && q.k >= 1 && q.k <= 3 && Math.abs(q.x) < X + 1); const every = Math.max(1, Math.floor(heroes.length / 13)); const isHero = new Set(heroes.filter((_, i) => i % every === 3));
  /* THE DANCERS: a cakewalk couple in one window on each wall that the film goes to (the right wall over STARK's, the left by the fire
     escape), each pair in its own phase (0 … 7: nightstreet-people.js). Next door: a pianist's back, a cat and a plant, a woman with a fan */
  const dance = new Map(); for (const [sx, y, z, n] of [[1, 15.1, 7.6, 0], [1, 15.1, 4, 12], [1, 15.1, 11.2, 8], [-1, 20.3, -3.7, 3], [-1, 20.3, -7.1, 10], [-1, 20.3, -.3, 11]]){ let b = null, bd = 9; for (const q of wins){ if (q.shop !== undefined || q.x * sx < X - 1 || q.x * sx > X + 1) continue; const d = Math.abs(q.y - y) + Math.abs(q.z - z); if (d < bd){ bd = d; b = q; } } if (b) dance.set(b, n); }
  const a = new Float32Array(wins.length * 4); wins.forEach((q, i) => { let r = -1, l = -1, sil = -1; const sd = H();
    if (q.shop !== undefined){ r = 100 + q.shop; l = q.x < 0 ? Math.floor(H() * NB) : NB + Math.floor(H() * (NL - NB)); if (q.z < CROSS[1]) l = -1; }
    else if (dance.has(q)) sil = dance.get(q);
    else if (isHero.has(q)){ sil = [8, 10, 11, 9, 12, 14, 13][hero++ % 7]; }
    else { if (q.k <= 2 && H() < .55) l = q.x < 0 ? Math.floor(H() * NB) : NB + Math.floor(H() * (NL - NB));
      if (H() < .8) r = Math.max(0, Math.min(NR - 1, Math.round(heightOf(q.y) * (NR - 1) + (H() - .5) * .8))); }
    a.set([r, l, sd, sil], i * 4); });
  const gw = new THREE.PlaneGeometry(1, 1); gw.setAttribute('aW', new THREE.InstancedBufferAttribute(a, 4)); const glass = new THREE.InstancedMesh(gw, winMat, wins.length); wins.forEach((q, i) => glass.setMatrixAt(i, q.m)); glass.frustumCulled = false; glass.name = 'nightstreet:windows'; glass.userData.boxes = []; group.add(glass);
  return { group, lamps, boxes, stats: { windows: wins.length, tris: W.tris, escapes: escapes.length } };
}
