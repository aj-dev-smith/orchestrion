import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import M from '../src/instruments/chimes/index.js';
import { fitPart, makeFrame, makeLane, tubeAt, clapperAt, blow, strike, clearance, glide, tubeOf, tubeL, kickOf, speedOf, needOf, cordAt,
  orbit, ellipF, ellipK, W0, ROD, HUB, REACH, BALL_R, E, PULL, V_MAX, LO, HI, MAX_LANES, MAX_EVENTS, MIN_GAP, V_MIN, DRUM, GAMMA, DROP, g, SPIN, LOOSE, T_LATCH } from '../src/instruments/chimes/solve.js';
import { chimeVoice, MODES } from '../src/instruments/chimes/voice.js';
import { bellVoice } from '../src/instruments/bells/voice.js';
import { eventTimes } from '../src/instruments/clock.js';
import { noteNum, noteHz, ROLL_T } from '../src/engine.js';
import { ARM_AT as START } from '../src/transport.js';

/* Chimes — its own honesty suite: a clapper meets a SWINGING tube exactly on the beat, at the note's
   own closing speed, never through it; the swing is a real damped pendulum, across the loop seam too. */
const beat = 60 / M.demo.bpm, P = ROLL_T + M.demo.beats * beat + 1.2;
const frameOf = part => makeFrame(eventTimes(fitPart(part).events, { rollT: ROLL_T, beat }), P);
const demo = frameOf(M.demo.part);
const repeat = (note, gap, n, tail = gap) => makeFrame(Array.from({ length: n }, (_, i) => ({ note, t: 1 + i * gap, vel: i % 3 ? 1 : .2 })), n * gap + tail - gap);
const stress = [repeat('G5', MIN_GAP, 11), repeat('G5', 1.05, 9), repeat('G3', .7, 12), repeat('C5', 2.45, 3), repeat('G5', 1.7, 1, 1.7), repeat('A4', .33, 24)];
const LANES = [demo, ...stress].flatMap(f => f.lanes.map(l => l.lane));
const each = f => { for (const L of LANES) f(L, L.P); };
/* every strike of loops 1, 2 and 4: [i, absolute time] */
const strikes = (L, f) => { for (const n of [0, 1, 3]) L.T.s.forEach((s, i) => f(i, s + n * L.P)); };
const k = side => side > 0 ? 0 : 1;

