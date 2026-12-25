/* ============================================================
   WHERE THE WORLDS ARE. The tower was built by one throw: leg 8's cannon fires the marble from the bottom (y 0)
   so that it comes to rest at the orrery 11 s later, y(t) = 159.5 t − 7.25 t². Each world stands where that flight
   passes on an ONSET OF THE MARBLE'S TUNE (.5 1.25 1.5 2 2.5 4 4.5 s): the uneven gaps between the chambers are the
   tune's rhythm. The tower is a score, and leg 8 plays it. PURE.
   ============================================================ */
import { G, polar, norm, add, mul } from './path.js';

export const LAUNCH = { T: 11, V: 11 * G, ONSETS: [.5, 1.25, 1.5, 2, 2.5, 4, 4.5] };
export const heightAt = t => LAUNCH.V * t - G * t * t / 2;
const [H7, H6, H5, H4, H3, H2, H1] = LAUNCH.ONSETS.map(heightAt);
/* R the drum's radius, h its height; door: the bearing of its way in, exit: of its way out (degrees, 0 = +z); jewel: how that
   world dresses its doors (kit.js jewel; `leaf`: how many leaves close it, and their cut) */
export const WORLDS = [null,
  { n: 1, key: 'clock', y: H1, R: 17, h: 25, door: 45, exit: -45, glow: 0xffb27a, jewel: { ring: 0xe6e2d6, lit: 0x000000, bead: 'blued', petal: 'gold', light: { core: 0xffe9c4, mid: 0xff9a52, rim: 0x6a2348 } } },
  { n: 2, key: 'garden', y: H2, R: 21, h: 25, door: 30, exit: -20, glow: 0x9fe08a, jewel: { leaf: { n: 8 }, ring: 0x0f3f22, bead: 'gold', petal: 'verdigris', vein: 'gold', light: { core: 0xfff6c0, mid: 0xa9a83a, rim: 0x12401c } } },
  { n: 3, key: 'hive', y: H3, R: 19, h: 26, door: 34, exit: -30, glow: 0xffa52a, jewel: { leaf: { n: 6, shape: 'plate' }, ring: 0xc06a08, lit: 0xb04c02, petal: 'gold', vein: 'bronze', light: { core: 0xfff0a8, mid: 0xffa012, rim: 0x6a2402 } } },
  { n: 4, key: 'loom', y: H4, R: 23, h: 26, door: 20, exit: -30, glow: 0xff7a5c, jewel: { leaf: { n: 4, shape: 'plate' }, ring: 0x7a0e1a, wound: true, petal: 'wood', vein: 'gold', light: { core: 0xffd2a8, mid: 0xd63a2a, rim: 0x3c0512 } } },
  { n: 5, key: 'street', y: H5, R: 18, h: 22, door: 30, exit: -30, glow: 0xff3fa4, jewel: { leaf: { n: 9, shape: 'blade', sweep: .8 }, ring: 0x08080c, lit: 0xff1f8c, shine: .22, bead: 'steel', petal: 'steel', light: { core: 0xffd8ee, mid: 0xff2f98, rim: 0x230a52 } } },
  { n: 6, key: 'aquarium', y: H6, R: 20, h: 20, door: 30, exit: -30, glow: 0x35d6c8, jewel: { leaf: { n: 18 }, ring: 0x9ad8cc, lit: 0x0a4a46, bead: 'enamel', petal: 'copper', vein: 'verdigris', light: { core: 0xe4fff2, mid: 0x1fbfb4, rim: 0x03243e } } },
  { n: 7, key: 'furnace', y: H7, R: 24, h: 28, door: 30, exit: -30, glow: 0xff5a12, jewel: { leaf: { n: 6, shape: 'blade', sweep: .55 }, ring: 0x1a0c08, lit: 0xff3a04, shine: .5, petal: 'iron', vein: 'copper', light: { core: 0xfff2b0, mid: 0xff5a08, rim: 0x3e0602 } } },
  { n: 8, key: 'pool', y: 0, R: 30, h: 22, door: 30, exit: -30, glow: 0xbfd4ff, jewel: { leaf: { n: 2, shape: 'plate' }, ring: 0xc9d4ea, bead: 'steel', petal: 'steel', vein: 'blued', light: { core: 0xffffff, mid: 0x8fb0ff, rim: 0x101c4a } } },
  { n: 9, key: 'orrery', y: heightAt(LAUNCH.T), R: 14, h: 20, door: 0, exit: 180, glow: 0x9db8ff, jewel: { leaf: { n: 24 }, ring: 0x12205a, bead: 'gold', petal: 'gold', light: { core: 0xfff4dc, mid: 0x7f9cff, rim: 0x0c1240 } } },
  { n: 10, key: 'clock', y: H1, R: 17, h: 25, door: 45, exit: -45, glow: 0xffae62, jewel: { ring: 0xe6e2d6, lit: 0x000000, bead: 'blued', petal: 'gold', light: { core: 0xfff2cc, mid: 0xffb04a, rim: 0x8a3414 } } },
];
export const DOOR_OUT = 5.2;                              // how far a jewel stands off its drum's wall
const at = (w, deg, dy) => { const n = polar(deg, 1, 0); return { c: add(polar(deg, w.R + DOOR_OUT, w.y + dy), [0, 0, 0]), n: norm(n), world: w.n, deg }; };
/** the way into world i (upper) and the way out of it (lower) */
export const doorIn = i => at(WORLDS[i], WORLDS[i].door, 5);
export const doorOut = i => at(WORLDS[i], WORLDS[i].exit, -5);
export const outOf = (h, d, dy = 0) => add(add(h.c, mul(h.n, d)), [0, dy, 0]);
/** the cloud deck (y), the sea's face */
export const DECK = [402, 540], SEA = 208;
/** a second, lower cloud sea (y from, y to, cover, density): under the hive and the loom at noon and dusk; below it, the street's rain */
export const LOW_SEA = [150, 262, .56, .055];
/** the frame between two worlds: the cage's radius to its columns, the wheels' planes */
export const CAGE = { R: 11, N: 8, MOD: 21 }, WHEEL_Z = 16.5;
/** the crown: the cup the marble starts from, on the very tip; the star's fall down the axis onto it: 5 s free, then 1 s in the
    copper rings (an even brake), so it starts from rest CUP_FALL above */
export const CUP = [0, H1 + 43.4, 0], BRAKE_H = 5 * G / 2, STAR_Y = CUP[1] + BRAKE_H + 12.5 * G;
