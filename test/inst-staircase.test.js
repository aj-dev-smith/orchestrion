import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/staircase/index.js';
import { fitPart, makePlan, marbleAt, barAt, barDist, barLen, stairs, laneZ, g, BALL_R, LANES, LANE_Z, LO, HI, MAX_LANES } from '../src/instruments/staircase/solve.js';
import { eventTimes } from '../src/instruments/clock.js';
import { noteNum, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Xylophone staircase — its own honesty suite: every marble lands on its bar on the beat, touches no
   other step, is never in two places, and any melody (not just a falling scale) can be played. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const planOf = (part, b = beat, p = P) => makePlan(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat: b }), p);
const demo = planOf(M.demo.part);
// a tune with no pattern to it: leaps, repeats and thirds over two octaves
const wild = planOf(Array.from({ length: 48 }, (_, i) => [i / 2, ['C5', 'E5', 'G5', 'B4', 'D6', 'A5', 'F5', 'C6', 'G4', 'E6', 'D5'][(i * i * 7 + i * 3) % 11], .8]));

describe('Xylophone staircase — the solve is honest', () => {
  it('every note of the demo and of a random tune is played, on its bar, exactly on the beat, by one marble', () => {
    for (const plan of [demo, wild]){
      expect(plan.dropped).toBe(0);
      for (const ln of plan.lanes) ln.L.s.forEach((s, i) => { for (const e of [-1e-8, 1e-8]){
        const a = marbleAt(plan, ln, s + P + e, START), b = plan.S.bars[ln.hits[i].k];
        expect(a.x).toBeCloseTo(b.x, 5); expect(a.y).toBeCloseTo(b.y, 5);
        expect(barAt(plan.bars[ln.hits[i].k], s + P + e, START).y).toBeCloseTo(0, 5);
      } });
    }
    expect(demo.lanes.reduce((n, l) => n + l.hits.length, 0)).toBe(fitPart(M.demo.part).events.length);
  });
  it('a flying marble never cuts through a step, moving or still', () => {
    let worst = 1;
    for (const plan of [demo, wild]) for (let t = START; t < P + 5; t += .004){
      const y = plan.bars.map(b => barAt(b, t, START).y);
      for (const ln of plan.lanes){
        const a = marbleAt(plan, ln, t, START);
        for (let k = 0; k < plan.S.n; k++) worst = Math.min(worst, barDist(plan.S, k, { x: a.x, y: a.y - y[k] }) - BALL_R);
      }
    }
    expect(worst).toBeGreaterThan(-.02);
  });
  it('is continuous: through the cup, up the coil, into the plunger and out again', () => {
    let worst = 0;
    for (const plan of [demo, wild]) for (const ln of plan.lanes) for (let t = START, a = marbleAt(plan, ln, t, START); t < P + 5; t += .001){
      const b = marbleAt(plan, ln, t + .001, START);
      worst = Math.max(worst, Math.hypot(b.x - a.x, b.y - a.y)); a = b;
    }
    expect(worst).toBeLessThan(.017);                          // 17 u/s: the fastest fall down the whole flight
  });
  it('every marble has a track to itself, inside the shortest bar', () => {
    expect(LANE_Z).toBeGreaterThan(2 * BALL_R);
    expect(new Set(demo.lanes.map(l => l.lane)).size).toBe(demo.lanes.length);
    for (let l = 0; l < LANES; l++) expect(Math.abs(laneZ(l)) + BALL_R).toBeLessThan(barLen('G7') / 2);
  });
  it('a falling scale is ONE marble running downstairs', () => {
    const p = planOf(['C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5'].map((n, i) => [i / 2, n]));
    expect(p.lanes.length).toBe(1); expect(p.lanes[0].legs.filter(l => l.hop).length).toBe(7);
  });
  it('the count-in waits in the nests; the coil turns a whole number of times per trip', () => {
    for (const ln of demo.lanes) expect(marbleAt(demo, ln, -2.4, START).mode).toBe('nest');
    for (let n = 1; n <= MAX_LANES; n++) expect(Number.isInteger(stairs(n).turns)).toBe(true);
    expect(g).toBeCloseTo(14.5, 9);
  });
});

describe('Xylophone staircase — fits any input', () => {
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
