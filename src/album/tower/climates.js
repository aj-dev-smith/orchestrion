/* ============================================================
   ALTITUDE IS THE HOUR. Every floor of the tower is stuck in its own hour and its own weather; a leg names the
   climates it passes through at which second (climate: [[t, 'name'], …]) and everything in between is mixed. PURE data.
   Colours are LINEAR light. sun: [bearing°, elevation°] of the key light. key: its strength on things · zen mid hor low:
   the sky overhead, half way, at the horizon, and what lies below it · glow: round the sun · disc: the sun itself ·
   haze: how thick the air is (1 / u) and hazeY the height over which it thins out · stars · cirrus: high thin cloud ·
   deck: [coverage, density, ambient] of the cloud sea (0: none) · cloud / shade: its lit and shaded colour ·
   env: how much sky a metal mirrors · expo · frost wet rain ash … 0..1 dressings (materials and particles read them)
   ============================================================ */
import { smooth } from './path.js';
const c = (r, g, b) => [r, g, b];
export const CLIMATES = {
  firstlight: { sun: [152, -2.2], key: .5, keyCol: c(1, .40, .22), zen: c(.0030, .0068, .030), mid: c(.012, .024, .095), hor: c(.30, .100, .062), low: c(.020, .028, .075), glow: c(.80, .22, .075), disc: 0, haze: .00036, hazeY: 130, stars: 1.2, cirrus: .4, cirCol: c(.15, .045, .065), deck: [.66, .10, 1], cloud: c(.42, .125, .080), shade: c(.020, .042, .125), env: 1.8, expo: 1.0, frost: 1 },
  sunrise:    { sun: [150, 4.2], key: 4.6, keyCol: c(1, .58, .30), zen: c(.028, .078, .26), mid: c(.10, .20, .46), hor: c(1.05, .54, .29), low: c(.18, .17, .28), glow: c(1.8, .74, .25), disc: 60, haze: .0006, hazeY: 120, stars: .10, cirrus: .8, cirCol: c(1.0, .42, .30), deck: [.64, .10, 1], cloud: c(1.9, .92, .50), shade: c(.12, .165, .36), env: 1.1, expo: 1, frost: .85 },
  morning:    { sun: [128, 17], key: 4.6, keyCol: c(1, .84, .62), zen: c(.07, .20, .56), mid: c(.22, .42, .80), hor: c(1.05, .98, .86), low: c(.62, .64, .70), glow: c(1.3, .95, .6), disc: 40, haze: .0010, hazeY: 110, stars: 0, cirrus: .5, cirCol: c(1.1, 1, .92), deck: [.64, .085, 1], cloud: c(1.8, 1.5, 1.2), shade: c(.27, .35, .55), env: 1, expo: .92, wet: .55, glory: 1 },
  highmorning:{ sun: [100, 44], key: 6.6, keyCol: c(1, .92, .76), zen: c(.022, .10, .46), mid: c(.085, .29, .80), hor: c(.74, .90, 1.04), low: c(.26, .42, .72), glow: c(.9, .8, .6), disc: 40, haze: .0007, hazeY: 100, stars: 0, cirrus: .4, cirCol: c(1.1, 1.08, 1), deck: [.70, .085, 1], cloud: c(2.35, 2.12, 1.80), shade: c(.15, .26, .54), env: .9, expo: .86, wet: .4, glory: 1 },
  noon:       { sun: [70, 52], key: 7.0, keyCol: c(1, .82, .50), zen: c(.012, .085, .23), mid: c(.10, .25, .36), hor: c(1.30, .84, .40), low: c(.13, .20, .33), glow: c(1.5, .95, .36), disc: 24, haze: .0005, hazeY: 160, stars: 0, cirrus: .25, cirCol: c(1.4, 1.05, .62), deck: [.60, .055, 1], cloud: c(2.35, 1.95, 1.38), shade: c(.055, .13, .34), env: .8, expo: .86, pollen: 1 },
  amber:      { sun: [58, 21], key: 7.0, keyCol: c(1, .60, .26), zen: c(.024, .060, .22), mid: c(.20, .17, .36), hor: c(1.65, .72, .24), low: c(.15, .12, .27), glow: c(2.2, 1.0, .30), disc: 34, haze: .0006, hazeY: 150, stars: 0, cirrus: .7, cirCol: c(1.6, .74, .36), deck: [.60, .05, 1], cloud: c(2.3, 1.10, .48), shade: c(.095, .075, .22), env: .85, expo: .92, pollen: .8 },
  dusk:       { sun: [46, 3], key: 3.3, keyCol: c(1, .42, .22), zen: c(.022, .030, .13), mid: c(.13, .070, .27), hor: c(1.05, .34, .20), low: c(.10, .065, .12), glow: c(1.6, .5, .2), disc: 14, haze: .0010, hazeY: 150, stars: .25, cirrus: 1, cirCol: c(.95, .28, .26), deck: [.64, .05, 1], cloud: c(1.05, .40, .33), shade: c(.080, .054, .19), env: 1.1, expo: 1.05 },
  midnight:   { sun: [205, 38], key: .7, keyCol: c(.42, .56, 1), zen: c(.0045, .0065, .020), mid: c(.011, .014, .042), hor: c(.105, .036, .088), low: c(.062, .020, .060), glow: c(.05, .06, .1), disc: 0, haze: .0020, hazeY: 200, stars: 0, cirrus: .5, cirCol: c(.05, .035, .07), deck: [.8, .05, 1], cloud: c(.070, .055, .11), shade: c(.030, .024, .054), env: 2.0, expo: 1.25, wet: 1, rain: 1.1 },
  sea:        { sun: [20, 70], key: 1.8, keyCol: c(.35, .95, .9), zen: c(.05, .42, .46), mid: c(.018, .17, .22), hor: c(.008, .075, .11), low: c(.002, .018, .035), glow: c(.1, .5, .5), disc: 0, haze: .014, hazeY: 4000, stars: 0, cirrus: 0, cirCol: c(0, 0, 0), deck: [0, 0, 0], cloud: c(0, 0, 0), shade: c(0, 0, 0), env: 1.3, expo: 1.2, wet: 1, sea: 1 },
  seabed:     { sun: [20, 70], key: .7, keyCol: c(.3, .8, .9), zen: c(.012, .10, .14), mid: c(.006, .045, .07), hor: c(.004, .022, .036), low: c(.030, .008, .004), glow: c(0, 0, 0), disc: 0, haze: .018, hazeY: 4000, stars: 0, cirrus: 0, cirCol: c(0, 0, 0), deck: [0, 0, 0], cloud: c(0, 0, 0), shade: c(0, 0, 0), env: 1.5, expo: 1.3, wet: 1, sea: 1 },
  furnace:    { sun: [0, -60], key: 3.4, keyCol: c(1, .36, .08), zen: c(.020, .010, .008), mid: c(.07, .022, .010), hor: c(.42, .10, .022), low: c(2.0, .52, .09), glow: c(.4, .1, .02), disc: 0, haze: .0065, hazeY: 4000, stars: 0, cirrus: 0, cirCol: c(0, 0, 0), deck: [0, 0, 0], cloud: c(0, 0, 0), shade: c(0, 0, 0), env: 1, expo: 1, soot: 1, embers: 1 },
  ash:        { sun: [10, 60], key: .9, keyCol: c(1, .55, .32), zen: c(.17, .065, .036), mid: c(.085, .060, .056), hor: c(.070, .064, .068), low: c(.034, .037, .046), glow: c(.1, .04, .02), disc: 0, haze: .0085, hazeY: 4000, stars: 0, cirrus: 0, cirCol: c(0, 0, 0), deck: [0, 0, 0], cloud: c(0, 0, 0), shade: c(0, 0, 0), env: 1.4, expo: 1.2, ash: 1, soot: 1 },
  cavern:     { sun: [160, 34], key: 1.7, keyCol: c(.62, .74, 1), zen: c(.010, .013, .024), mid: c(.012, .017, .034), hor: c(.030, .042, .080), low: c(.006, .009, .018), glow: c(.10, .13, .22), disc: 0, haze: .0050, hazeY: 4000, stars: 0, cirrus: 0, cirCol: c(0, 0, 0), deck: [0, 0, 0], cloud: c(0, 0, 0), shade: c(0, 0, 0), env: 1.7, expo: 1.2 },
  space:      { sun: [150, 4], key: 3, keyCol: c(1, .9, .8), zen: c(.0012, .0016, .006), mid: c(.0016, .003, .012), hor: c(.03, .10, .32), low: c(.02, .05, .12), glow: c(.25, .22, .25), disc: 30, haze: .00001, hazeY: 200, stars: 1.6, cirrus: 0, cirCol: c(0, 0, 0), deck: [.62, .05, 1], cloud: c(.5, .55, .7), shade: c(.04, .06, .12), env: 1.6, expo: 1.1 },
  day:        { sun: [140, 11], key: 5, keyCol: c(1, .74, .44), zen: c(.06, .16, .46), mid: c(.24, .38, .66), hor: c(1.5, .98, .58), low: c(.55, .46, .46), glow: c(1.9, 1.05, .45), disc: 40, haze: .0008, hazeY: 120, stars: 0, cirrus: .8, cirCol: c(1.4, .92, .66), deck: [.62, .06, 1], cloud: c(2.2, 1.5, 1.02), shade: c(.32, .34, .52), env: 1.05, expo: .95, frost: .2 },
};
const NUM = ['key', 'disc', 'haze', 'hazeY', 'stars', 'cirrus', 'env', 'expo', 'frost', 'wet', 'rain', 'ash', 'soot', 'sea', 'pollen', 'embers', 'glory'], VEC = ['sun', 'keyCol', 'zen', 'mid', 'hor', 'low', 'glow', 'cirCol', 'deck', 'cloud', 'shade'];
export function mixClimate(A, B, u){
  if (u <= 0 && A.done) return A; const o = { done: true };
  for (const k of NUM){ const a = A[k] ?? 0, b = B[k] ?? 0; o[k] = k === 'haze' ? Math.exp(Math.log(a) * (1 - u) + Math.log(b) * u) : a + (b - a) * u; }
  for (const k of VEC) o[k] = A[k].map((a, i) => a + (B[k][i] - a) * u);
  return o;
}
/** track = [[t, 'name' | {…}], …] in time order → the climate at t */
export function climateAt(track, t){
  const C = k => typeof k === 'string' ? CLIMATES[k] : k; let i = 0; while (i < track.length - 1 && t > track[i + 1][0]) i++;
  const a = track[i], b = track[Math.min(track.length - 1, i + 1)]; return mixClimate(C(a[1]), C(b[1]), a === b ? 0 : smooth(a[0], b[0], t));
}
