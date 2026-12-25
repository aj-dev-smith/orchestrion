import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/kalimba/index.js';
import { fitPart, makeLane, laneAt, places, tineLen, g, S, D_MAX, APEX, F_MAX, MIN_GAP, LO, HI, MAX_LANES } from '../src/instruments/kalimba/solve.js';
import { eventTimes, lanesByNote } from '../src/instruments/clock.js';
import { noteNum, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Kalimba — its own honesty suite: the throw leaves the spoon on the beat at the solved speed, marble
   and tine move as one while they touch, nothing passes through anything, long gaps wait cocked. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const demo = Object.values(lanesByNote(eventTimes(fitPart(M.demo.part).events, { rollT: ROLL_T, beat })))
  .map(ev => makeLane(ev.map(e => e.t), ev.map(e => e.vel), P));
const stress = [makeLane([...Array.from({ length: 14 }, (_, i) => ROLL_T + i * MIN_GAP), ROLL_T + 5, ROLL_T + 5.4, ROLL_T + 6.6], [], P)];
const all = [...demo, ...stress];

describe('Kalimba — the solve is honest', () => {
  it('at every strike the marble leaves the spoon on the rest line at exactly the solved launch speed', () => {
    for (const L of all) L.L.s.forEach((s, i) => {
      const v0 = g * L.F[i] / 2, before = laneAt(L, s + P - 1e-7, START), on = laneAt(L, s + P + 1e-9, START);
      expect(before.tine).toBeCloseTo(0, 5); expect(before.ball).toBeCloseTo(0, 5); expect(before.vy).toBeCloseTo(v0, 4);
      expect(on.ball).toBeCloseTo(0, 6); expect(on.vy).toBeCloseTo(v0, 5);
    });
  });
  it('the marble rests in the spoon or flies above it, never through it, never over the apex', () => {
    let gap = 1, stuck = 0, hi = 0, lo = 0;
    for (const L of all) for (let t = -2.4; t < P + 6; t += .0017){
      const a = laneAt(L, t, START);
      if (a.mode === 'air') gap = Math.min(gap, a.ball - a.tine); else stuck = Math.max(stuck, Math.abs(a.ball - a.tine));
      hi = Math.max(hi, a.ball); lo = Math.min(lo, a.tine);
    }
    expect(gap).toBeGreaterThanOrEqual(-1e-6); expect(stuck).toBe(0);
    expect(hi).toBeLessThanOrEqual(APEX + 1e-9); expect(lo).toBeGreaterThanOrEqual(-D_MAX - 1e-9);
  });
  it('is continuous in place, and in speed through the throw and the catch', () => {
    const dt = 1e-3;
    let dx = 0, dv = 0;
    for (const L of all) for (let t = START, a = laneAt(L, t, START); t < P + 6; t += dt){
      const b = laneAt(L, t + dt, START);
      dx = Math.max(dx, Math.abs(b.ball - a.ball)); dv = Math.max(dv, Math.abs(b.vy - a.vy)); a = b;
    }
    expect(dx).toBeLessThanOrEqual(g * F_MAX / 2 * dt * 1.02);
    expect(dv).toBeLessThan(.2);                            // (the catch and the throw peak at D·ω² ≈ 165 u/s²)
  });
  it('waits cocked on its latch: through the count-in, and through every long gap', () => {
    for (const L of demo){
      const a = laneAt(L, -2.4, START);
      expect(a.armed && a.mode === 'cocked' && a.latch === 1).toBe(true);
      L.L.gaps.forEach((gap, i) => {
        if (gap < F_MAX + 2 * S + .3) return;
        const h = laneAt(L, L.L.s[i] + P + gap - S - .02, START);
        expect(h.mode).toBe('cocked'); expect(h.vy).toBe(0);
        expect(h.tine).toBeCloseTo(-L.D[(i + 1) % L.D.length], 3);
      });
    }
  });
  it('tines: shorter = higher, each in its own place, the lowest in the middle', () => {
    expect(tineLen('C6')).toBeLessThan(tineLen('C5'));
    for (let n = 1; n <= MAX_LANES; n++){ const p = places(n); expect(new Set(p).size).toBe(n); expect(Math.abs(p[0])).toBeLessThanOrEqual(.5); expect(Math.max(...p.map(Math.abs))).toBe((n - 1) / 2); }
  });
});

describe('Kalimba — fits any input', () => {
  it('garbage and 500 random events never throw', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5]];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    const many = Array.from({ length: 500 }, (_, i) => [(i * 7919 % 1600) / 100, ['C', 'D', 'E', 'F#', 'G#', 'A#'][i % 6] + (3 + i % 4), ((i * 31) % 100) / 100 + .01]);
    const I = M.make({ envMap: null, glowTex: null, THREE }), warn = console.warn;
    console.warn = () => {};
    try {
      for (const part of [garbage, many, [], undefined]){
        I.build(part, { rollT: ROLL_T, beat, P, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
        for (let t = -2.4; t < P; t += .1) I.update(t, P, .1, { started: true, skipStrikes: false, onStrike(){} });
      }
    } finally { console.warn = warn; }
  });
});