describe('Chimes — the solve is honest', () => {
  it('the tube length follows the free-free bar law, the swing rate follows from the length', () => {
    for (const [a, b] of [['G3', 'G4'], ['C4', 'A4'], ['E4', 'G5']]) expect(tubeL(a) / tubeL(b)).toBeCloseTo(Math.sqrt(noteHz(b) / noteHz(a)), 9);
    for (const n of ['G3', 'G5']){ const { L, w0 } = tubeOf(n), cm = DROP + L / 2; expect(w0 * w0).toBeCloseTo(g * cm / (L * L / 12 + cm * cm), 9); }
  });
  it('the elliptic pendulum is exact: it matches a fine numeric integration of θ″ = −(g/ℓ)·sinθ', () => {
    expect(ellipF(Math.PI / 2, .8)).toBeCloseTo(ellipK(.8), 10); expect(ellipF(.7, .3)).toBeCloseTo(-ellipF(-.7, .3), 12);
    for (const [th0, w0] of [[0, 6], [-.08, 7.5], [.06, 2.2]]){
      const o = orbit(th0, w0); let th = th0, w = w0, h = o.T / 20000;
      for (let i = 0; i < 20000; i++){ w -= h / 2 * W0 * W0 * Math.sin(th); th += h * w; w -= h / 2 * W0 * W0 * Math.sin(th); }
      expect(th).toBeCloseTo(o.A, 5); expect(w).toBeCloseTo(0, 4);
    }
  });
  it('on the beat the marble exactly touches the collar WHERE THE TUBE IS, closing at the solved speed', () => {
    let moved = 0;
    each(L => strikes(L, (i, abs) => {
      const sd = L.side[i], e = 1e-6, a = clapperAt(L, k(sd), abs - e, START), T = tubeAt(L, abs - e, START), b = blow(L, i, abs, START);
      expect(a.phase).toBe('drop');
      expect(Math.abs(clearance(a.th, sd * T.ph))).toBeLessThan(1e-4);
      const T1 = tubeAt(L, abs - 2 * e, START), a1 = clapperAt(L, k(sd), abs - 2 * e, START);
      expect(-(clearance(a.th, sd * T.ph) - clearance(a1.th, sd * T1.ph)) / e).toBeCloseTo(b.V, 1);
      const after = clapperAt(L, k(sd), abs + 1e-9, START), T2 = tubeAt(L, abs + 1e-9, START);
      expect(after.th).toBeCloseTo(b.th, 6); expect(T2.ph).toBeCloseTo(T.ph, 4);
      moved = Math.max(moved, Math.abs(T.ph));
    }));
    expect(moved).toBeGreaterThan(.05);                  // (the tubes really were off their rest)
  });
  it('the bounce is one honest impulse: momentum balances, restitution is E, the tube gets the note\'s own kick, the marble leaves outward', () => each(L => strikes(L, (i, abs) => {
    const b = blow(L, i, abs, START), sd = L.side[i], after = tubeAt(L, abs + 1e-10, START), I = L.tube.I, c = Math.cos(b.th - b.ph);
    expect(sd * after.dph - b.dph).toBeCloseTo(-b.J * b.arm / I, 6);
    expect(ROD * (b.wOut + b.w)).toBeCloseTo(b.J * c, 9);
    const leave = ROD * b.wOut * c - b.arm * sd * after.dph;                 // separation speed along the contact normal
    expect(leave / b.V).toBeCloseTo(E, 9); expect(b.V).toBeGreaterThan(.8 * V_MIN); expect(b.V).toBeLessThan(1.2 * V_MAX);
    expect(b.wOut).toBeGreaterThan(1); expect(Math.abs(L.kick[i])).toBe(kickOf(L.note, L.vel[i]));
  })));
  it('no penetration: either marble is always clear of the tube, except at its own strike', () => each((L, P) => {
    for (let t = START; t < 2 * P + 3; t += .007) for (const q of [0, 1]){
      const c = clearance(clapperAt(L, q, t, START).th, (q ? -1 : 1) * tubeAt(L, t, START).ph);
      if (c < -1e-9) expect.fail(`${L.note} clapper ${q} is ${c.toFixed(4)} into the tube @${t.toFixed(3)}`);
    }
  }));
  it('the swing is a damped pendulum: it obeys φ″ + 2γφ′ + ω²φ = 0, is continuous across the seam, and starts from rest', () => each((L, P) => {
    const h = 1e-4, w2 = L.tube.w0 ** 2;
    for (let t = START + .01; t < 2 * P; t += .0371){
      const s = tubeAt(L, t, START); if (s.since < 2 * h || L.T.s.some(x => Math.abs(((t - x) % P + P) % P) > P - 2 * h)) continue;
      const a = tubeAt(L, t - h, START).ph, c = tubeAt(L, t + h, START).ph;
      expect(Math.abs((a - 2 * s.ph + c) / (h * h) + 2 * GAMMA * s.dph + w2 * s.ph)).toBeLessThan(1e-3);
      expect(Math.abs((c - a) / (2 * h) - s.dph)).toBeLessThan(1e-4);
    }
    // the closed form = replaying every strike from rest, one by one, into loop 3
    const evs = []; for (let n = -1; n < 3; n++) L.T.s.forEach((s, i) => { if (s + n * P >= START) evs.push([s + n * P, i]); });
    let x = [0, 0], t = START;
    for (const [abs, i] of evs){
      x = glide(L.tube, x, abs - t); t = abs;
      const b = blow(L, i, abs, START); expect(L.side[i] * b.ph).toBeCloseTo(x[0], 9); expect(L.side[i] * b.dph).toBeCloseTo(x[1], 9);
      x = [x[0], x[1] + L.kick[i]];
    }
  }));
  it('the clappers are continuous and inside their limits; a cord only ever pulls (tension ≥ 0)', () => {
    const vTop = 2 * W0, dt = 3e-3;
    each((L, P) => { for (const q of [0, 1]){
      let a = clapperAt(L, q, START, START), b = clapperAt(L, q, START + dt, START);
      for (let t = START + 2 * dt; t < P + 2; t += dt){
        const c = clapperAt(L, q, t, START), acc = (a.th - 2 * b.th + c.th) / (dt * dt);
        if (Math.abs(c.th - b.th) > vTop * dt) expect.fail(`${L.note}/${q} jumps ${(c.th - b.th).toFixed(4)} @${t.toFixed(3)} (${c.phase})`);
        if (a.phase === c.phase && a.phase !== 'drop' && a.phase !== 'bounce'){
          if (acc > PULL + .5) expect.fail(`${L.note}/${q} hauls at ${acc.toFixed(1)} @${t.toFixed(3)} (${c.phase})`);
          if (acc < -W0 * W0 * Math.sin(b.th) - .05) expect.fail(`${L.note}/${q} pushes its cord @${t.toFixed(3)} (${c.phase}: ${acc.toFixed(2)})`);
        }
        a = b; b = c;
      }
    } });
  });
  it('a clapper always reaches its top in time and waits there; the cord leads it up, never down into the tube', () => {
    each(L => strikes(L, (i, abs) => {
      const b = blow(L, i, abs, START), top = clapperAt(L, k(L.side[i]), abs - b.drop.T - .005, START);
      expect(top.phase).toBe('top'); expect(top.th).toBeCloseTo(b.drop.A, 9); expect(b.drop.A).toBeLessThan(2.4); expect(b.up.A).toBeLessThan(b.drop.A);
    }));
    for (const side of [1, -1]) for (let th = -.13; th < 2.4; th += .05){
      const c = cordAt(th, side), lever = Math.cos(th) * c.uz + Math.sin(th) * c.uy;
      expect(lever).toBeGreaterThan(.05); expect(c.len).toBeGreaterThan(BALL_R + .05);
      expect(Math.hypot(c.ez - DRUM.z, c.ey - DRUM.y)).toBeCloseTo(DRUM.r, 12);                          // it ends on the rim…
      expect((c.ez - DRUM.z) * c.uz + (c.ey - DRUM.y) * c.uy).toBeCloseTo(0, 12);                         // …tangent to it…
      expect(side * (c.ez - DRUM.z)).toBeLessThan(0);                                                     // …on the face that climbs
      expect(c.len + DRUM.r * c.turn).toBeCloseTo(DRUM.r * Math.atan2(side * (c.ez - DRUM.z), c.ey - DRUM.y), 12);
      expect(Math.abs(c.z * c.uy - c.y * c.uz)).toBeGreaterThan(HUB + .012);                                 // clear of the hub it passes (cord radius .011)
    }
  });
  it('the shaft really drives the drums: no drum ever winds in faster than the shaft turns', () => {
    let top = 0;
    each((L, P) => { for (const [q, side] of [[0, 1], [1, -1]]) for (let t = START; t < P + 2; t += 2e-3){
      const a = clapperAt(L, q, t, START), b = clapperAt(L, q, t + 1e-5, START);
      if (a.phase === 'drop' || b.phase === 'drop') { expect(a.phase === 'drop' ? a.grip : 0).toBe(0); continue; }
      const w = (cordAt(b.th, side).turn - cordAt(a.th, side).turn) / 1e-5;
      if (w > 1e-6 && !(a.grip > 0)) expect.fail(`the drum turns with its clutch off (${a.phase})`);
      top = Math.max(top, w);
    } });
    expect(top).toBeLessThan(SPIN); expect(top).toBeGreaterThan(.5 * SPIN);
  });
  it('no UNEVEN rhythm beats the reload either: a hill-climb for the worst swing never finds a marble that misses its T_LATCH wait at the top', () => {
    let seed = 11; const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const score = (note, gaps) => {
      let t = 1, worst = 0; const evs = gaps.map(d => ({ note, t: t += d, vel: 1 }));
      for (const { lane: L } of makeFrame(evs, gaps.reduce((a, b) => a + b)).lanes) strikes(L, (i, abs) => {
        const b = blow(L, i, abs, START), top = clapperAt(L, k(L.side[i]), abs - b.drop.T - T_LATCH + 1e-6, START);
        if (abs - b.drop.T - T_LATCH > START && top.phase !== 'top') expect.fail(`${note} late (${top.phase}) for ${gaps}`);
        worst = Math.max(worst, Math.hypot(b.ph, (b.dph + GAMMA * b.ph) / L.tube.wd) * L.tube.w0 / kickOf(note, 1));
      });
      return worst;
    };
    let most = 0;
    for (const note of ['G3', 'C5', 'G5']) for (let r = 0; r < 12; r++){
      let g = Array.from({ length: 2 + r % 6 }, () => .3 + 1.2 * R()), s = score(note, g);
      for (let n = 0; n < 200; n++){ const h = [...g], i = Math.floor(R() * h.length); h[i] = Math.max(.25, h[i] + (R() - .5) * .3); const z = score(note, h); if (z >= s){ g = h; s = z; } }
      most = Math.max(most, s);
    }
    expect(most).toBeGreaterThan(1.2); expect(most).toBeLessThan(1.45);      // (the hunt really got past the allowance)
  });
  it('repeats: one tube takes MIN_GAP with its clappers in turn; faster, a second tube shares; softer reloads sooner', () => {
    const one = repeat('C5', MIN_GAP, 10); expect(one.thinned).toBe(0); expect(one.lanes.length).toBe(1);
    expect(one.lanes[0].lane.side.every((s, i, a) => !i || s === -a[i - 1])).toBe(true);
    const two = repeat('C5', MIN_GAP / 2 + .01, 20); expect(two.thinned).toBe(0); expect(two.lanes.length).toBe(2);
    expect(needOf(0, 'C5')).toBeLessThan(needOf(1, 'C5')); expect(MIN_GAP).toBeLessThan(.75); expect(one.lanes[0].lane.T.s.length).toBe(10);
    expect(demo.thinned).toBe(0);
  });
  it('the jaws close by the note\'s end, are open for every strike, and armed tubes hang still', () => {
    const L = makeLane('C4', [{ s: 1, v: 1, d: .8, side: 1 }, { s: 3, v: 1, d: 0, side: -1 }], 6);
    expect(tubeAt(L, 1.8, START).jaws).toBeCloseTo(1, 9); expect(tubeAt(L, 1.81, START).sounding).toBe(Infinity); expect(tubeAt(L, 3 + 2.8, START).jaws).toBe(0);
    each(L => { strikes(L, (i, abs) => { expect(tubeAt(L, abs - 1e-6, START).jaws).toBe(0); expect(tubeAt(L, abs + 1e-6, START).jaws).toBe(0); });
    });
    for (const { lane } of demo.lanes){ const a = tubeAt(lane, -2.4, START); expect(a.ph).toBe(0); expect(a.jaws).toBe(1); }
  });
  it('strike() is contact and exact restitution for any swing; at rest it closes at the note\'s own speed', () => {
    const T = tubeOf('G5');
    for (const v of [0, .5, 1]) expect(strike(T, kickOf('G5', v), 0, 0).V).toBeCloseTo(speedOf(v), 9);
    for (const ph of [-.24, -.1, 0, .15, .24]) for (const dph of [-1, 0, 1]){ const m = strike(T, .5, ph, dph); expect(clearance(m.th, ph)).toBeCloseTo(0, 12); expect(ROD * m.w * Math.cos(m.th - ph) + m.arm * dph).toBeCloseTo(m.V, 12); }
    expect(REACH).toBeGreaterThan(BALL_R); expect(kickOf('G5', 1)).toBeGreaterThan(kickOf('G3', 1));
  });
  it('no rhythm swings a tube past what the reload time allows for (every repeat rate, both ends of the frame)', () => {
    for (const note of ['G3', 'C5', 'G5']) for (let gap = .3; gap < 3; gap += .05){
      const N = Math.floor(16 / gap);
      for (const { lane: L } of makeFrame(Array.from({ length: N }, (_, i) => ({ note, t: 1 + i * gap, vel: 1 })), N * gap + .001).lanes)
        L.T.s.forEach((s, i) => { const b = blow(L, i, s + 3 * L.P, START), before = L.sides[k(L.side[i])], j = before.idx.indexOf(i);
          const swing = Math.hypot(b.ph, (b.dph + GAMMA * b.ph) / L.tube.wd);
          expect(swing, `${note} every ${gap.toFixed(2)}`).toBeLessThan(LOOSE * kickOf(note, 1) / L.tube.w0); expect(b.drop.A).toBeLessThan(2.4);
          expect(before.L.gaps.at(j - 1)).toBeGreaterThan(b.drop.T); });
    }
  });
});

