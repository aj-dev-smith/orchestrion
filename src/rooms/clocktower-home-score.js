/* ============================================================
   HOME: what the clock does when the marble comes back. PURE (no THREE, no DOM): the song's cues → closed-form
   functions of songTime. The Clocktower's own score (clocktower-score.js) still keeps time underneath.

   THE IDEA. In track 1 a clock was wound. What it was wound WITH are the eight worlds the marble has been through:
   eight glass marbles, each as big as a house, each with a world inside, hung on toothed brass racks from a crown
   gear that the album's spine turns. Asleep they are eight pearls under the vault, all alike. Every time the music
   remembers a world the crown moves on an eighth, that marble comes down in front of the dial, its glass clears, and
   the notes that quote it play it. For HOME three walls of the clock lie back like petals and all eight go round
   in full noon. Then the clock is set back: a tick a world, a tick an hour, until it is before dawn again
   and the pearls are up, and everything stands as it stood before the first note of track 1.

     solveHome(cues, G) → null (no `world.home`), or {
       worlds: [{ key, at, leave, notes }]         in album order
       turn(t)             the crown, rad · slot(k, t): world k's place on it, rad (0 = in front of the great dial)
       place(k, t, out)    [x, y, z, yaw] of marble k
       low(k, t) 0..1      how far its rack is let down · wake(k, t) 0..1: pearl → clear glass
       play(k, t, hot, stay)   its NS slots: `hot` a note just struck there, `stay` it has been struck (a flower stays open)
       heat(k, t)          how hard it is being played, 0..~1.3
       rings(k, t, out)    its last 8 notes: [age s, pitch 0..1, velocity, seed] × 8 (age 99 = none)
       hour(t)             the hands: from where track 1 let them go, to XII on the great chord (`noon`), then back an hour a tick
       sun(t, out), over(t)  the sun climbs to the XII and goes back down · how much of it the moon leaves, 0..1
       moon(t)             the moon's place along its path over the sun, in sun radii (0 = total)
       noon, cast(t, out)  0..1 the high daylight · the colour of this world's light [r, g, b]
       open(t) 0..1        the petals
     }
   song.world.home: { worlds: [{ key, at, notes: [[beat, midi, vel, voice?]…] } × 8], full: beat, noon: beat, eclipse: [in, total, out, clear],
     back: [first tick, beats a tick], hours: [from, to] }
   ============================================================ */
const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const NW = 8, NS = 24, NR = 8;
export const CROWN = { x: 0, z: 6, R: 41, Y: 104, PARK: 85, LOW: 41, BALL: 12, TEETH: 144, PINION: 56 };   // (R, BALL: a marble goes round between the stage and the winding key. The pinion is on the spine)
export const PIN = [40, -56], MOD = Math.hypot(PIN[0] - CROWN.x, PIN[1] - CROWN.z) * 2 / (CROWN.TEETH + CROWN.PINION);   // (a tooth's module: pitch diameter / teeth)
export const HINGE = { DOWN: 125, OPEN: 60 * DEG };                          // a petal's hinge, under its dial's centre; how far it lies back
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
/** points → a curve that rests at each of them */
const curve = (pts, f = smooth) => x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]){ const [a, u] = pts[i - 1], [b, v] = pts[i]; return u + (v - u) * f((x - a) / (b - a)); } return pts[pts.length - 1][1]; };
/** 0 → 1 over [0, T] at an even pace, with ramps r long at both ends */
const cruise = (x, T, r) => { x = clamp(x, 0, T); const v = 1 / (T - r); return x < r ? v * x * x / (2 * r) : x > T - r ? 1 - v * (T - x) ** 2 / (2 * r) : v * (x - r / 2); };

