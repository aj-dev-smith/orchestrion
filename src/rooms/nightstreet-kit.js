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