describe('Chimes — the voice', () => {
  const mag = ({ samples, sr }, hz, from = 0, secs = 1) => { let a = 0, b = 0; const i0 = Math.round(from * sr), n = Math.round(secs * sr); for (let i = 0; i < n; i++){ const w = 2 * Math.PI * hz * i / sr; a += samples[i0 + i] * Math.cos(w); b += samples[i0 + i] * Math.sin(w); } return Math.hypot(a, b) / n; };
  it('has the free-free partials and NO fundamental; modes 4 : 6 sit an octave apart', () => {
    expect(MODES[3][0]).toBeCloseTo(2, 9); expect(MODES[5][0]).toBeCloseTo(4, 2);
    const v = chimeVoice('C4'), f = noteHz('C4');
    expect(mag(v, f)).toBeLessThan(.02 * mag(v, 2 * f - .4)); 
    for (const m of [1, 2, 3, 4, 5]) expect(mag(v, f * MODES[m][0] - MODES[m][3] / 2)).toBeGreaterThan(8 * mag(v, f));
  });
  it('is long, darker than the Tubular Bells voice, and stops early in a damped bucket', () => {
    const v = chimeVoice('C4'), b = bellVoice('C4'), rms = (x, t) => { let s = 0; const i0 = Math.round(t * x.sr), n = Math.round(.3 * x.sr); for (let i = 0; i < n; i++) s += x.samples[i0 + i] ** 2; return Math.sqrt(s / n); };
    expect(rms(v, 2.5) / rms(v, .1)).toBeGreaterThan(1.5 * rms(b, 2.5) / rms(b, .1));
    expect(chimeVoice('C4~0.5').samples.length).toBeLessThan(v.sr);
  });
});

