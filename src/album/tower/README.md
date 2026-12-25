# The tower: the outside of the machine, and the rides between its worlds

`album-tower.html?leg=N` is one ride. Each ride is ONE file, `src/album/tower/leg-N.js`, written against this toolkit.
Legs 0 to 3 are the models: read the one nearest to what you are making.

| leg | from → to | file | the ride |
|---|---|---|---|
| 0 | the sky → clock (D) | leg-0.js | THE STAR THAT FALLS: 5 s of free fall through the title, a copper brake, bells round the spire |
| 1 | clock (D) → garden (E) | leg-1.js | THE PENDULUM: iced chime bars, one half swing of exactly 4 s |
| 2 | garden (E) → hive (a minor) | leg-2.js | THE LEAP: a gutter, 4 s of free fall through the cloud, a helix |
| 3 | hive (a minor) → loom (g minor) | leg-3.js | THE COIN VORTEX: a wax funnel whose ribs tick faster and faster into a G |
| 4 | loom (g minor) → street (A flat) | leg-4.js | THE LAMPLIGHTER: a fire escape down through the low cloud; six gas lanterns lit inside it, then six neon signs in the rain |
| 5 | street (A flat) → aquarium (a minor) | leg-5.js | THE UMBRELLAS AND THE SEA: six umbrellas on stems out of the water, the splash, a slow fall (`sinkTo`) into a glass horn, a pipe with crystal collars |
| 6 | aquarium (a minor) → furnace (g minor) | leg-6.js | THE TRAIN OF WHEELS: thirteen meshing wheels, a half turn each, so a wheel's size is its note's length; sea → seabed → fire |
| 7 | furnace (g minor) → pool (D flat) | leg-7.js | THE ANVILS AND THE QUIET: white hot, a blow of heat lost at each of six anvils, falling ash, a silver rail past six quartz crystals |
| 8 | pool (D flat) → orrery (C) | leg-8.js | THE LAUNCH: a ratchet winds a copper mainspring, then one throw of 11 s up the whole tower (`plan.js` LAUNCH): a hoop at every world, on the onsets of the tune; six wires among the stars answer in C |
| 9 | orrery (C) → clock at sunrise (D) | leg-9.js | THE SHOOTING STAR: round on a planet's arm, 5.5 s of free fall among meteors, a copper brake, five loops as big as their notes are long, a gong at each foot |
| 10 | clock (D) → leg 0's first frame | leg-10.js | THE RETURN: a golden screw lifts it up the spire past six bells into its cup; then leg 0's opening backwards, to rest at `STAR_Y` on leg 0's frame 0 (`orrery.js`: the planets, shared by 8 and 9) |

## The rules

