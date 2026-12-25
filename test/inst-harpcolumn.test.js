import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/harpcolumn/index.js';
import { harpVoice } from '../src/instruments/harpcolumn/voice.js';
import { fitPart, makeHarp, fingerAt, stringAt, bendAt, place, minGap, lengthOf, radiusOf, footOf, topOf, deltaOf,
  R, R_BALL, SP, RC, Q_CLEAR, Q_PARK, HINGE_N, HINGE_Y, FINGER, D_HI, A_CAR, A_FINGER, SEP, LO, HI, MAX_STRINGS, MAX_GROUPS, PART_LIMITS,
  RAIL_R, CAR_W, STOP_W, railOf, nameOf } from '../src/instruments/harpcolumn/solve.js';
import { eventTimes } from '../src/instruments/clock.js';
import { noteHz, noteNum, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Harp column — its own honesty suite: a string is drawn aside and slips off the marble exactly on the beat; a
   ringing string is never touched (measured in 3D, marble and finger against every string as it swings, all round the
   loop and across its seam); the drives keep to their limits. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const harpOf = (part, b = beat, p = P) => makeHarp(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat: b }), p);
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const randomPart = (n, beats, seed, notes = 52) => { const r = rng(seed), N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return Array.from({ length: n }, () => { const m = LO + Math.floor(r() * notes); return [r() * beats, N[m % 12] + (Math.floor(m / 12) - 1), .05 + .95 * r()]; }); };
const demo = harpOf(M.demo.part), DP = 14;
const dense = harpOf(randomPart(260, 20, 77), .5, DP), low = harpOf(randomPart(160, 20, 5, 14), .5, DP);   // wide, and crowded in the bass
const spread = harpOf(['C2', 'D2', 'E5', 'F5', 'C6', 'E6'].flatMap((n, i) => [0, 2.3, 4.6, 9].map(b => [b + (i % 3) * .3, n])), .5, DP);   // big leaps between neighbouring strings
const ALL = [['demo', demo], ['dense', dense], ['low', low], ['spread', spread]];
const state = (H, t, start) => { const f = H.groups.map(G => fingerAt(G, t, start)); return { f, s: H.strings.map(S => stringAt(S, H.groups[S.g], f[S.g], t, start)) }; };

describe('Harp column — every pluck is honest', () => {
  it('nothing in the demo is thinned; every note is one pluck, on its beat', () => {
    expect(demo.thinned).toBe(0);
    expect(demo.groups.reduce((n, G) => n + G.hits.length, 0)).toBe(M.demo.part.length);
    const want = eventTimes(M.demo.part, { rollT: ROLL_T, beat }).map(e => e.note + '@' + e.t.toFixed(6)).sort();
    expect(demo.groups.flatMap(G => G.hits.map(h => demo.notes[h.k] + '@' + h.s.toFixed(6))).sort()).toEqual(want);
  });
  it('at the beat the string slips off the marble: held up to it, drawn aside by δ, free after it, with no jump', () => {
    for (const [, H] of ALL) for (const G of H.groups) for (const h of G.hits){
      const S = H.strings[h.k], t = h.s + H.P, e = 1e-7, y = G.y + .1;
      const f0 = fingerAt(G, t - e), f1 = fingerAt(G, t + e), a = stringAt(S, G, f0, t - e), b = stringAt(S, G, f1, t + e);
      expect(a.held).toBe(true); expect(b.held).toBe(false);
      expect(f1.q).toBeCloseTo(R, 4); expect(f1.x).toBeCloseTo(h.x + h.d * h.del, 9);
      expect(b.amp).toBeCloseTo(deltaOf(h.v), 5);
      expect(Math.abs(bendAt(S, a, y) - bendAt(S, b, y))).toBeLessThan(2e-3);
    }
  });
  it('the marble meets a string at rest, and the wind-up shows: it is drawn aside for ≥ 50 ms before every beat', () => {
    for (const [, H] of ALL) for (const G of H.groups) for (const h of G.hits){
      const S = H.strings[h.k], t = h.s + H.P;
      let first = null;
      for (let u = .5; u > 0; u -= .0005){ const f = fingerAt(G, t - u), s = stringAt(S, G, f, t - u); if (s.held && f.until < .6 && f.k === h.k && Math.abs(f.until - u) < 1e-6){ first = { u, s }; break; } }
      expect(first.u).toBeGreaterThan(.05); expect(Math.abs(first.s.off)).toBeLessThan(.02);
      const before = stringAt(S, G, fingerAt(G, t - first.u - .0006), t - first.u - .0006);
      if (!before.held) expect(before.amp).toBeLessThan(.02);
    }
  });
});