describe('Chimes — the drawn machine', () => {
  it('at a strike the marble\'s drawn parts touch the drawn collar and go no deeper (no band on the striking face)', () => {
    const start = START, I = M.make({ envMap: null, glowTex: null, THREE }), one = [[0, 'G5', 1], [3, 'G5', 1], [6, 'G5', 1]];
    const root = I.build(one, { rollT: ROLL_T, beat, P, start, floorY: 0, ceilY: 30, loopBeats: M.demo.beats }), v = new THREE.Vector3();
    for (const b of [0, 3, 6]){
      const t = ROLL_T + b * beat; I.update(t - 1e-6, P, .01, { started: true, skipStrikes: true, onStrike(){} }); root.updateMatrixWorld(true);
      const all = []; root.traverse(o => o.isMesh && all.push(o));
      const collar = all.find(o => o.geometry.parameters.height === .42), inv = collar.matrixWorld.clone().invert(); let near = 9;
      for (const m of all.filter(o => o.geometry.type === 'SphereGeometry' || (o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - BALL_R) < .01))){
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (Math.abs(v.y) < .21) near = Math.min(near, Math.hypot(v.x, v.z)); }
      }
      expect(near).toBeGreaterThan(.15 - .001); expect(near).toBeLessThan(.15 + .01);
    }
  });
  it('neighbours never touch: every moving part stays inside its own lane', () => {
    const I = M.make({ envMap: null, glowTex: null, THREE }), root = I.build(M.demo.part, { rollT: ROLL_T, beat, P, start: START, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
    const n = demo.lanes.length, box = new THREE.Box3(), at0 = new Map(), moving = new Set();
    root.traverse(o => o.isMesh && at0.set(o, null));
    for (let t = START; t < P; t += .11){
      I.update(t, P, .11, { started: true, skipStrikes: true, onStrike(){} }); root.updateMatrixWorld(true);
      for (const [o, m] of at0){ const now = o.matrixWorld.toArray(); if (m && now.some((x, i) => Math.abs(x - m[i]) > 1e-6)) moving.add(o); at0.set(o, now); }
    }
    let checked = 0;
    for (const o of moving){
      box.setFromObject(o, true); if (box.max.x - box.min.x > 1 || box.min.x > n * .31) continue;     // (the line shafts and the flywheel turn in place)
      const mid = (box.min.x + box.max.x) / 2, lane = Math.round(mid / .62 + (n - 1) / 2), x = (lane - (n - 1) / 2) * .62;
      if (lane < 0 || lane >= n) continue;
      expect(box.min.x).toBeGreaterThan(x - .305); expect(box.max.x).toBeLessThan(x + .305); checked++;
    }
    expect(checked).toBeGreaterThan(10 * n);
  });
});

