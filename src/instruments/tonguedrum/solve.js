/* ============================================================
   TONGUE DRUM — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. A steel tank drum with leaf-shaped tongues cut into its flat top. Each pitch owns
   one tongue and one marble that only ever touches that tongue.
   · between strikes the marble flies the solved vertical arc for the gap (v0 = g·gap/2), so it
     lands exactly on the beat and rhythm reads as bounce height
   · a gap longer than DT_MAX parks the marble on an electromagnet at the arc's apex
   · a real bounce is lossy, so the TONGUE pays the difference: a solenoid under the drum draws the
     tongue down like a leaf spring and lets it snap up through the contact. The tongue bends about
     its root (tongueAngle) and is exactly flat at every strike.
   The schedule is engine.js's dribble (dribbleLane / dribbleAt / dribblePiston).
   Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { dribbleLane, dribbleAt, dribblePiston, G, noteNum } from '../../engine.js';

export const g = -G.y;                       // |gravity| = 14.5 u/s² (the ONE gravity — never change it)
export const DT_MAX = .9;                    // the longest free flight (s); a longer gap parks on the magnet
export const H = g * DT_MAX * DT_MAX / 8;    // the magnet's height = the max apex (ball underside above the bar)
export const E = .6;                         // restitution: marble ↔ bar (a real bounce keeps only E of its speed)
export const KICK = .07, KICK_MAX = .26;     // the tongue's draw per unit Δv, and its travel cap at the strike point (u)
export const BALL_R = .18;                   // marble radius
export const LO = 45, HI = 81;               // playable range (MIDI: A2 … A5); strays fold by octaves
export const MAX_LANES = 10;                 // at most this many pitches (one tongue each); the rarest are dropped
export const NOTE_RE = /^[A-G]#?\d$/;        // a pitch name (sharps only: 'C4', 'F#5')

const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);

/** Fit ANY part to the machine — never throws (a MIDI import or a hand-written song may send
    garbage): drops malformed events, folds out-of-range pitches by octaves, keeps the
    MAX_LANES most-used pitches. → { events: [[beat, note, vel, dur]], warnings: [...] }.
    build() and voiceIds() BOTH call this, so the bake and the strikes can never disagree. */
export function fitPart(part){
  const warnings = [], events = [];
  let bad = 0, folded = 0;
  for (const e of Array.isArray(part) ? part : []){
    if (!Array.isArray(e)) { bad++; continue; }
    const [beat, note, vel = 1, dur = 0] = e;
    if (!Number.isFinite(beat) || typeof note !== 'string' || !NOTE_RE.test(note) || !(vel > 0)) { bad++; continue; }
    const n = noteNum(note), f = fold(n);
    if (f !== n) folded++;
    events.push([beat, nameOf(f), Math.min(1, vel), Number.isFinite(dur) ? Math.max(0, dur) : 0]);
  }
  if (bad) warnings.push(`dropped ${bad} malformed event${bad > 1 ? 's' : ''}`);
  if (folded) warnings.push(`folded ${folded} note${folded > 1 ? 's' : ''} into ${nameOf(LO)}–${nameOf(HI)}`);
  const count = new Map();
  for (const e of events) count.set(e[1], (count.get(e[1]) || 0) + 1);
  if (count.size > MAX_LANES){
    const keep = new Set([...count].sort((a, b) => b[1] - a[1] || noteNum(a[0]) - noteNum(b[0])).slice(0, MAX_LANES).map(c => c[0]));
    warnings.push(`kept the ${MAX_LANES} most-used pitches (dropped ${count.size - MAX_LANES})`);
    return { events: events.filter(e => keep.has(e[1])), warnings };
  }
  return { events, warnings };
}

/* ---- the drum's top ---- */
export const ROOT_R = 3.05;                  // every tongue is rooted on this circle; its free tip points at the centre
export const TONGUE_W = .82;                 // width at the root (it tapers to the tip)
/** A tongue's length — a PURE FN OF ITS NOTE: a cantilever's pitch goes as 1/L², so an octave up is 1/√2 as long. */
export const tongueLen = note => 1.86 * Math.pow(2, -(noteNum(note) - LO) / 40);
/** where the marble lands, measured from the root (the sweet spot, short of the tip) */
export const strikeLen = note => tongueLen(note) * .76;
/** the bend about the root that puts the strike point `head` above (+) or below (−) flat */
export const tongueAngle = (note, head) => Math.asin(head / strikeLen(note));
/** Seats round the drum: a real tongue drum zigzags — the lowest at the front, then alternately left
    and right as the scale climbs, so neighbours in pitch sit across from each other.
    → n angles (rad, 0 = toward the audience), in pitch order. */
export function seats(n){
  return Array.from({ length: n }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2 * Math.PI / n);
}

/** One lane, solved ONCE at build: its strike times (loop-local s), their velocities, the loop
    period P. vel[i] belongs to the lane's i-th strike (L.s — sorted, wrapped, de-duplicated). */
export function makeLane(times, vels, P){
  const L = dribbleLane(times, P, { dtMax: DT_MAX });
  const wrap = t => ((t % P) + P) % P;                  // (the same wrap dribbleLane keys its strikes by)
  const byS = new Map();
  times.forEach((t, k) => { const s = wrap(t); byS.set(s, Math.max(byS.get(s) ?? 0, vels[k] ?? 1)); });
  return { L, vel: L.s.map(s => byS.get(s) ?? 1) };
}

/** The lane at songTime t (start = the armed instant: before the lane's first strike after it,
    the marble hangs on its magnet). Returns
      ball   height of the marble's underside above the FLAT tongue (u)
      vy     its vertical speed
      head   the tongue's offset at the strike point (exactly 0 at every strike)
      held   on the magnet (the coil is energised)
      armed  nothing has struck yet (the count-in)
      i, since, until, abs   the strike just left, time since it / to the next, its absolute time */
export function laneAt(lane, t, start = -Infinity){
  const tc = Math.max(t, start);                        // (dribbleAt clamps the same way)
  const d = dribbleAt(lane.L, tc, start);
  const head = dribblePiston(lane.L, tc, { e: E, k: KICK, maxA: KICK_MAX, start });
  const armed = d.i < 0;
  return { ball: d.y, vy: d.vy, head, held: d.mode === 'hold', armed, i: d.i,
           since: d.since, until: d.until, abs: armed ? -Infinity : tc - d.since };
}