describe('Harp column — a ringing string is never touched', () => {
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), seg = new THREE.Line3();
  it('in 3D, the marble and its finger clear every string, as it swings, all round the loop and across the seam', () => {
    for (const [name, H] of ALL){
      let ball = Infinity, finger = Infinity, spare = Infinity, pair = Infinity;
      for (let t = START; t < H.P + 3.5; t += name === 'demo' ? .004 : .007){
        const { f, s } = state(H, t, START);
        for (let k = 1; k < s.length; k++) if (s[k].held || s[k - 1].held) for (const y of [s[k].y, s[k - 1].y]){
          const A = H.strings[k - 1], B = H.strings[k];
          pair = Math.min(pair, B.x + bendAt(B, s[k], y) - A.x - bendAt(A, s[k - 1], y) - radiusOf(A.note) - radiusOf(B.note));
        }
        H.groups.forEach((G, g) => {
          const F = f[g]; v.set(...place(F.x, -F.q, F.y)); c.set(...place(F.x, -HINGE_N, G.y - HINGE_Y));
          H.strings.forEach((S, k) => {
            if (Math.abs(S.x - F.x) > .9) return;
            const at = y => place(S.x + bendAt(S, s[k], y), 0, y), r = radiusOf(S.note);
            const ys = [S.foot, F.y - .35, F.y - .2, F.y - .1, F.y - .04, F.y, F.y + .04, F.y + .1, F.y + .2, S.top];
            let near = Infinity;
            for (let i = 1; i < ys.length; i++){ seg.set(a.set(...at(ys[i - 1])), b.set(...at(ys[i]))); near = Math.min(near, seg.closestPointToPoint(v, true, a).distanceTo(v) - R_BALL - r); }
            if (s[k].held) ball = Math.min(ball, near); else spare = Math.min(spare, near);
            for (let q = 0; q < .86; q += .12){                     // the finger's shaft, sampled hinge → marble
              const px = c.x + (v.x - c.x) * q, py = c.y + (v.y - c.y) * q, pz = c.z + (v.z - c.z) * q, [sx, , sz] = at(py);
              finger = Math.min(finger, Math.hypot(px - sx, pz - sz) - .042 - r);
            }
          });
        });
      }
      expect(ball, `${name}: marble in the string it draws`).toBeGreaterThan(-1e-3);
      expect(spare, `${name}: marble in a free string`).toBeGreaterThan(-1e-3);
      expect(finger, `${name}: finger in a string`).toBeGreaterThan(0);
      expect(pair, `${name}: a drawn string against its neighbour`).toBeGreaterThan(0);
    }
  });
  it('whenever it passes over a string the marble is curled back behind them all', () => {
    let passes = 0;
    for (const [, H] of ALL) for (const G of H.groups) for (let t = START, x = fingerAt(G, t, START).x; t < H.P + 3; t += .002){
      const f = fingerAt(G, t, START), s = stringAt(H.strings[f.k], G, f, t, START);
      for (const S of H.strings) if ((S.x - x) * (S.x - f.x) < 0 && !(s.held && S.k === f.k)){ passes++; expect(f.q, `over ${S.note} @${t.toFixed(3)}`).toBeGreaterThan(Q_CLEAR - .004); }
      x = f.x;
    }
    expect(passes).toBeGreaterThan(50);
    expect(Q_PARK - R_BALL).toBeGreaterThan(.3);                    // parked: the marble's face is well inside
    expect(SP / 2 - R).toBeGreaterThan(D_HI);                       // a gap is wider than the marble and both strings' widest swing
  });
  it('while a string is drawn the marble is really against it: no daylight between them', () => {
    for (const [, H] of ALL) for (const G of H.groups) for (const h of G.hits) for (const u of [.045, .03, .015, .002]){
      const S = H.strings[h.k], t = h.s + H.P - u, f = fingerAt(G, t), s = stringAt(S, G, f, t);
      if (!s.held) continue;
      const slope = Math.abs(s.off) / Math.min(s.y - S.foot, S.top - s.y);
      const gap = Math.hypot(S.x + s.off - f.x, f.q) / Math.hypot(1, slope) - R_BALL - radiusOf(S.note);
      expect(gap).toBeGreaterThan(-.002); expect(gap).toBeLessThan(.025);
    }
  });
  it('odd tempos, close seams, tight runs: solved, on the beat, inside the drives, never a hit it cannot reach', () => {
    const r = rng(4242);
    for (let c = 0; c < 24; c++){
      const b = .21 + r() * .9, beats = [4, 8, 12][c % 3], n = 1 + Math.floor(r() ** 2 * 120), base = LO + Math.floor(r() * 40), span = 2 + Math.floor(r() * (HI - base - 2));
      const p = ROLL_T + beats * b + 1.2, part = Array.from({ length: n }, () => [Math.floor(r() * beats * 8) / 8, nameOf(base + Math.floor(r() * span)), .05 + .95 * r()]);
      part.push([-1, nameOf(base), 1], [beats - .125, nameOf(base), 1]);            // a pickup, and the last thing before the seam
      const H = harpOf(part, b, p), asked = eventTimes(fitPart(part).events, { rollT: ROLL_T, beat: b });
      for (const G of H.groups){
        expect(Number.isFinite(G.y)).toBe(true); expect(G.hits.length).toBeGreaterThan(0);
        for (const h of G.hits) expect(asked.some(e => e.note === H.notes[h.k] && Math.abs(e.t - h.s) < 1e-6)).toBe(true);
        G.legs.forEach((l, i) => { const a = G.hits[i], z = G.hits[(i + 1) % G.hits.length];
          expect(l.x0).toBeCloseTo(a.x + a.d * a.del, 9); expect(l.x2).toBeCloseTo(z.x + z.d * z.del, 9);
          expect(l.g).toBeGreaterThanOrEqual(minGap(Math.abs(l.x1 - l.x0)) - 1e-9); });
      }
    }
  });
  it('a string only ever stops ringing because its own next pluck has begun', () => {
    for (const [, H] of ALL) for (const S of H.strings) for (const [i, h] of S.hits.entries()){
      const gap = S.L.gaps[i], G = H.groups[S.g];
      for (let u = .01; u < gap - .4; u += .05){ const t = h.s + H.P + u; expect(stringAt(S, G, fingerAt(G, t), t).amp).toBeGreaterThan(h.del * Math.exp(-u * 2.61) - 1e-9); }
    }
  });
});

