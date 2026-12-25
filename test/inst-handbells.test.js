import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/handbells/index.js';
import { fitPart, makeChoir, makeLane, bellAt, clapper, innerR, bellR, bellH, lipDip, ALPHA, W, T_B, PHI_S, MIN_GAP, E, LO, HI, MAX_LANES } from '../src/instruments/handbells/solve.js';
import { eventTimes } from '../src/instruments/clock.js';
import { noteNum, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Hand-bell choir — its own honesty suite: the clapper crosses the bell and meets a bell at rest
   exactly on the beat, never leaves the bell, and the felt cup only ever touches a hanging one. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const choirOf = part => makeChoir(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat }), P);
const demo = choirOf(M.demo.part).lanes.map(l => l.lane);
const hit = (s, d = 0) => ({ s, v: 1, d });
const stress = [makeLane([...Array.from({ length: 9 }, (_, i) => hit(1 + i * MIN_GAP)), hit(7), hit(8.1), hit(9.9, .2)], 13)];
const each = f => { for (const L of [...demo, ...stress]) f(L, L.L.P); };

describe('Hand-bell choir — the solve is honest', () => {
  it('the brake is the closed form: the clapper gains 2α on the bell while it stops', () => {
    expect(W * T_B - W * T_B / 2).toBeCloseTo(2 * ALPHA, 12);
  });
  it('at every strike the bell is at rest at the ringing angle and the clapper is on its front wall, arriving at W', () => each((L, P) => {
    for (const s of L.L.s){
      const a = bellAt(L, s + P - 1e-7, START), b = bellAt(L, s + P + 1e-9, START), h = 1e-5;
      expect(a.phi).toBeCloseTo(PHI_S, 6); expect(a.w).toBeCloseTo(0, 4); expect(a.psi).toBeCloseTo(ALPHA, 5);
      expect(b.phi).toBeCloseTo(PHI_S, 6); expect(b.psi).toBeCloseTo(ALPHA, 6);
      expect((bellAt(L, s + P - h, START).psi - bellAt(L, s + P - 2 * h, START).psi) / h).toBeCloseTo(W, 1);
    }
  }));
  it('the marble touches the wall at ±α and is inside the bell everywhere between', () => {
    for (const n of ['G3', 'C5', 'C7']){
      const c = clapper(n), r = bellR(n), H = bellH(n);
      expect(c.rad).toBeGreaterThan(.12 * r);
      expect(c.len * Math.sin(ALPHA) + c.rad).toBeCloseTo(innerR(c.len * Math.cos(ALPHA) / H) * r, 9);
      expect(c.len + c.rad).toBeLessThan(1.05 * H);
    }
  });
  it('is continuous, the clapper stays between its walls, and the cup is clear whenever the bell is off its rest', () => each((L, P) => {
    const dt = 1e-3;
    let dphi = 0, dpsi = 0, dcup = 0, out = 0, cupOff = 0;
    for (let t = START, a = bellAt(L, t, START); t < P + 7; t += dt){
      const b = bellAt(L, t + dt, START);
      dphi = Math.max(dphi, Math.abs(b.phi - a.phi)); dpsi = Math.max(dpsi, Math.abs(b.psi - a.psi)); dcup = Math.max(dcup, Math.abs(b.cup - a.cup));
      out = Math.max(out, Math.abs(b.psi)); if (Math.abs(b.phi) > 1e-9) cupOff = Math.max(cupOff, b.cup);
      a = b;
    }
    expect(dphi).toBeLessThan(.0092); expect(dpsi).toBeLessThan(W * dt * 1.01); expect(dcup).toBeLessThan(.02);
    expect(out).toBeLessThanOrEqual(ALPHA + 1e-9); expect(cupOff).toBe(0);
  }));
  it('hangs damped through the count-in; every bell clears its lowered cup', () => {
    for (const L of demo){ const a = bellAt(L, -2.4, START); expect(a.armed && a.held).toBe(true); expect(a.phi).toBe(0); expect(a.cup).toBe(1); }
    for (let n = LO; n <= HI; n += 12) expect(lipDip('G' + (Math.floor(n / 12) - 1))).toBeLessThan(.2);
  });
  it('fast repeats go hand to hand: two bells of one pitch share them, nothing is lost', () => {
    const c = makeChoir(Array.from({ length: 8 }, (_, i) => ({ note: 'C5', t: 1 + i * .32, vel: 1, tDur: 0 })), 12);
    expect(c.lanes.length).toBe(2); expect(c.thinned).toBe(0);
    expect(E).toBeLessThan(1);
  });
});

describe('Hand-bell choir — fits any input', () => {
  it('garbage and 500 random events never throw', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5]];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    const many = Array.from({ length: 500 }, (_, i) => [(i * 7919 % 1600) / 100, ['C', 'D', 'E', 'F#', 'G#', 'A#'][i % 6] + (3 + i % 4), ((i * 31) % 100) / 100 + .01]);
    expect(choirOf(many).lanes.length).toBeLessThanOrEqual(MAX_LANES);
    const I = M.make({ envMap: null, glowTex: null, THREE }), warn = console.warn;
    console.warn = () => {};
    try {
      for (const part of [garbage, many, [], undefined]){
        I.build(part, { rollT: ROLL_T, beat, P, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
        M.voiceIds(part, { rollT: ROLL_T, beat, P });
        for (let t = -2.4; t < P; t += .1) I.update(t, P, .1, { started: true, skipStrikes: false, onStrike(){} });
      }
    } finally { console.warn = warn; }
  });
});