1. **Solve first.** `solve()` is pure (no THREE, no DOM): the path, the strikes, the camera. `build()` only draws it.
2. **One gravity** (`G` 14.5 u/s², the engine's). Flights are parabolas, rails lose energy and never gain it, a turn needs
   a strike. If the music gives the wrong time, move the points or shoe the rail (`brake`); never bend the physics.
3. **Every frame is a pure function of t.** No state, no `Math.random` (use `rng(seed)` from `tower.js`), no clock.
4. **Every sound is a strike you can see**, at the second and the place of the contact.
5. **The marble is the subject.** Nothing passes between it and the eye at a strike. Look at a sheet at the strike times.

Conventions: y up; bearings in degrees, 0 = +z (the front), 90 = +x; `polar(deg, r, y)`. The marble's radius `RM` .45.
`BEAT` .5 s. Points are plain arrays `[x, y, z]`.

## A leg

```js
import * as THREE from 'three';
import { arc, rail, through, makePath, tune, camera, facing, beside, into, outOfDoor, smooth } from './path.js';
import { doorIn, doorOut } from './plan.js';
import { Slots, railGeo } from './kit.js';
function solve(){
  const out = { ...doorOut(4), which: 'out' }, door = { ...doorIn(5), which: 'in' };
  ...
  return { P, path, strikes, cam, doorA: out, doorB: door, petals: [t => 1 - smooth(1.7, 2.6, t), t => smooth(12.5, 13.5, t)],
           climate: [[0, 'dusk'], [15, 'midnight']], look: t => ({ trail: .1 }) };
}
export default { n: 4, title: 'The …', solve, tower: { from: 180, to: 330, worlds: [4, 5] },
  build({ metals, S }){ const g = new THREE.Group(), st = new Slots(); /* … */ g.add(st.mesh(metals)); return { group: g, update(t, camera){} }; } };
```

What `solve()` returns:

| field | |
|---|---|
| `P` | its length, 12 to 18 s |
| `path` | `makePath(pieces, P)` |
| `strikes` | see below |
| `cam` | `camera(keys)`: t → `{ eye, aim, fov, roll? }` |
| `doorA`, `doorB` | the door it leaves by / enters by, with `which: 'out' \| 'in'`. Leg 0 has no A, leg 10 no B |
| `petals` | `[a(t), b(t)]`: 0 shut … 1 open. a(0) = 1, b(P) = 1 |
| `climate` | `[[t, name or object], …]`, mixed in between |
| `look(t)` | optional: `trail glow heat light` (the marble) · `marble: false` hides it · `shadow` half size of the shadow map (u) and `focus` its middle · `shafts bloom fade expo` |
| `deck heap lowSea` | optional: the upper cloud's top (a number or a function of t), how high it heaps, a second sea (`LOW_SEA`) |
| `sub` | moments per film frame (motion blur), 8 if unsaid. 14 for a fast fall |
| `bed bedGain wet echo gain sleepers lufs` | optional: the sound's bed and room (`bedState`); `lufs` −16. Without `bedGain` the bed is laid at `bedLufs` (−29) whatever it is made of |
| `bedOpts` | optional, into `bedState`: `still(t)` the quiet air, `air(t)` the wind's gain, `roll` a number or `(t)`, `tone(t)` the rumble's pitch. Wind and rumble fade with the marble's distance from the eye |
| a strike's `bar: { L, w, along }` | the struck bar's real size, so that the test can prove the marble clears its edge |
| `clock` | optional: what the air's own clock (cloud drift, weather) reads at t 0 (leg 10: −P, so that it ends on leg 0's first frame) |
| `out: { t, db }` | optional: the whole sound fades by `db` from `t` to P. Leg 10's `OUT_DB` lands it on leg 0's first 100 ms: measure both again if either bed changes |
| `beats(t)` | optional: how far the tower's own clockwork has turned |

`tower: { from, to, worlds, omit }`: the stretch of tower (y) that is built and the drums that stand in it.
`omit(wheel, side)` leaves out a wheel that is in the way of the path or the eye.
`build` gets `{ THREE, scene, metals, tex, tower, marble, S, camera, AIR }`. Anything transparent is hidden in a matte; set
`userData.matte = 'hide'` on other soft things. In `update`, hold on to the material you made (a matte swaps `mesh.material` for
one all share) and switch a transparent thing off by its parent group (`mesh.visible = true` would bring it back into the matte).

## The path (`path.js`)

Pieces, laid end to end, each `{ kind, t0, t1, at(t) → { p, v } }`; `makePath` throws at a gap over .02 u.

