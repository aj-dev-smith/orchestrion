import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/steelpan/index.js';
import { fitPart, makePlan, headAt, bounce, contact, normal, dish, fieldOf, clearance, heightOver, nameOf, LIMITS, E, BALL_R, FIELD_UP, PAN_R, LO, HI, MAX_HEADS, GAP, PART_LIMITS } from '../src/instruments/steelpan/solve.js';
import { panVoice, SR } from '../src/instruments/steelpan/voice.js';
import { eventTimes } from '../src/instruments/clock.js';
import { G, noteNum, noteHz, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Steel pan — its own honesty suite: every marble meets the bowl square and on the beat, the magnet
   catches it at rest with it, and no two carriages' slices ever touch, all round the loop. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const planOf = (part, b = beat, p = P) => makePlan(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat: b }), p);
const demo = planOf(M.demo.part);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const wild = Array.from({ length: 70 }, (_, i) => [i * .45 / beat * .5, nameOf(LO + Math.floor(rnd() * (HI - LO + 1))), .3 + .7 * rnd()]);
const stress = planOf(wild);                          // twice as dense as it can play: thinned, never dishonest
// the seam at its tightest: a pickup before the downbeat, a last note right at the end, an odd tempo; and full chords
const SCALE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5'];
const pickup = planOf([[-3.5, 'G4'], [-.5, 'A4', .5], ...Array.from({ length: 15 }, (_, i) => [i, SCALE[(i * 5) % 14], .4 + .6 * rnd()]), [15.9, 'F#5']], 60 / 133.7, ROLL_T + 16 * 60 / 133.7 + 1.2);
const chords = planOf(Array.from({ length: 12 }, (_, i) => [['C4', 'E4', 'G4'], ['F4', 'A4', 'C5'], ['G4', 'C5', 'C6']][i % 3].map(n => [i * 1.2, n, .9])).flat(), .6, ROLL_T + 16 * .6 + 1.2);
const plans = [['demo', demo], ['stress', stress], ['pickup', pickup], ['chords', chords]];
const CONTACT = BALL_R + FIELD_UP;

describe('Steel pan — the fields', () => {
  it('one field per pitch, fifths round the rim, octaves inward, larger = lower, none overlapping', () => {
    for (let n = LO; n < HI; n++) expect(fieldOf(n).a * fieldOf(n).b).toBeGreaterThan(fieldOf(n + 1).a * fieldOf(n + 1).b);
    const step = (a, b) => ((fieldOf(b).th - fieldOf(a).th) * 12 / (2 * Math.PI) + 24) % 12;
    expect(step('C4', 'G4')).toBeCloseTo(1, 9); expect(step('G4', 'D4')).toBeCloseTo(1, 9); expect(fieldOf('C5').th).toBeCloseTo(fieldOf('C4').th, 9);
    const edge = f => Array.from({ length: 48 }, (_, i) => { const q = i * Math.PI / 24, r = f.r + f.b * Math.cos(q); return [r, f.th + f.a * Math.sin(q) / f.r]; });
    for (let a = LO; a <= HI; a++){
      const A = edge(fieldOf(a));
      expect(Math.max(...A.map(p => p[0]))).toBeLessThan(PAN_R - .04);
      for (let b = LO; b <= HI; b++){
        if (a === b) continue;
        const f = fieldOf(b);
        for (const [r, th] of A){ const d = Math.atan2(Math.sin(th - f.th), Math.cos(th - f.th)); expect(Math.hypot((r - f.r) / f.b, d * f.r / f.a), `${nameOf(a)} in ${nameOf(b)}`).toBeGreaterThan(1); }
      }
    }
  });
});

describe('Steel pan — the bounce is honest', () => {
  it('square to the bowl, E of its speed back along the normal, a true free fall', () => {
    for (const r of [.6, 1.46, 2.5]) for (const h of [.3, 1.3]){
      const b = bounce(r, h), [nr, ny] = normal(r), i = b.at(-1e-12), o = b.at(1e-12), top = b.at(-b.fall), end = b.at(b.rise);
      expect(i.vr * ny - i.vy * nr).toBeCloseTo(0, 9);                       // no speed along the steel
      expect(o.vr).toBeCloseTo(-E * i.vr, 9); expect(o.vy).toBeCloseTo(-E * i.vy, 9);
      expect(top.vy).toBeCloseTo(0, 9); expect(top.y - contact(r).y).toBeCloseTo(h, 9);
      expect(end.vy).toBeCloseTo(0, 9); expect(end.y - contact(r).y).toBeCloseTo(E * E * h, 9);
      const d = 1e-3, x = -.1; expect((b.at(x + d).y - 2 * b.at(x).y + b.at(x - d).y) / d / d).toBeCloseTo(G.y, 3);
    }
  });
});

for (const [name, plan] of plans) describe(`Steel pan — the ${name} plan`, () => {
  const each = f => plan.heads.forEach((h, k) => f(h, k));
  it('every strike is on its beat, on its own field, touching the steel exactly, every loop', () => each((h, k) => {
    for (const x of h.hits) for (const n of [0, 1, 4]){
      const s = headAt(plan, k, x.s + n * plan.P, -Infinity), f = fieldOf(x.n);
      expect(heightOver(s.ball.r, s.ball.y)).toBeGreaterThan(CONTACT - 1e-3); expect(s.ball.r).toBeCloseTo(contact(f.r).r, 7); expect(s.ball.y).toBeCloseTo(contact(f.r).y, 7);
      const side = Math.atan2(Math.sin(x.th - f.th), Math.cos(x.th - f.th)) * f.r;
      expect(Math.abs(side)).toBeLessThan(.93 * f.a);
    }
  }));
  it('nothing touches anything: the marble and the steel, the marble and the magnet above it, two carriages', () => {
    let steel = 9, gap = 9, arms = 9;
    for (let t = START; t < plan.P + 4; t += .003){
      const S = plan.heads.map((_, k) => headAt(plan, k, t, START));
      S.forEach((s, a) => {
        const r = s.ball.r; let near = 9;                                     // the true distance to the bowl, not the first-order one
        for (let q = -.2; q <= .2; q += .04) near = Math.min(near, Math.hypot(q, s.ball.y - dish(r + q)));
        steel = Math.min(steel, near); if (!s.held) gap = Math.min(gap, s.y - s.ball.y);
        for (let b = a + 1; b < S.length; b++){ arms = Math.min(arms, clearance(Math.min(r, s.r), Math.min(S[b].ball.r, S[b].r), S[b].th - s.th)); expect(S[b].th).toBeGreaterThan(s.th); }
      });
    }
    expect(steel).toBeGreaterThan(BALL_R + .5 * FIELD_UP); expect(gap).toBeGreaterThan(-1e-6); expect(arms).toBeGreaterThan(0);
  });
  it('speeds and accelerations stay inside LIMITS, and nothing jumps, the seam and the catch included', () => each((_, k) => {
    const d = 5e-4, m = { th: [0, 0], r: [0, 0], y: [0, 0] };
    let a = headAt(plan, k, START, START), b = headAt(plan, k, START + d, START), jump = 0;
    for (let t = START + 2 * d; t < plan.P + 5; t += d){
      const c = headAt(plan, k, t, START);
      for (const q of ['th', 'r', 'y']){ m[q][0] = Math.max(m[q][0], Math.abs(c[q] - b[q]) / d); m[q][1] = Math.max(m[q][1], Math.abs(c[q] - 2 * b[q] + a[q]) / d / d); }
      jump = Math.max(jump, Math.hypot(c.ball.r - b.ball.r, c.ball.y - b.ball.y));
      a = b; b = c;
    }
    for (const q of ['th', 'r', 'y']){ expect(m[q][0], `v ${q}`).toBeLessThanOrEqual(LIMITS['v' + q]); expect(m[q][1], `a ${q}`).toBeLessThanOrEqual(LIMITS['a' + q] * 1.01); }
    expect(jump).toBeLessThan(14 * d);
  }));
  it('waits armed: every marble on its magnet through the count-in, all still', () => each((_, k) => {
    const a = headAt(plan, k, -2.4, START), b = headAt(plan, k, START, START);
    expect(a.armed && a.held).toBe(true); expect(a.th).toBe(b.th);
  }));
});

describe('Steel pan — the plan', () => {
  it('the demo loses nothing, moves its carriages, and falls further for louder notes', () => {
    expect(demo.dropped).toBe(0); expect(demo.heads.length).toBeLessThanOrEqual(MAX_HEADS);
    const travel = demo.heads.reduce((s, h) => s + h.hits.reduce((q, x, i) => q + (i ? Math.abs(x.th - h.hits[i - 1].th) : 0), 0), 0);
    expect(travel).toBeGreaterThan(Math.PI * 4);
    const drop = v => planOf([[0, 'C4', v]]).heads.flatMap(h => h.hits)[0].b.h;
    expect(drop(1)).toBeGreaterThan(drop(.2) + .3);
  });
  it('plays what PART_LIMITS promises: triads, a tune at ioi, a pickup; a busy part is thinned, not gutted', () => {
    expect(chords.dropped).toBe(0); expect(pickup.dropped).toBe(0); expect(stress.dropped).toBeLessThan(.35 * wild.length);
    let d = 7; const tune = Array.from({ length: 48 }, (_, i) => [i * PART_LIMITS.ioi, SCALE[d = Math.max(0, Math.min(13, d + Math.floor(rnd() * 7) - 3))], .8]);
    expect(planOf(tune, 1, ROLL_T + 48 * PART_LIMITS.ioi + 1.2).dropped).toBeLessThanOrEqual(1);
  });
  it('two marbles share one field for a quick repeat; an octave is played together', () => {
    const r = planOf([0, .4, .8, 1.2].map(s => [s / beat, 'G4', .8]));
    expect(r.dropped).toBe(0); expect(r.heads.filter(h => h.hits.length).length).toBeGreaterThan(1);
    expect(planOf([[0, 'C4', .8], [0, 'C5', .8]]).dropped).toBe(0);
    const six = (n, d) => planOf(Array.from({ length: 6 }, (_, i) => [i * d / beat, n, .7])).dropped;
    for (const n of ['C4', 'B4', 'C5', 'B5']) expect(six(n, PART_LIMITS.gap), n).toBe(0);
    expect(six('D6', PART_LIMITS.gapTop)).toBe(0);
    expect(planOf([[0, 'G4'], [GAP * .5 / beat, 'G4']]).dropped).toBe(1);
  });
});

describe('Steel pan — the voice', () => {
  it('the octave is strong and blooms after the attack, and the pitch settles from above', () => {
    const { samples: x } = panVoice('A4'), f = noteHz('A4');
    const mag = (hz, a, b) => { let c = 0, s = 0; const i0 = Math.round(a * SR), i1 = Math.round(b * SR); for (let i = i0; i < i1; i++){ const w = .5 - .5 * Math.cos(2 * Math.PI * (i - i0) / (i1 - i0)); c += w * x[i] * Math.cos(2 * Math.PI * hz * i / SR); s += w * x[i] * Math.sin(2 * Math.PI * hz * i / SR); } return Math.hypot(c, s) / (i1 - i0); };
    expect(mag(2 * f, .08, .14)).toBeGreaterThan(1.3 * mag(2 * f, 0, .03));
    expect(mag(2 * f, .08, .2)).toBeGreaterThan(mag(f, .08, .2)); expect(mag(3 * f, .05, .15)).toBeGreaterThan(.2 * mag(f, .05, .15));
    const peakHz = (a, b) => { let best = 0, at = 0; for (let k = -30; k <= 40; k++){ const hz = f * Math.pow(2, k / 1200), m = mag(hz, a, b); if (m > best){ best = m; at = k; } } return at; };
    expect(peakHz(0, .08)).toBeGreaterThan(peakHz(.4, .8) + 3); expect(Math.abs(peakHz(.4, .8))).toBeLessThanOrEqual(3);
  });
});

describe('Steel pan — the baked notes', () => {
  it('all over its range: sounds its own pitch once settled, starts and ends silent, never clips', () => {
    for (let n = LO; n <= HI; n += 4){
      const id = nameOf(n), { samples: x } = panVoice(id), f = noteHz(id), i0 = Math.round(.35 * SR), i1 = Math.round(.9 * SR);
      const mag = hz => { let c = 0, s = 0; for (let i = i0; i < i1; i++){ const w = .5 - .5 * Math.cos(2 * Math.PI * (i - i0) / (i1 - i0)); c += w * x[i] * Math.cos(2 * Math.PI * hz * i / SR); s += w * x[i] * Math.sin(2 * Math.PI * hz * i / SR); } return Math.hypot(c, s); };
      let at = 0, best = 0; for (let k = -40; k <= 40; k += 2){ const m = mag(f * Math.pow(2, k / 1200)); if (m > best){ best = m; at = k; } }
      expect(Math.abs(at), id).toBeLessThanOrEqual(4);
      let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
      expect(pk).toBeGreaterThan(.5); expect(pk).toBeLessThan(.9); expect(Math.abs(x[0])).toBeLessThan(1e-6); expect(Math.abs(x.at(-1))).toBeLessThan(1e-6);
    }
  });
});

describe('Steel pan — fits any input', () => {
  it('garbage and 500 random events never throw', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5]];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    const many = Array.from({ length: 500 }, (_, i) => [(i * 7919 % 1600) / 100, ['C', 'D', 'E', 'F#', 'G#', 'A#'][i % 6] + (3 + i % 4), ((i * 31) % 100) / 100 + .01]);
    const I = M.make({ envMap: null, glowTex: null, THREE }), warn = console.warn;
    console.warn = () => {};
    try {
      for (const part of [garbage, many, [], undefined, [[-4, 'C5']]]){
        I.build(part, { rollT: ROLL_T, beat, P, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
        M.voiceIds(part, { rollT: ROLL_T, beat, P });
        for (let t = -2.4; t < P; t += .1) I.update(t, P, .1, { started: true, skipStrikes: false, onStrike(){} });
      }
    } finally { console.warn = warn; }
  });
});
