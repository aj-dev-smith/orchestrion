import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/theremin/index.js';
import { fitPart, makeLine, lineAt, pitchOf, parseId, idsOf, slideT, xOf, A_MAX, HURRY, HOVER, HOLD_MAX, ID_CAP, LO, HI, SPX } from '../src/instruments/theremin/solve.js';
import { eventTimes } from '../src/instruments/clock.js';
import { noteNum, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Theremin — its own honesty suite: the marble is on the note, at rest, exactly on the beat; a slide is
   real travel within the motor's limit; and the voice sings where the marble is. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const lineOf = (part, b = beat, p = P) => makeLine(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat: b }), p);
const demo = lineOf(M.demo.part);

describe('Theremin — the solve is honest', () => {
  it('at every beat the marble is exactly on its note, floating, and not moving', () => {
    demo.L.s.forEach((s, i) => {
      const a = lineAt(demo, s + P + 1e-9, START), b = lineAt(demo, s + P - 1e-4, START);
      expect(a.x).toBeCloseTo(xOf(demo.notes[i].n), 6); expect(a.h).toBeGreaterThan(.3);
      expect(Math.abs(a.x - b.x) / 1e-4).toBeLessThan(.01); expect(Math.abs(a.h - b.h)).toBeLessThan(1e-3);
    });
  });
  it('a slide costs what its distance costs: wider = longer, within the motor\'s limit unless hurried', () => {
    expect(slideT(12 * SPX)).toBeGreaterThan(slideT(2 * SPX));
    for (const r of demo.notes) if (r.slide && r.slide < r.gap * HURRY - 1e-9) expect(10 / Math.sqrt(3) * Math.abs(xOf(r.to) - xOf(r.n)) / r.slide ** 2).toBeLessThanOrEqual(A_MAX * 1.001);
    let worst = 0;
    for (let t = 0; t < P; t += .002) worst = Math.max(worst, Math.abs(lineAt(demo, t, START).acc));
    expect(worst).toBeLessThanOrEqual(2); expect(worst).toBeGreaterThan(.5);
  });
  it('is continuous, stays on the rail\'s length and between the rail and full height', () => {
    let dx = 0, dh = 0, lo = 1, hi = 0, far = 0;
    for (let t = START, a = lineAt(demo, t, START); t < P + 6; t += .001){
      const b = lineAt(demo, t + .001, START);
      dx = Math.max(dx, Math.abs(b.x - a.x)); dh = Math.max(dh, Math.abs(b.h - a.h)); lo = Math.min(lo, b.h); hi = Math.max(hi, b.h); far = Math.max(far, Math.abs(b.x)); a = b;
    }
    expect(dx).toBeLessThan(.025); expect(dh).toBeLessThan(.03); expect(lo).toBe(0); expect(hi).toBeLessThanOrEqual(HOVER + 1e-9);
    expect(far).toBeLessThanOrEqual((HI - LO) / 2 * SPX + SPX);
  });
  it('what you hear is where it is: every voice id reproduces the marble\'s pitch', () => {
    const ids = idsOf(demo);
    let worst = 0;
    demo.notes.forEach((r, i) => {
      const v = parseId(ids[i]);
      for (let x = 0; x < r.hold - .01; x += .01) worst = Math.max(worst, Math.abs(pitchOf(v, x) - lineAt(demo, demo.L.s[i] + P + x, START).pitch));
    });
    expect(worst).toBeLessThan(.5);                       // semitones, mid-slide (ids are rounded to 5 ms)
    expect(ids.some(x => x.includes('>'))).toBe(true);
  });
  it('a detached note travels in silence, on the rail; the count-in waits under the first note', () => {
    const d = lineOf([[0, 'C4', 1, .5], [4, 'C5', 1, .5]]), a = lineAt(d, d.L.s[0] + P + 1.5, START);
    expect(a.loud).toBe(0); expect(a.h).toBe(0);
    const w = lineAt(demo, -2.4, START);
    expect(w.armed).toBe(true); expect(w.h).toBe(0); expect(w.x).toBe(xOf(demo.notes[0].n));
  });
});

describe('Theremin — fits any input', () => {
  it('garbage and 500 random events never throw, chords keep their top note, the bake is capped', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5]];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    expect(fitPart([[0, 'C4'], [0, 'G4'], [0, 'E4']]).events.map(e => e[1])).toEqual(['G4']);
    const many = Array.from({ length: 500 }, (_, i) => [(i * 7919 % 24000) / 1000, ['C', 'D', 'E', 'F#', 'G#', 'A#'][i % 6] + (3 + i % 4), ((i * 31) % 100) / 100 + .01]);
    expect(new Set(idsOf(lineOf(many))).size).toBeLessThanOrEqual(Math.max(ID_CAP, 6 * (HI - LO + 1)));
    for (const r of lineOf(many).notes) expect(r.hold).toBeLessThanOrEqual(HOLD_MAX);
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