/** which of a world's 24 places a note plays (i: the i-th of N notes the first time it is remembered) */
export const SLOT = {
  arabesque: (m, i) => i % NS,                                               // a blossom a note
  bumblebee: m => ((m - 57) % NS + NS) % NS,                                 // a cell a semitone: his chromatic line walks
  'little-fugue': (m, i, N) => i < N ? Math.floor(i * NS / N) : i % NS,      // a pick of the shuttle: the cloth grows downward
  'maple-leaf': (m, i) => (m * 5 + i * 11) % NS,                             // a window
  aquarium: m => m % 8,                                                      // a jellyfish
  furnace: (m, i) => i % 5,                                                  // a hammer
  'clair-de-lune': (m, i) => (m * 7 + i) % NS,                               // a firefly
  jupiter: m => clamp(Math.round((m - 54) / 26 * 10), 0, 10),                // a band: low notes south
};
const DECAY = { arabesque: .9, bumblebee: .45, 'little-fugue': .6, 'maple-leaf': .55, aquarium: .8, furnace: .55, 'clair-de-lune': 1.6, jupiter: .9 };
const CAST = { arabesque: [.96, 1.06, .98], bumblebee: [1.16, .92, .58], 'little-fugue': [1.05, .92, .90], 'maple-leaf': [1.10, .74, .86], aquarium: [.42, .92, .86], furnace: [1.10, .50, .26], 'clair-de-lune': [.80, .92, 1.10], jupiter: [1.10, .92, .78] };

