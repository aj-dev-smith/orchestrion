import { describe, it, expect } from 'vitest';
import { curveAt, fadeAt, masterFilm } from '../src/film/master.js';
/* a film's mastering (src/film/master.js): song.master, applied to the whole rendered loop */
const SR = 8000, at = b => .5 + b * .5;
const tone = (secs, l = .3, r = l) => { const n = SR * secs, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++){ const s = Math.sin(i / SR * 2 * Math.PI * 440); L[i] = l * s; R[i] = r * s; } return [L, R]; };
const peak = (x, a, b) => { let m = 0; for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) m = Math.max(m, Math.abs(x[i])); return m; };

describe('the master', () => {
  it('a curve is straight lines between its points, flat outside them, 0 dB when there is none', () => {
    const c = [[4, -6], [0, 0]];
    expect(curveAt(c, -9)).toBe(0); expect(curveAt(c, 2)).toBe(-3); expect(curveAt(c, 9)).toBe(-6);
    for (const bad of [undefined, null, 5, [], [['x', 1]]]) expect(curveAt(bad, 1)).toBe(0);
  });
  it('the gain lands on the song\'s own beats', () => {
    const [L] = masterFilm(tone(4), SR, { gain: [[0, 0], [2, 0], [2.01, -20], [9, -20]] }, at);
    expect(peak(L, .5, 1.4)).toBeCloseTo(.3, 2); expect(peak(L, 1.7, 3.9)).toBeCloseTo(.03, 3);
  });
  it('nothing to say = nothing done; the ceiling holds whatever the curve asks for', () => {
    const [L] = masterFilm(tone(2), SR, {}, at); expect(peak(L, 0, 2)).toBeCloseTo(.3, 4);
    const [A, B] = masterFilm(tone(2, .8, .1), SR, { gain: [[0, 9]], width: [[0, 6]] }, at); expect(Math.max(peak(A, 0, 2), peak(B, 0, 2))).toBelessThanOrEqual(.7701);
  });
  it('the key is heard before the first note, and only then', () => {
    const [L] = masterFilm(tone(4, 0), SR, { wind: [.1, .06, 4] }, at);
    expect(peak(L, .1, .4)).toBeGreaterThan(.02); expect(peak(L, .7, 4)).toBeLessThan(.001);
  });
  it('the picture goes to black at the very end', () => { expect(fadeAt(5, 1.2)).toBe(1); expect(fadeAt(0, 1.2)).toBe(0); expect(fadeAt(.6, 1.2)).toBeLessThan(1); expect(fadeAt(0, undefined)).toBe(1); });
});
