import * as THREE from 'three';
import { canvasTex } from './common.js';
/* THE BUILDER'S KIT: everything the street is made of is written into one buffer per draw (nightstreet-shade.js
   cityMaterial reads it): boxes, mouldings, tubes and turned things, each vertex with its colour and its KIND. */
export const KIND = { stone: 0, brick: 1, iron: 2, glazed: 3, wood: 4, sign: 5, awning: 6, lamp: 7, train: 8, far: 9, cloth: 10, paving: 11, bulb: 12, glass: 13 };
const _c = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
const lin = {}; const rgb = hex => lin[hex] ||= (_c.set(hex), [_c.r, _c.g, _c.b]);
/** a frame on a wall: u along it, y up, v out of it. o = [x, z] of u = 0; U, V = unit [x, z] */
export const frame = (x, z, U, V) => (u, y, v) => [x + U[0] * u + V[0] * v, y, z + U[1] * u + V[1] * v];
export const ID = (u, y, v) => [u, y, v];
export function writer(){
  const B = { p: [], n: [], c: [], k: [], uv: [] };
  let F = ID, K = [0, 0, 0, 0];
  const push = (q, n, c, uv) => { B.p.push(q[0], q[1], q[2]); B.n.push(n[0], n[1], n[2]); B.c.push(c[0], c[1], c[2]); B.k.push(K[0], K[1], K[2], K[3]); B.uv.push(uv[0], uv[1]); };
  const poly = (pts, hex, uvs) => { const w = pts.map(p => F(...p)), c = rgb(hex); _a.set(...w[1]).sub(_n.set(...w[0])); _b.set(...w[2]).sub(_n); _n.copy(_a).cross(_b).normalize(); const n = [_n.x, _n.y, _n.z];
    for (let i = 1; i + 1 < w.length; i++) for (const j of [0, i, i + 1]) push(w[j], n, c, uvs ? uvs[j] : [0, 0]); };
  const W = {
    B,
    at(f){ F = f || ID; return W; },
    kind(name, slot = 0, a = 0, b = 0){ K = [KIND[name], slot, a, b]; return W; },
    poly,
    /** a box in the frame; skip: faces not wanted ('d' down, 'u' up, 'b' back (−v), 'f' front, 'l' −u, 'r' +u) */
    box(u0, u1, y0, y1, v0, v1, hex, skip = ''){ const has = s => !skip.includes(s), flip = handed(F); const q = (a, b, c, d) => flip ? poly([d, c, b, a], hex) : poly([a, b, c, d], hex);
      if (has('f')) q([u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1]); if (has('b')) q([u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0]);
      if (has('r')) q([u1, y0, v1], [u1, y0, v0], [u1, y1, v0], [u1, y1, v1]); if (has('l')) q([u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0]);
      if (has('u')) q([u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [u0, y1, v0]); if (has('d')) q([u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1]); return W; },
    /** a flat picture on the wall, uv 0..1 (or a given rect) */
    pane(u0, u1, y0, y1, v, hex = '#ffffff', r = [0, 0, 1, 1]){ const f = handed(F), P = [[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], m = mirrored(F), T = m ? [[r[2], r[1]], [r[0], r[1]], [r[0], r[3]], [r[2], r[3]]] : [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
      f ? poly([...P].reverse(), hex, [...T].reverse()) : poly(P, hex, T); return W; },
    /** a moulding: a profile [[v, y], …] (outside, bottom to top) run from u0 to u1, its ends closed */
    run(prof, u0, u1, hex){ const f = handed(F); for (let i = 0; i + 1 < prof.length; i++){ const [v0, y0] = prof[i], [v1, y1] = prof[i + 1], q = [[u0, y0, v0], [u1, y0, v0], [u1, y1, v1], [u0, y1, v1]]; poly(f ? q.reverse() : q, hex); }
      for (const u of [u0, u1]) poly(prof.map(([v, y]) => [u, y, v]).concat([[u, prof.at(-1)[1], prof[0][0] - .01]]), hex); return W; },
    /** a bar of square section between two points */
    bar(a, b, w, hex, w2 = w){ const A = new THREE.Vector3(...F(...a)), Z = new THREE.Vector3(...F(...b)), d = Z.clone().sub(A).normalize(), s = Math.abs(d.y) > .95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), u = d.clone().cross(s).normalize().multiplyScalar(w / 2), v = d.clone().cross(u).normalize().multiplyScalar(w2 / 2);
      const old = F; F = ID; const c = (P, i, j) => { const q = P.clone().addScaledVector(u, i).addScaledVector(v, j); return [q.x, q.y, q.z]; }, R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++){ const [p, q] = R[i], [r, t] = R[(i + 1) % 4]; poly([c(A, p, q), c(A, r, t), c(Z, r, t), c(Z, p, q)].reverse(), hex); }
      F = old; return W; },
    /** a turned thing: a profile [[r, y], …] about the vertical through (u, v), n sides, smooth */
    lathe(prof, u, v, hex, n = 20, a0 = 0, a1 = Math.PI * 2){ const c = rgb(hex);
      for (let i = 0; i + 1 < prof.length; i++){ const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / L, ny = (r0 - r1) / L;
        for (let j = 0; j < n; j++){ const t0 = a0 + (a1 - a0) * j / n, t1 = a0 + (a1 - a0) * (j + 1) / n, P = (r, t, y) => F(u + Math.cos(t) * r, y, v + Math.sin(t) * r), o = F(0, 0, 0), D = t => { const q = F(Math.cos(t) * nr, 0, Math.sin(t) * nr); return [q[0] - o[0], ny, q[2] - o[2]]; };
          const A = P(r0, t0, y0), Bp = P(r0, t1, y0), C = P(r1, t1, y1), E = P(r1, t0, y1), nA = D(t0), nB = D(t1), uA = [j / n * 6, 0], uB = [(j + 1) / n * 6, 0];
          push(A, nA, c, uA); push(Bp, nB, c, uB); push(C, nB, c, uB); push(A, nA, c, uA); push(C, nB, c, uB); push(E, nA, c, uA); } }
      return W; },
    geo(){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(B.k, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2)); return g; },
    get tris(){ return B.p.length / 9; },
  };
  return W;
}
// does the frame flip handedness (u × y → −v)? A mirrored frame: its text must be turned back too
function handed(F){ const o = F(0, 0, 0), u = F(1, 0, 0), v = F(0, 0, 1), ux = u[0] - o[0], uz = u[2] - o[2], vx = v[0] - o[0], vz = v[2] - o[2]; return ux * vz - uz * vx < 0; }
const mirrored = handed;

