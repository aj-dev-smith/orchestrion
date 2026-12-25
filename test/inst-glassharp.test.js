import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/glassharp/index.js';
import { fitPart, makeLane, makeHarp, laneAt, glassOf, bowlR, levelFor, dropOf, hopAt, swingT, carryT, nameOf, g, LO, HI, MAX_LANES, HOP, HOLD_MAX,
  V_MAX, A_MAX, A_HOP, BETA, KAPPA, SETTLE, MIN_GAP } from '../src/instruments/glassharp/solve.js';
import { layout } from '../src/instruments/glassharp/index.js';
import { eventTimes } from '../src/instruments/clock.js';
import { noteNum, noteHz, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Glass harp — its own honesty suite: the marble meets the rim exactly on the beat with the orbit's own
   velocity, leaves it the same way, never touches the glass anywhere else, and every push is within the
   machine's stated limits, across the loop seam too. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const harpOf = (part, p = P) => makeHarp(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat }), p).lanes;
const demo = harpOf(M.demo.part);
const hit = (t, tDur, vel = 1) => ({ t, tDur, vel });
// hard cases: hops, tight trips, a note held across the seam, a drone, a glass that never gets a rest
const HARD = [[hit(1, .3), hit(1.35, .1), hit(2, .5), hit(3.75, .4), hit(5.2, 2), hit(8.7, .3), hit(10.2, .3)], [hit(11.4, 3), hit(4, .4)], [hit(6, 30)],
  Array.from({ length: 30 }, (_, i) => hit(i * .4, .35))];
const stress = ['G3', 'A4', 'F6'].flatMap(note => HARD.map(h => { const Q = glassOf(note); return { note, Q, lane: makeLane(h, 12, Q) }; }));
const each = f => { for (const l of [...demo, ...stress]) f(l.lane, l.Q, l.lane.P); };
const strikes = lane => lane.ses.flatMap(s => s.notes.map(n => [s, n]));
const vel = (lane, t, h) => { const a = laneAt(lane, t - h, START), b = laneAt(lane, t + h, START); return ['x', 'y', 'z'].map(k => (b[k] - a[k]) / (2 * h)); };
const len = v => Math.hypot(...v);

describe('Glass harp — the solve is honest', () => {
  it('the water is solved from the pitch: more water is lower, and the level gives the note back', () => {
    for (let n = LO; n <= HI; n++){
      const Q = glassOf(nameOf(n));
      expect(dropOf(Q.level)).toBeCloseTo(Q.semis, 9);
      expect(Q.level).toBeGreaterThan(.35); expect(Q.level).toBeLessThan(.9);
      if (n > LO && glassOf(nameOf(n - 1)).blank === Q.blank) expect(Q.level).toBeLessThan(glassOf(nameOf(n - 1)).level);
      if (n > LO) expect(Q.R).toBeLessThanOrEqual(glassOf(nameOf(n - 1)).R);
    }
    expect(levelFor(0)).toBe(0);
  });
  it('at every note-on the marble is on the lip, touching it, moving along the tangent at the orbit speed, with no vertical speed', () => each((L, Q) => {
    for (const [s, n] of strikes(L)){
      const t = L.P + s.on + n.rel, a = laneAt(L, t, START), h = 1e-5;
      expect(a.y).toBeCloseTo(Q.yRide, 7); expect(Math.hypot(a.x, a.z)).toBeCloseTo(Q.r, 7);
      expect(Math.hypot(Math.hypot(a.x, a.z) - Q.R, a.y - Q.yLip)).toBeCloseTo(Q.rb + Q.lip, 6);
      const before = vel(L, t - 2 * h, h), after = vel(L, t + 2 * h, h);
      expect(Math.abs(before[1])).toBeLessThan(5e-3); expect(len(before.map((v, i) => v - after[i]))).toBeLessThan(.01);
      expect(len(after)).toBeCloseTo(Q.v, 2);
      expect(a.since).toBeLessThan(1e-6);
    }
  }));
  it('the rub lasts exactly the note (shortened only when the next one needs the time), and lift-off is as smooth as touch-down', () => {
    let exact = 0, all = 0;
    for (const { note, lane } of demo) for (const [s, n] of strikes(lane)){
      const e = M.demo.part.find(e => e[1] === note && Math.abs(ROLL_T + e[0] * beat - s.on - n.rel) < 1e-6);
      all++; if (Math.abs(n.d - e[3] * beat) < 1e-6) exact++;
      expect(n.d).toBeLessThanOrEqual(Math.max(.3, e[3] * beat) + 1e-6);
    }
    expect(exact / all).toBeGreaterThan(.8);
    each((L, Q) => { for (const s of L.ses){
      const t = L.P + s.on + s.orb, h = 1e-5, a = vel(L, t - 2 * h, h), b = vel(L, t + 2 * h, h);
      expect(len(a.map((v, i) => v - b[i]))).toBeLessThan(.01); expect(Math.abs(b[1])).toBeLessThan(5e-3);
    } });
  });
  it('position and velocity are continuous everywhere, seam included, and every acceleration is a stated one', () => each((L, Q, P) => {
    const dt = 5e-4;
    let dv = 0, sp = 0, a = laneAt(L, START, START), pv = null;
    for (let t = START + dt; t < P + 7; t += dt){
      const b = laneAt(L, t, START), v = ['x', 'y', 'z'].map(k => (b[k] - a[k]) / dt);
      sp = Math.max(sp, len(v)); if (pv) dv = Math.max(dv, len(v.map((x, i) => x - pv[i])) / dt);
      a = b; pv = v;
    }
    expect(sp).toBeLessThan(V_MAX); expect(dv).toBeLessThan(A_MAX);
  }));
  it('the flights are free fall: |G| down and nothing else', () => {
    const { lane: L, Q } = demo[0], s = L.ses[0], h = 1e-3;
    for (const t0 of [L.P + s.on - Q.Tf / 2, L.P + s.on + s.orb + Q.Tf / 2]){
      const [a, b, c] = [-h, 0, h].map(x => laneAt(L, t0 + x, START)), acc = k => (a[k] - 2 * b[k] + c[k]) / h / h;
      expect(acc('y')).toBeCloseTo(-g, 3); expect(acc('x')).toBeCloseTo(0, 3); expect(acc('z')).toBeCloseTo(0, 3);
    }
  });
  it('the arm keeps to its limit and is standing at the landing place before the marble comes down', () => each((L, Q) => {
    for (const s of L.ses){
      expect(s.go1 - s.go0).toBeGreaterThanOrEqual(swingT(Q, s.swing) - 1e-6);
      expect(s.back1 - s.back0).toBeGreaterThanOrEqual(carryT(Q, s.swing) - 1e-6);
      const t = L.P + L.lead + s.on - L.lead + s.orb + Q.Tf, a = laneAt(L, t - SETTLE + 1e-6, START), b = laneAt(L, t + 1e-6, START);
      expect(a.arm).toBeCloseTo(b.arm, 9); expect(a.tilt).toBeCloseTo(Q.chi, 9);
      const c = laneAt(L, t - 1e-6, START); expect(Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z)).toBeLessThan(1e-4);
      expect(s.back1).toBeLessThanOrEqual(s.W + 1e-9);
    }
  }));
  it('random parts: the ride home keeps the stated speed and acceleration, however little time or angle it has', () => {
    let seed = 7, sp = 0, acc = 0, tight = 0; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, h = 2e-3;
    for (let q = 0; q < 240; q++){
      const Q = glassOf(LO + q % (HI - LO + 1)), p = [2.5, 4, 7.3, 12, 30][q % 5];
      const L = makeLane(Array.from({ length: 1 + Math.floor(r() * [2, 4, 12, 40][q % 4]) }, () => hit(r() * p, r() * r() * 6)), p, Q);
      for (const s of L.ses){
        if (s.back1 - s.back0 < .9) tight++;
        const t0 = 2 * p + s.c0 + s.back0, n = Math.ceil((s.back1 - s.back0) / .02);
        for (let i = 1; i < n; i++){
          const [a, b, c] = [-h, 0, h].map(x => laneAt(L, t0 + i * .02 + x, START));
          sp = Math.max(sp, Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) / 2 / h);
          if (i > 1 && i < n - 1) acc = Math.max(acc, Math.hypot(a.x - 2 * b.x + c.x, a.y - 2 * b.y + c.y, a.z - 2 * b.z + c.z) / h / h);
        }
      }
    }
    expect(tight).toBeGreaterThan(20); expect(sp).toBeLessThan(V_MAX); expect(acc).toBeLessThan(A_MAX);
  });
  it('in flight the marble clears the post and the barrel\'s mouth ring as the arm swings about under it', () => each((L, Q, P) => {
    const post = Q.rho - 1.7 * Q.rb - .03, ring = Q.rb + .024, lean = Math.asin(Q.out); let clear = 1;
    for (let t = P; t < 2 * P; t += .002){
      const o = laneAt(L, t, START); if (o.depth || o.phase === 'rest') continue;
      const c = Math.cos(o.arm), s = Math.sin(o.arm), x = o.x * c - o.z * s, z = o.x * s + o.z * c, y = o.y - Q.yM;
      clear = Math.min(clear, Math.hypot(x - post, z, Math.max(0, y)) - .03 - Q.rb);
      const hx = x - Q.rho, hy = y * Math.cos(o.tilt) + z * Math.sin(o.tilt), hz = z * Math.cos(o.tilt) - y * Math.sin(o.tilt);
      const gx = hx * Math.cos(lean) + hy * Math.sin(lean), gy = hy * Math.cos(lean) - hx * Math.sin(lean);
      clear = Math.min(clear, Math.hypot(Math.hypot(gx, hz) - ring, gy) - .012 - Q.rb);
    }
    expect(clear).toBeGreaterThan(.01);
  }));
  it('the marble never enters the glass: on the lip it touches, everywhere else it is clear', () => {
    expect(Math.tan(BETA)).toBeGreaterThan(1 / KAPPA);
    each((L, Q, P) => {
      let worst = 1, below = 1;
      for (let t = START; t < P + 5; t += .002){
        const o = laneAt(L, t, START), rad = Math.hypot(o.x, o.z);
        worst = Math.min(worst, Math.hypot(rad - Q.R, o.y - Q.yLip) - Q.rb - Q.lip);
        if (o.y - Q.rb < Q.yLip) for (let q = 0; q <= 1; q += .05) below = Math.min(below, Math.hypot(rad - Q.R * bowlR(q), o.y - Q.yBowl - q * Q.H) - Q.rb);
      }
      expect(worst).toBeGreaterThan(-1e-9); expect(below).toBeGreaterThan(.005);
    });
  });
  it('a hop leaves and lands at rest, within its limit', () => {
    for (const L of [HOP, .25, .4, .9]){
      const h = 1e-4; let a = 0, top = 0;
      for (let x = h; x < L; x += h){ a = Math.max(a, Math.abs(hopAt(x - h, L) - 2 * hopAt(x, L) + hopAt(x + h, L)) / h / h); top = Math.max(top, hopAt(x, L)); }
      expect(hopAt(L - 1e-6, L)).toBeCloseTo(0, 9); expect(a).toBeLessThan(A_HOP * 1.01); expect(top).toBeGreaterThan(.05);
    }
    expect(stress[0].lane.ses.some(s => s.notes.length > 1)).toBe(true);
  });
  it('the magnet turns with the marble through every rub and never jumps', () => each((L, Q, P) => {
    let jump = 0, back = 0, off = 0;
    for (let t = START, a = laneAt(L, t, START); t < P + 7; t += .002){
      const b = laneAt(L, t + .002, START); let d = b.bar - a.bar; d -= Math.PI * Math.round(d / Math.PI);
      jump = Math.max(jump, Math.abs(d) / .002); back = Math.min(back, d); if (b.phase === 'orbit') off = Math.max(off, Math.abs(b.bar - b.phi)); a = b;
    }
    expect(off).toBeLessThan(1e-6); expect(jump).toBeLessThan(2.2 * Q.omega); expect(back).toBeGreaterThan(-1e-6);
  }));
  it('waits in its barrel through the count-in, at rest', () => {
    for (const { lane, Q } of demo){ const o = laneAt(lane, -2.4, START); expect(o.armed).toBe(true); expect(o.phase).toBe('rest'); expect(o.depth).toBe(Q.Ls); expect(o.tilt).toBeCloseTo(0, 12); }
  });
  it('no two glasses\' arms can meet: their whole sweeps stand apart', () => {
    for (const part of [M.demo.part, Array.from({ length: MAX_LANES }, (_, i) => [i, nameOf(LO + i)])]){
      const qs = harpOf(part).map(l => l.Q), { spots: s, w } = layout(qs);
      expect(w).toBeLessThan(15.5);                     // the widest it can be (the 12 biggest glasses): it has to fit a floor seat
      for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z)).toBeGreaterThanOrEqual(s[i].reach + s[j].reach - 1e-9);
    }
  });
});