describe('Harp column — the drives', () => {
  it('carriage and finger stay inside their acceleration limits and never jump, across the seam too', () => {
    for (const [name, H] of ALL) for (const G of H.groups){
      const h = 5e-4, acc = k => { let m = 0; for (let t = H.P - 3; t < H.P + 6; t += h){ const p = [t - h, t, t + h].map(u => k(fingerAt(G, u))); m = Math.max(m, Math.abs(p[0] - 2 * p[1] + p[2]) / h / h); } return m; };
      expect(acc(f => f.x), `${name} carriage`).toBeLessThan(A_CAR * 1.03);
      expect(acc(f => f.phi * FINGER), `${name} finger`).toBeLessThan(A_FINGER * 1.03);
    }
  });
  it('the phases never overlap wrongly: reach only after the curl, draw only after the reach, every gap long enough', () => {
    for (const [, H] of ALL) for (const G of H.groups) G.legs.forEach((l, i) => {
      expect(l.g).toBeGreaterThanOrEqual(minGap(Math.abs(l.x1 - l.x0)) - 1e-9);
      expect(l.c0).toBeGreaterThanOrEqual(0); expect(l.c1).toBeLessThanOrEqual(l.r1);
      expect(l.r0).toBeLessThan(l.r1); expect(l.r1).toBeLessThan(l.w1); expect(l.w1).toBeLessThan(l.g);
      expect(l.g).toBeCloseTo(G.L.gaps[i], 9);
    });
    expect(minGap(SP * .7)).toBeLessThan(PART_LIMITS.gap);
  });
  it('neighbouring groups work at different heights, so their carriages can share the gap between them', () => {
    for (const [, H] of ALL){
      expect(H.groups.length).toBeLessThanOrEqual(MAX_GROUPS);
      H.groups.forEach((G, g) => { if (g) expect(Math.abs(G.y - H.groups[g - 1].y)).toBeGreaterThan(SEP - 1e-6);
        for (const S of H.strings.slice(G.a, G.b + 1)){ expect(G.y - S.foot).toBeGreaterThan(.6); expect(S.top - G.y).toBeGreaterThan(.85); }
        for (const S of [H.strings[G.a - 1], H.strings[G.b + 1]]) if (S){ expect(G.y - S.foot).toBeGreaterThan(.39); expect(S.top - G.y).toBeGreaterThan(.39); } });
    }
  });
  it('a carriage never runs into the blocks at its rail\'s ends, nor one rail into the next at its height', () => {
    const w = RC / RAIL_R;                                          // widths on the rail → arc places
    for (const [, H] of ALL) H.groups.forEach((G, g) => {
      const [lo, hi] = railOf(H.xs, G), room = (CAR_W + STOP_W) / 2 * w;
      for (let t = START; t < H.P + 3; t += .01){ const x = fingerAt(G, t, START).x; expect(x - lo).toBeGreaterThan(room); expect(hi - x).toBeGreaterThan(room); }
      const next = H.groups[g + 2]; if (next) expect(railOf(H.xs, next)[0] - hi).toBeGreaterThan(STOP_W * w);
    });
  });
  it('waits curled back through the count-in, with every string still', () => {
    const { f, s } = state(demo, -2.4, START);
    for (const x of f){ expect(x.armed).toBe(true); expect(x.q).toBeCloseTo(Q_PARK, 9); }
    for (const x of s){ expect(x.held).toBe(false); expect(x.amp).toBe(0); }
  });
});