| | |
|---|---|
| `arc(t0, A, B, T)` | the one parabola from A to B in T s; `.v0` its first velocity |
| `fall(t0, A, v0, T)` | free flight from a known velocity |
| `hops(hits, { vIn, vOut })` | a chain of arcs over bars, `hits = [{ t, p }]` (the marble's CENTRE). → `{ pieces, bars: [{ t, c, n, dv }] }`, each bar facing the blow it gives. Throws if the marble would have to go THROUGH a bar (it leaves on the wrong side of the face), and says how much lower the next one may be |
| `through(points, { t0, t1 })` | a smooth curve; `t0`, `t1` end DIRECTIONS |
| `spline(points, { t0, t1 })` | the same with no jump in its curvature: use it for a rail with few points that is ridden fast. Needs both end directions |
| `loads(rail)` | `[{ t, s, v, R, g }]` along a rail: how tight, how hard. The test asks R ≥ 3 where v > 8, and under 20 g |
| `rail(t0, curve, { v0, T, v1, brake, tail, shape })` | rolls down it. `T`: the time it must take (an eddy brake is solved for it, over the `brake` part of its length); `v1`: the speed it must leave at (the last `tail` of it gets its own brake) |
| `railFrames(R, step, lean)` | frames for `railGeo`; `lean = [s, U]` for a near-vertical start, where nothing presses |
| `vortex(t0, { c, r0, r1, v, T, phi0, dir })` | the coin funnel in closed form; `.crossings(bearing)` the time of every lap |
| `swing`, `penLength`, `penAngle` | an exact pendulum (elliptic integral) |
| `rail(… { water: { k, vt } })` | the same under water: drag `k`, `vt` the speed at which it rolls down by itself. If `T` asks for more, the rail says how fast a current carries it: `.flow`. DRAW that current |
| `carried(t0, t1, fn)`, `hold` | held by a machine |
| `dent(v, { w, z })` | the give of what catches it: 0 at u 0 with velocity `v`, home again after about a second. Add it to the cup AND to the marble: nothing stops dead |
| `stroke(…)` | a struck bar's own swing from the blow it gives: `{ w, amp }` (`hops` puts both on its bars; restitution `E_BAR`) |
| spin | `makePath` solves it: rolling on a rail, kept in the air, changed only by a strike. A carried piece says its own: `piece.spin(t)`, `piece.pivot` (it turns with the machine), `piece.kick` (thrown off with it). `path.spinRate(t)` |
| `outOfDoor(door, t0, [along n, right, up], T)` · `into(door, tIn, { side, up, out, T })` | through the doors, on arcs. Give `into(…).v0` to the rail before it: `through(…, { t1: lip.v0 })`, `rail(…, { v1: len(lip.v0) })` |

A rail that cannot be done says why ("even free it takes …": more drop or less length; "it can leave at … at most").

Camera: `camera(keys)`, `key = { t, eye, aim, fov, stop? }`; `eye` / `aim` are points or functions of t:
`beside(path, d, soften)` goes with the marble, `round(path, { dr, dy, ddeg })` goes round the tower with it,
`facing(door, distance, right, up)` looks at a door. First key `facing(doorA, 3.0)`, last `facing(doorB, 3.0)`, both
`stop: true`, aim `facing(door, 0)`, fov 40: that fills the frame with the opening.
A camera that shakes keeps the steady one in `cam.base`; the tests read that.

## The strikes

`{ t, note, voice, vel, p, n, kind?, pan?, echo?, gain?, dur? }`
- `p`: the point of contact, on the marble's skin. `n`: the struck face's normal, TOWARD the marble, so centre = p + n·RM.
  Build the part from that same `n`. (A bell once hung on the wrong side because its sign had been turned in one place only.)
- `lead: 1`: the marble's tune in one voice, at its WRITTEN pitch. `bells` and `chimes` sound as written; `bells8`, `chimes8` an octave up: colour, 8 dB under.
- `voice`: a key of `VOICES` in `sound.js`, or `'click'` with `f d hard`, or your own `samples` + `sr`.
- `kind`: nothing = the marble strikes it (tested: it lies on the path). `cup` `rest` `rib`: it touches it another way, still
  tested. `ice` (a result of a strike), `field` (a magnet), `tower` (the tower's own bells and basses): not on the path.
- Wherever the path turns, there is a strike with a `p` at that time, a click if nothing else.
- The marble's tune is `tune('A4', t0, { minor })` → six `{ t, note }` at beats 0 1.5 2 3 4 7. It must be heard whole, in the key of
  the world you arrive in (tested). Good modulations share a note: leg 1's latch is the 6 of D and the 5 of E.

## The look

- `metals`: brass wheel plate perl gold bronze iron blued steel copper verdigris roof enamel black wood ruby glass ice.
  One more: `metal({ color, roughness, … })`. To vary one use `again(m, { … })`; `.clone()` alone loses its shader.
- `Slots`: geometry by metal, merged at the end: `S.add('gold', geo, T4(x, y, z, rx, ry, rz, s))`, `S.merge(other)`, `S.mesh(metals)`.
- Parts: `struckBar(metals, hit, { L, along, slot })` (winds back and meets the marble; its face is AT `hit.c`), `barLen(midi)`, `bellGeo`,
  `truss`, `cock`, `arm`, `rod`, `pipe`, `lathe`, `cut`, `wheelGeo`, `railGeo` (`open: true` when the eye must see the marble through it).
- **Everything hangs on something.** Run a cock, a truss or an arm to the drum or the cage. `birds.js` for scale.
- `climates.js`: altitude is the hour. firstlight sunrise morning highmorning noon amber dusk midnight sea seabed furnace ash
  cavern space day. Change one only if your leg alone uses it; otherwise pass your own object (`mixClimate(CLIMATES.a, CLIMATES.b, u)`).
  midnight, sea, seabed, furnace, ash and cavern are lit by legs 4 to 7 (leg 8 bends furnace and cavern to its own ends).
- `water.js` (the sea's face from both sides, light shafts, jellyfish, bubbles, kelp, fish, `glassMat`) and `fire.js` (flames, sparks, rock with fire in it,
  smoke) are parts for any leg. `sink` / `sinkTo` in path.js are the fall through water. The weather is drawn over the finished cloud (`OVER` in weather.js).

## The doors, the mattes, the joins

How a world dresses its doors is data: `WORLDS[n].jewel` in plan.js (ring, bead, petal, leaf, vein, light), read by `jewel()` in kit.js.
A jewel (twelve petals, clear opening R 3.4) shows the next world's film where its glowing disc is. `?mask=a` renders the same
frames white where world N shows, `?mask=b` where world N+1 shows, black elsewhere.
- t 0 to 1.2: the last 1.2 s of world N's film plays behind door A, then sinks into the glow. Stay near the door that long.
- the last 2.2 s: the first 2.2 s of world N+1's film rises behind door B. The marble goes in at about P − 2.4.
- the marble rises out of the barrel (`outOfDoor(rim(door, h, x), …)` starts it below the opening's edge) and is not drawn while it is behind the door.
- the ride's last frame is songTime 0 of world N+1. At t = 0 and t = P only the opening is in the frame.

## Look, listen, check

```sh
NO_HMR=1 npx vite --port 5711 --strictPort                       # the page (space: play / stand)
node scripts/tower-leg.mjs 4                                     # the ride in numbers, no browser
node scripts/album-shoot.mjs sheet --port 5711 --page 'album-tower.html?leg=4' --t 0,1.5,3 --cols 2 --w 960 --sub 4 --out a.jpg
node scripts/album-shoot.mjs sheet … --pose ex,ey,ez,ax,ay,az,fov        # from anywhere
node scripts/album-shoot.mjs sound --port 5711 --page 'album-tower.html?leg=4' --from 0 --out a.wav
node scripts/album-shoot.mjs film  --port 5711 --page 'album-tower.html?leg=4' --from 0 --short 1080 --fps 30 --out films/leg4.mp4
node scripts/album-shoot.mjs film  --port 5711 --page 'album-tower.html?leg=4&mask=a' --from 0 … --out films/leg4-a.mp4     # and b
node scripts/tower-mattes.mjs --port 5711 --legs 4,7            # every matte: white where it must be, no leak outside the door
node scripts/album-cut.mjs --films films --from 4 --to 5 --out cut.mp4      # needs films/little-fugue.mp4 and maple-leaf.mp4
npx vitest run test/tower.test.js                                # finds every leg-N.js by itself
```

`&sub=N` on the page sets the moments per film frame. Few moments on a fast shot show as separate ghosts in a sheet; that is
the sheet, not the film.

Traps: a rail banked toward the eye hides the marble (go higher, or `open: true`) · a long thing on a pivot sweeps more than
you think · an empty cradle swings back through the shot · the tower's own wheels (`omit`) · `heap` over .5 covers the drum. · the dev server
keeps the first version of a file that was deleted and written again (edit in place, or restart your own server).