/* ---- the SIGN PAINTER: one atlas of boards (2 columns, 10 rows), gilt and white on black, oxblood and green ---- */
export const SHOPS = { dulcimer: 'PIANOS & ORGANS', belt: 'STARK · SHEET MUSIC', bass: 'LOANS · PAWNBROKER', horns: 'THE CORNET THEATRE', marimba: 'HOTEL MARIMBA', strum: 'BARBER · BANJOS', bells: 'CLOCKS MENDED', kalimba: 'UMBRELLAS',
  staircase: 'STAIRS & RAILINGS', drums: 'BRUSHES & BROOMS', _1: 'OYSTERS', _2: 'HATS', _3: 'S. JOPLIN · LESSONS', _4: 'BAKERY', _5: 'TAILOR', _6: 'TICKETS', _7: 'GLOVES', _8: 'LAUNDRY', _9: 'CIGARS', _10: 'GROCER' };
const ROWS = 10; export const signRect = i => { const c = i % 2, r = Math.floor(i / 2); return [c / 2 + .002, 1 - (r + 1) / ROWS + .004, (c + 1) / 2 - .002, 1 - r / ROWS - .004]; };
export function signAtlas(){
  const INK = [['#16100c', '#e8b75e'], ['#4a1410', '#f3dfb4'], ['#12302a', '#f0d592'], ['#efe2c4', '#5a1a12'], ['#1b2436', '#f0cf86']];
  return canvasTex(2048, 1280, (x, w, h) => { const rh = h / ROWS, cw = w / 2; Object.values(SHOPS).forEach((t, i) => { const X = (i % 2) * cw, Y = Math.floor(i / 2) * rh, [bg, ink] = INK[(i * 3 + (i >> 2)) % 5];
    x.fillStyle = bg; x.fillRect(X, Y, cw, rh); x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(X + 12, Y + 12, cw - 24, rh - 24); x.lineWidth = 1.5; x.strokeRect(X + 20, Y + 20, cw - 40, rh - 40);
    let s = 74; const font = () => { x.font = `700 ${s}px "Bodoni 72", "Didot", "Playfair Display", Georgia, serif`; }; font(); const m = x.measureText(t)?.width || 600; s = Math.min(74, s * (cw - 110) / m); font(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(0,0,0,.5)'; x.fillText(t, X + cw / 2 + 4, Y + rh / 2 + 7); x.fillStyle = ink; x.fillText(t, X + cw / 2, Y + rh / 2 + 3); }); });
}

/* ---- the PAPER PEOPLE: 8 × 2 cells, black on clear. Row 1 (top): one couple in eight poses of a cakewalk; row 0:
   a pianist, a reader, a woman with a fan, a cornet player, a cat, a man shaving, a child at the glass, a dressmaker ---- */
export function peopleAtlas(){
  const S = 256; return canvasTex(S * 8, S * 2, (x) => {
    x.strokeStyle = x.fillStyle = '#000'; x.lineCap = x.lineJoin = 'round';
    const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
    const blob = (cx, cy, rx, ry = rx, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, 7); x.fill(); };
    const shape = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.closePath(); x.fill(); };
    const cell = (i, r, f) => { x.save(); x.beginPath(); x.rect(i * S, r * S, S, S); x.clip(); x.translate(i * S, r * S); f(); x.restore(); };
    for (let i = 0; i < 8; i++) cell(i, 0, () => { const p = i / 8 * Math.PI * 2, bob = 5 * Math.abs(Math.sin(p)), k = Math.sin(p), lean = -10;   // they lean back and step high
      const mx = 88, my = 128 + bob; line(24, mx + lean, my - 46, mx, my + 16); blob(mx + lean - 1, my - 40, 17, 22, -.2); blob(mx + lean - 4, my - 78, 12, 14); x.fillRect(mx + lean - 21, my - 96, 34, 5); x.fillRect(mx + lean - 14, my - 120, 21, 26);
      const leg = (a, w) => { const kx = mx + 16 + 26 * a, ky = my + 52 - 30 * Math.max(0, a); line(13, mx, my + 14, kx, ky); line(10, kx, ky, kx + 6 + 14 * Math.max(0, a), ky + 46 - 6 * Math.max(0, a)); line(9, kx + 6 + 14 * Math.max(0, a), ky + 46 - 6 * Math.max(0, a), kx + 22 + 16 * Math.max(0, a), ky + 44 - 12 * Math.max(0, a)); void w; }; leg(k, 1); leg(-k, 1);
      shape(mx - 14, my - 10, mx - 34, my + 14, mx - 26, my + 34, mx - 8, my + 30, mx + 4, my + 10);                                        // coat tails
      line(9, mx + lean, my - 52, mx - 34, my - 30 - 8 * k, mx - 48, my - 62 - 10 * k); line(3.5, mx - 48, my - 100 - 10 * k, mx - 48, my - 20 - 10 * k);     // the cane, held up
      const wx = 168, wy = 128 + bob; line(9, mx + lean, my - 50, (mx + wx) / 2, my - 36, wx - 8, wy - 48);                               // arm in arm
      line(17, wx - 6, wy - 46, wx, wy + 2); blob(wx - 6, wy - 42, 14, 19, -.15); blob(wx - 9, wy - 76, 11, 13); blob(wx - 9, wy - 90, 26, 6, -.12); blob(wx - 2, wy - 97, 13, 8, -.1); line(4, wx + 6, wy - 100, wx + 22, wy - 114, wx + 30, wy - 104);
      shape(wx - 10, wy - 4, wx - 34 + 8 * k, wy + 50, wx - 40 + 12 * k, wy + 112, wx + 10, wy + 122, wx + 58 + 8 * k, wy + 108, wx + 46, wy + 40, wx + 30, wy + 6, wx + 18, wy - 12, wx + 8, wy - 4);
      line(8, wx, wy - 50, wx + 30, wy - 40 + 6 * k, wx + 44, wy - 66 + 8 * k); });
    cell(0, 1, () => { x.fillRect(20, 92, 58, 164); x.fillRect(66, 146, 34, 14); x.fillRect(28, 78, 44, 6); line(30, 168, 128, 160, 196); blob(166, 122, 20, 28); blob(158, 74, 17, 20); shape(140, 66, 144, 46, 162, 48, 182, 50, 178, 74); line(12, 162, 112, 132, 144, 98, 142); line(12, 168, 116, 140, 152, 104, 144); x.fillRect(136, 208, 60, 10); line(8, 146, 214, 142, 256); line(8, 188, 214, 192, 256); });
    cell(1, 1, () => { blob(130, 150, 34, 52); blob(128, 78, 18, 22); x.fillRect(100, 58, 56, 6); x.fillRect(110, 34, 36, 26); shape(76, 150, 100, 130, 126, 146, 152, 130, 180, 150, 180, 170, 176, 190, 152, 176, 126, 190, 100, 176, 80, 190, 76, 170, 76, 150); x.fillRect(90, 180, 80, 80); });
    cell(2, 1, () => { shape(96, 256, 92, 176, 112, 140, 104, 108, 126, 100, 150, 104, 146, 140, 170, 180, 166, 256); blob(126, 72, 17, 21); blob(126, 50, 22, 14); blob(140, 40, 10, 9); line(12, 110, 112, 84, 142, 88, 104); x.beginPath(); x.moveTo(88, 108); x.arc(88, 108, 42, -2.7, -.9); x.closePath(); x.fill(); });
    cell(3, 1, () => { shape(92, 256, 88, 160, 100, 116, 126, 104, 152, 116, 164, 160, 160, 256); blob(122, 78, 17, 21); line(11, 104, 122, 82, 128, 80, 96); line(11, 146, 122, 110, 134, 76, 100); line(7, 104, 88, 44, 92); shape(46, 92, 34, 90, 24, 72, 24, 92, 24, 112, 34, 96, 46, 96); x.lineWidth = 6; x.beginPath(); x.ellipse(76, 98, 16, 9, 0, 0, 7); x.stroke(); });
    cell(4, 1, () => { x.fillRect(0, 232, 256, 24); shape(92, 234, 84, 176, 118, 156, 150, 150, 158, 190, 164, 220, 158, 234); blob(112, 140, 21, 19); shape(94, 132, 92, 112, 98, 112, 108, 120, 110, 126); shape(116, 124, 124, 112, 130, 112, 134, 124, 132, 136); line(9, 156, 226, 196, 222, 200, 190, 186, 176); });
    cell(5, 1, () => { shape(96, 256, 90, 170, 104, 122, 128, 112, 154, 122, 166, 170, 160, 256); blob(124, 82, 18, 22); line(12, 146, 128, 176, 146, 146, 96); line(5, 146, 96, 134, 88); line(12, 104, 128, 78, 160, 84, 190); x.lineWidth = 7; x.beginPath(); x.ellipse(56, 90, 16, 24, 0, 0, 7); x.stroke(); });
    cell(6, 1, () => { x.fillRect(0, 226, 256, 30); shape(100, 230, 96, 190, 112, 172, 128, 164, 146, 172, 160, 190, 156, 230); blob(128, 142, 22, 23); line(10, 106, 182, 84, 160, 82, 128); blob(82, 122, 9, 12); line(10, 150, 182, 168, 206, 160, 226); });
    cell(7, 1, () => { line(6, 74, 256, 74, 190); shape(44, 206, 60, 160, 56, 130, 50, 100, 74, 96, 98, 100, 92, 130, 88, 160, 104, 206); blob(74, 86, 6, 8); shape(136, 256, 132, 176, 150, 140, 142, 112, 162, 104, 182, 110, 178, 142, 200, 180, 196, 256); blob(160, 78, 16, 20); blob(168, 62, 16, 12); line(11, 148, 118, 120, 138, 98, 126); }); }, { mips: true });
}