describe('Glass harp — the voice', () => {
  it('sounds the written pitch, starts and ends without a click, and is nearly a pure tone', () => {
    for (const id of ['G3', 'C5', 'F6']){
      const { samples: x, sr } = M.voice(id), f = noteHz(id), N = sr;
      const amp = fr => { let c = 0, s = 0; for (let i = 0; i < N; i++){ const w = 1 - Math.cos(2 * Math.PI * i / N), a = 2 * Math.PI * fr * i / sr; c += w * x[sr + i] * Math.cos(a); s += w * x[sr + i] * Math.sin(a); } return 2 * Math.hypot(c, s) / N; };
      const h1 = amp(f); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
      expect(h1).toBeGreaterThan(3 * amp(f * 1.0116)); expect(h1).toBeGreaterThan(3 * amp(f / 1.0116));
      expect(amp(2 * f)).toBeLessThan(.3 * h1); expect(pk).toBeLessThan(.9); expect(pk).toBeGreaterThan(.3);
      for (const v of [x, M.voice(id + '~0.5').samples]){ expect(Math.abs(v[0])).toBeLessThan(.01); expect(Math.abs(v.at(-1))).toBeLessThan(1e-3); }
    }
  });
});

describe('Glass harp — fits any input', () => {
  it('fires every note of the demo exactly once a loop, on its beat, at the lip', () => {
    const I = M.make({ envMap: null, glowTex: null, THREE }), hits = [], dt = 1 / 60;
    I.build(M.demo.part, { rollT: ROLL_T, beat, P, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
    let t = -2.4; for (; t < 2 * P; t += dt) I.update(t, P, dt, { started: true, skipStrikes: false, onStrike: h => hits.push([t, h]) });
    expect(hits.length).toBe(2 * M.demo.part.length);
    for (const [x, h] of hits) expect(M.demo.part.some(([b, n]) => h.note.startsWith(n) && ((x - ROLL_T - b * beat) % P + P + 1e-9) % P < dt + 1e-6)).toBe(true);
  });
  it('garbage and 500 random events never throw', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5], [5, 'E4', 1, 1e9], [-1, 'E4']];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    const many = Array.from({ length: 500 }, (_, i) => [(i * 7919 % 4800) / 100, ['C', 'D', 'E', 'F#', 'G#', 'A#'][i % 6] + (3 + i % 4), ((i * 31) % 100) / 100 + .01, (i % 9) / 2]);
    const H = harpOf(many); expect(H.length).toBeLessThanOrEqual(MAX_LANES);
    for (const { lane } of H) for (const [, n] of strikes(lane)){ expect(n.d).toBeGreaterThan(.05); expect(n.d).toBeLessThanOrEqual(HOLD_MAX); }
    const c = { rollT: ROLL_T, beat, P }, I = M.make({ envMap: null, glowTex: null, THREE }), warn = console.warn;
    console.warn = () => {};
    try {
      for (const part of [garbage, many, [], undefined]){
        const ids = new Set(M.voiceIds(part, c));
        I.build(part, { ...c, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
        for (let t = -2.4; t < P; t += .1) I.update(t, P, .1, { started: true, skipStrikes: false, onStrike(h){ expect(ids.has(h.note)).toBe(true); expect(Number.isFinite(h.pos.x + h.dur)).toBe(true); } });
      }
    } finally { console.warn = warn; }
    expect(MIN_GAP).toBeGreaterThanOrEqual(HOP);
  });
});