describe('Chimes — fits any input', () => {
  it('garbage and 500 random events never throw, and what is kept is still honest', () => {
    const garbage = [null, 7, [], ['x'], [1, 'H9'], [2, 'C4', 0], [NaN, 'C4'], [3, 'C#9'], [4, 'C0', .5], [5, 'C4', 1, NaN], [-1, 'C4']];
    for (const e of fitPart(garbage).events){ expect(noteNum(e[1])).toBeGreaterThanOrEqual(LO); expect(noteNum(e[1])).toBeLessThanOrEqual(HI); }
    const many = Array.from({ length: 500 }, (_, i) => [(i * 7919 % 3200) / 100, ['C', 'D', 'E', 'F#', 'G#', 'A#'][i % 6] + (3 + i % 4), ((i * 31) % 100) / 100 + .01, i % 5 ? 0 : .5]);
    const f = frameOf(many);
    expect(f.lanes.length).toBeLessThanOrEqual(MAX_LANES);
    expect(fitPart(Array.from({ length: 2000 }, (_, i) => [i / 100, 'C4', .5])).events.length).toBe(MAX_EVENTS);
    for (const { lane: L } of f.lanes) strikes(L, (i, abs) => {
      const b = blow(L, i, abs, START), top = clapperAt(L, k(L.side[i]), abs - b.drop.T - .005, START);
      expect(top.phase).toBe('top'); expect(Math.abs(b.ph)).toBeLessThan(.35);
    });
    const I = M.make({ envMap: null, glowTex: null, THREE }), warn = console.warn;
    console.warn = () => {};
    try {
      for (const part of [garbage, many, [], undefined]) for (const start of [START, -Infinity]){
        I.build(part, { rollT: ROLL_T, beat, P, start, floorY: 0, ceilY: 30, loopBeats: M.demo.beats });
        M.voiceIds(part, { rollT: ROLL_T, beat, P });
        for (let t = -2.4; t < P; t += .1) I.update(t, P, .1, { started: true, skipStrikes: false, onStrike(){} });
      }
    } finally { console.warn = warn; }
  });
});
