import { describe, it, expect } from 'vitest';
import { ALBUM, ORDER } from '../src/album/index.js';
import { heroPlan, heroAt } from '../src/album/hero.js';
import { SONGS } from '../src/songs/index.js';
import { layoutJuggler, solveJuggler, assembleJuggler, ballAt } from '../src/juggle.js';

/* THE ALBUM: the gold marble's way in and out is one unbroken, honest path around the belt's own plan. */
const step = (h, V, t) => { const q = heroAt(h, t); return q && !q.gone ? q : q ? null : ballAt(V, h.ball, Math.max(0, t)); };
function path(S, label){
  const L = layoutJuggler(S); assembleJuggler(L, solveJuggler(L)); const V = L.voices[0], h = heroPlan(V, t => Math.max(0, t), L.P, -12);
  it(`${label}: the marble never jumps, lands at rest on its magnet, and is gone before the loop is`, () => {
    let a = null; const dt = 1 / 240;
    for (let t = h.t0 + 1e-6; t < h.te; t += dt){ const q = step(h, V, t); if (a) expect(Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z), `t ${t.toFixed(3)}`).toBeLessThan(.35); a = q; }
    const top = heroAt(h, h.td - 1e-6); expect(Math.abs(top.vy)).toBeLessThan(.01); expect(Math.hypot(top.x - h.D.x, top.y - h.D.y, top.z - h.D.z)).toBeLessThan(.01);
    expect(h.te).toBeLessThanOrEqual(h.P + .02);
  });
}
describe('the marble', () => {
  path({ bpm: 100, scale: ['C'], melody: [['A4', 1.5], ['D5', .5], ['C#5', 1], ['A4', 1], ['B4', 3], ['F#4', 1], ['D5', 4]] }, 'a small tune');
  for (const [k, S] of Object.entries(ALBUM)) path(S, k);
});
describe('the album', () => {
  it('is in order, and no track hides a catalog song', () => { expect(Object.keys(ALBUM)).toEqual(ORDER.filter(k => ALBUM[k])); for (const k of ORDER) expect(SONGS[k], k).toBeUndefined(); });
  for (const [k, S] of Object.entries(ALBUM)) it(`${k}: the lock rule`, () => {
    const sum = l => l.reduce((a, e) => a + e[1], 0), T = sum(S.melody);
    for (const v of [S.alto, S.bass]) if (v) expect(sum(Array.isArray(v) ? v : v.notes) + (v.delay || 0)).toBeCloseTo(T, 6);
    expect(S.album.n).toBe(ORDER.indexOf(k) + 1); expect(S.film?.length, 'cameras').toBeGreaterThan(8);
  });
});