export function solveHome(cues, G){
  const H = cues?.world?.home, beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6; if (!H || !Array.isArray(H.worlds) || H.worlds.length !== NW || !G) return null;
  const P = G.P, at = b => rollT + b * beat, tau = t => t < 0 ? t : t - Math.floor(t / P) * P, B = t => (tau(t) - rollT) / beat;
  const full = H.full ?? 208, noonB = H.noon ?? 252, [back, every] = H.back || [256, 2], E = H.eclipse || [152, 162, 181, 188], [h0, h1] = H.hours || [6.275, 5.508], D8 = TAU / 8, MOVE = 6;
  const worlds = H.worlds.map((w, k) => { const notes = (w.notes || []).filter(n => n.every(Number.isFinite)).map(([b, m, v, voice = 0]) => ({ t: at(b), b, m, v, voice })).sort((a, b) => a.t - b.t);
    const next = H.worlds[k + 1]?.at ?? full, N = notes.filter(n => n.b < next).length || 1, slots = Array.from({ length: NS }, () => []), f = SLOT[w.key] || ((m, i) => i % NS);
    notes.forEach((n, i) => { n.slot = f(n.m, i, N); slots[n.slot].push(n); });
    return { key: w.key, at: w.at, leave: back + every * (NW - 1 - k), notes, slots, tau: DECAY[w.key] || .6 }; });

  // the crown: an eighth a world, landing on its downbeat; an even walk through HOME; at rest half way between two places
  const LAP = 3.5 * D8, turnB = b => { let a = 0; for (let k = 1; k < NW; k++) a += D8 * ease((b - worlds[k].at + MOVE) / MOVE); return a + LAP * cruise(b - full + 2, noonB - full + 2, 6); };
  const END = (NW - 1) * D8 + LAP + D8 / 2;                                   // (…and the last half eighth while the clock is set back: eight pearls all alike look as they did)
  const turn = t => turnB(B(t)) + D8 / 2 * ease((B(t) - back) / (every * NW));
  const slot = (k, t) => turn(t) - k * D8;
  const low = (k, t) => { const b = B(t), w = worlds[k]; return ease((b - w.at + MOVE) / MOVE) * (1 - ease((b - w.leave) / 4)); };
  const wake = (k, t) => { const b = B(t), w = worlds[k]; return smooth((b - w.at + 2.5) / 3) * (1 - smooth((b - w.leave + .2) / 2.2)); };
  const place = (k, t, out) => { const a = slot(k, t), l = low(k, t), aside = 1 - Math.cos(a), y = CROWN.PARK + (CROWN.LOW + (k % 2 ? 3 : -5) * smooth(aside * 1.2) - (k === 6 ? 8.5 * (1 - smooth(aside * 1.2)) : 0) - CROWN.PARK) * l, r = CROWN.R;
    out[0] = CROWN.x + Math.sin(a) * r; out[1] = y; out[2] = CROWN.z - Math.cos(a) * r; out[3] = -a; return out; };

  const last = (L, x) => { let a = 0, b = L.length; while (a < b){ const m = (a + b) >> 1; if (L[m].t <= x) a = m + 1; else b = m; } return a; };
  const hit = (dt, k) => dt < 0 ? 0 : Math.min(1, dt / .035) * Math.exp(-dt / k);
  const play = (k, t, hot, stay) => { const w = worlds[k], x = tau(t), gone = 1 - smooth((B(t) - w.leave) / 3);
    for (let s = 0; s < NS; s++){ const L = w.slots[s], n = last(L, x); let h = 0; for (let i = n - 1; i >= 0 && i > n - 4; i--) h = Math.max(h, (.3 + .8 * L[i].v) * hit(x - L[i].t, w.tau)); hot[s] = h; const d = L.length ? x - L[0].t + .06 : -1; stay[s] = gone * (d <= 0 ? 0 : d < .55 ? (u => 1 - (1 - u) ** 3 * (1 + 2.2 * u))(d / .55) : 1); } };
  const heat = (k, t) => { const w = worlds[k], x = tau(t), n = last(w.notes, x); let h = 0; for (let i = n - 1; i >= 0 && i > n - 12; i--) h += w.notes[i].v * hit(x - w.notes[i].t, w.tau * .8); return Math.min(1.4, h * .55); };
  const rings = (k, t, out) => { const w = worlds[k], x = tau(t), n = last(w.notes, x); for (let j = 0; j < NR; j++){ const e = w.notes[n - 1 - j], o = 4 * j; if (!e || x - e.t > 9){ out[o] = 99; out[o + 1] = out[o + 2] = out[o + 3] = 0; continue; } out[o] = x - e.t; out[o + 1] = clamp((e.m - 36) / 60); out[o + 2] = e.v; out[o + 3] = (e.m * .618 + (n - 1 - j) * .37) % 1; } return out; };
  const voices = (k, t, v) => { const w = worlds[k], x = tau(t), n = last(w.notes, x); for (let i = n - 1; i >= 0 && i > n - 40; i--) if (w.notes[i].voice === v) return w.notes[i]; return null; };

  // the hands and the light
  const back0 = t => clamp((B(t) - back) / (every * NW));
  const step = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3 * (1 + 3 * u);
  const hour = t => { const b = B(t); if (b < back) return h0 + (12 - h0) * clamp(G.turn(tau(t)) / noonB); let h = 12; const S = [1, 1, 1, 1, 1, 1, 6 - h1, 0]; for (let i = 0; i < NW; i++) h -= S[i] * step((b - back - every * i) * beat / .62); return h; };
  const elev = curve([[0, 11.5], [worlds[0].at, 14], [worlds[4].at, 19], [E[1], 21], [E[3], 21.5], [full, 25.5], [noonB, 27.5]], x => x), azim = curve([[E[0], -6], [full, 0]]), down = u => 27.5 - 46 * u ** 1.25;
  const sun = (t, out) => { const b = B(t), u = back0(t), e = (u > 0 ? down(u) : elev(b)) * DEG, a = azim(b) * DEG; out[0] = Math.sin(a) * Math.cos(e); out[1] = Math.sin(e); out[2] = -Math.cos(a) * Math.cos(e); return out; };
  const path = curve([[E[0], -2.15], [E[1], -.03], [E[2], .03], [E[3], 2.15]], x => x), moon = t => { const b = B(t); return b <= E[0] || b >= E[3] ? 9 : path(b); };
  const over = t => { const m = Math.abs(moon(t)); return m > 2.1 ? 1 : clamp((m - .04) / 2.06) ** .85; };
  const high = curve([[0, 0], [worlds[0].at, .35], [worlds[4].at - 4, .5], [E[3], .45], [full - 3, .5], [full, 1], [back, 1], [back + every * 3, 0]]);
  const w0 = [1, 1, 1], C = worlds.map(w => CAST[w.key] || w0);
  const cast = (t, out) => { const b = B(t); out[0] = out[1] = out[2] = 1; for (let k = 0; k < NW; k++){ const a = worlds[k].at, z = k < NW - 1 ? worlds[k + 1].at : full, u = smooth((b - a + 3) / 3.5) * (1 - smooth((b - z + 3) / 3.5)); for (let i = 0; i < 3; i++) out[i] += (C[k][i] - 1) * u; } return out; };
  const open = t => { const b = B(t), u = ease((b - full + 7) / 7); return u * (1 - ease((b - back - 1) / (every * NW - 3))); };
  return { worlds, P, at, B, full, noonB, back, every, END, turn, slot, low, wake, place, play, heat, rings, voices, hour, sun, moon, over, noon: t => high(B(t)), cast, open, back0 };
}