describe('Harp column — parts, voice, any input', () => {
  it('a string\'s length and thickness depend only on its note, and fall as it rises', () => {
    let L = Infinity, r = Infinity;
    for (const n of ['C2', 'G2', 'C3', 'A3', 'C4', 'F#4', 'C5', 'E6']){ expect(lengthOf(n)).toBeLessThan(L); expect(radiusOf(n)).toBeLessThan(r); L = lengthOf(n); r = radiusOf(n); expect(topOf(n) - footOf(n)).toBeCloseTo(L, 9); }
    expect(2 * RC * Math.sin((MAX_STRINGS - 1) * SP / 2 / RC)).toBeLessThan(M.stage.w);
  });
  it('the voice sounds the note asked for and rings longer in the bass', () => {
    const ring = id => { const { samples: x, sr } = harpVoice(id), e = (a, b) => { let z = 0; for (let i = a * sr | 0; i < b * sr; i++) z += x[i] * x[i]; return z / (b - a); }; return e(1, 1.4) / e(.02, .2); };
    expect(ring('C3')).toBeGreaterThan(4 * ring('C6'));
    const { samples: x, sr } = harpVoice('A3'), mag = f => { let c = 0, s = 0; for (let i = 0; i < sr; i++){ c += x[i] * Math.cos(2 * Math.PI * f * i / sr); s += x[i] * Math.sin(2 * Math.PI * f * i / sr); } return Math.hypot(c, s); };
    expect(mag(220)).toBeGreaterThan(8 * Math.max(mag(208), mag(233)));
  });
  it('every pitch it can bake is in tune (within 8 cents), starts and ends at zero and never clips; the trebles are not a bare sine', () => {
    for (let n = LO; n <= HI; n += 4){
      const { samples: x, sr } = harpVoice(nameOf(n)), f = noteHz(nameOf(n)), W = Math.floor(.8 * sr);
      const mag = (hz, len = W) => { let c = 0, s = 0; for (let i = 0; i < len; i++){ const w = .5 - .5 * Math.cos(2 * Math.PI * i / len), p = 2 * Math.PI * hz * i / sr; c += w * x[i] * Math.cos(p); s += w * x[i] * Math.sin(p); } return Math.hypot(c, s); };
      let best = 0, cents = 99;
      for (let c = -40; c <= 40; c += 4){ const m = mag(f * 2 ** (c / 1200)); if (m > best){ best = m; cents = c; } }
      expect(Math.abs(cents), nameOf(n)).toBeLessThanOrEqual(8);
      const attack = Math.floor(.15 * sr); expect(mag(2 * f, attack), nameOf(n)).toBeGreaterThan(.12 * mag(f, attack));
      expect(Math.abs(x[0])).toBeLessThan(1e-6); expect(Math.abs(x.at(-1))).toBeLessThan(1e-6);
      expect(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeLessThan(.9);
    }
  });
  it('there is no E# or B#: such a name is dropped, never played as a wrong note', () => {
    expect(fitPart([[0, 'E#4'], [1, 'B#3'], [2, 'F4']]).events.map(e => e[1])).toEqual(['F4']);
  });
  it('garbage and 500 random events never throw, in the solve or in the machine', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5], [4, 'C0', .5], [5, 'E4', 1, NaN]];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    const many = randomPart(500, 24, 99, 70), chord = 'C3 E3 G3 C4 E4 G4 C5 E5'.split(' ').map(n => [2, n]);
    expect(harpOf(many).strings.length).toBeLessThanOrEqual(MAX_STRINGS);
    expect(harpOf(chord).thinned).toBe(chord.length - MAX_GROUPS);
    const I = M.make({ envMap: null, glowTex: null, THREE }), warn = console.warn;
    console.warn = () => {};
    try {
      for (const part of [garbage, many, chord, [[0, 'C4']], [], undefined]){
        const ids = new Set(M.voiceIds(part || []));
        I.build(part, { rollT: ROLL_T, beat, P, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
        for (let t = -2.4; t < P; t += .1) I.update(t, P, .1, { started: true, skipStrikes: false, onStrike: h => expect(ids.has(h.note)).toBe(true) });
      }
    } finally { console.warn = warn; }
  });
});
