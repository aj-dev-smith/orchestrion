# ONE MARBLE — the album

One enormous machine. One gold marble goes through it from the first song to the last, and every song is a
new world inside it. Orchestrion's rules hold everywhere: every motion is solved backward from the music,
nothing teleports, time is the only state.

## The machine
A brass tower taller than weather. The great fluted SPINE (`src/album/spine.js`) runs through every world.
Worlds are chambers strung on it like beads. The marble starts at the top at first light, falls world by world
through the day (cloud, hive, mill, street, sea, fire), rests at the very bottom under a moon that should not
be there, is fired back up past the stars, and lands at dawn in the cup it started from. The last frame of the album is
the first. Between worlds we are outside, on the tower, riding with the marble (`src/album/tower/`).

## The marble
It is a ball of the belt's own plan, lit gold (`src/album/hero.js`), so it really plays the tune. It falls out of a brass port, lands on
a sprung pad (sounding `album.note`, the song's key note), rises to its magnet, plays, and after the lead's LAST note
drops through a drain in the floor. The film opens at songTime −2.2 s (it is falling) and ends at P.
`node scripts/album-shoot.mjs info …` prints where port / pad / dock / drain are in the world, and at which beats.
**Every track's lead must end on a note of ≥ 1.5 s** so there is time to leave. Film the arrival and the exit: those
two shots join the worlds. Opening shot: the port is in frame and the marble is seen falling from it. Closing shot: ends close on the drain.

## THE MARBLE'S TUNE (original)
Scale degrees `5 1' 7 5 | 6 3`, lengths `1½ ½ 1 1 | 3 1` (in D: A4 D5 C#5 A4 | B4 F#4). Harmony I, vi. It opens track 1, is hidden once in every
other track (a bell line, an inner voice, a bass: a guest, never a disturbance), rings through every tower ride, and is the whole orchestra in track 10.

## Running order
| # | key | room | music | the world | length |
|---|---|---|---|---|---|
| 1 | `wind-the-key` | `clocktower` | ORIGINAL overture, D major | The top of the tower at first light: inside a huge open clock, four translucent dials, sunrise burning through them, gears the size of houses waking one by one, sea of cloud below | 1:45 |
| 2 | `arabesque` | `skygarden` | Debussy, Arabesque No. 1 (1891), E major | A glasshouse hung in the clouds: wrought iron and glass, vines and blossoms that open with the notes, water running down glass channels, kites and birds of paper | 2:00 |
| 3 | `bumblebee` | `hive` | Rimsky-Korsakov, Flight of the Bumblebee (1900), A minor | Inside a golden hive: wax honeycomb walls glowing amber from within, cells that fill with light note by note, honey that pours, a swarm that follows the line | 1:15 |
| 4 | `little-fugue` | `loom` | J. S. Bach, Little Fugue in G minor BWV 578 | A mill the size of a cathedral: four voices are four coloured threads on one colossal loom, and the cloth it weaves IS the score, visible and growing, bar by bar | 2:15 |
| 5 | `maple-leaf` | `nightstreet` | Joplin, Maple Leaf Rag (1899), A flat major | A rain-wet city street at midnight: neon, fire escapes, lit windows with silhouettes, reflections, an elevated train passing on the phrases | 1:50 |
| 6 | `aquarium` | `aquarium` | Saint-Saëns, Aquarium (1886), A minor | The street floods: the sea floor, caustic light, kelp, jellyfish that pulse on the glass notes, a whale that passes once, slowly | 1:50 |
| 7 | `furnace` | `furnace` | Verdi, Dies irae from the Requiem (1874), G minor | The core: a foundry around a molten sun, crucibles tipping, hammers on the bass-drum blows, chains, sparks, heat | 1:45 |
| 8 | `clair-de-lune` | `moonpool` | Debussy, Clair de lune (pub. 1905), D flat major | The bottom: a black still lake in a cavern, one moon hanging in it, every note a ring on the water, fireflies, silence | 2:30 |
| 9 | `jupiter` | `orrery` | Holst, Jupiter (1918), abridged: bustle, the great E flat hymn, bustle | Fired up through the stars: a brass orrery as big as the sky, planets on arms, comets on the scales, Jupiter itself rising for the hymn | 2:15 |
| 10 | `home` | `clocktower` (at full sunrise: `world.day`) | ORIGINAL finale, D major: the marble's tune, with a fragment of every world passing through | The top again, sunrise full in the dials, everything playing | 2:15 |

All music is original, or by a composer dead since before 1935 and first published before 1931. Arrange from the composition; copy nobody's arrangement or recording.

## The bar
1. **The music**: correct notes, right harmony, right rhythm, a real arrangement (a shape, a quiet place, a peak, an ending), not a MIDI dump. Machines play what suits them. Dynamics everywhere. 10 to 16 machines in the big tracks, fewer in the small ones.
2. **The world**: a place nobody has seen before, readable in one glance, that is PLAYED by the music (its big things are notes, bars and phrases, solved from the cues, not random ambience). Rich near, middle and far. Not a dark void with glows.
3. **The film**: every bar covered by hand-placed cameras (`film`), 20 to 45 of them, moving, on the music's phrases: a reveal, close work on machines at the moment they matter, wide at the peak. The subject is lit, in frame, unobstructed.
4. **Honest**: rooms obey `src/rooms/README.md`; the solver is never touched.

## Files a track owns (and only these)
`src/album/tracks/<key>.js` · `src/rooms/<room>.js` + `src/rooms/<room>-*.js` · `test/room-<room>.test.js` · `docs/album/<key>.md` (notes: form, sources, choices).
The song format is CLAUDE.md §6; the best worked example is `src/songs/snowglobe.js` with `src/rooms/snowglobe*.js`: same fields (`stage`, `mix`, `master`, `film`, `filmCarry`), plus
`album: { n, note }` and `world: {…}` (any data you like: your room reads it as `cues.world` in `update()`, with `cues.melody`, `drums`, `beat`, `rollT`, `P`). Put the spine in the room, well behind the belt. A room's `far` may go to 2000.
Do not edit any shared file. If one is in the way, say so in your report.

## Tools
    node scripts/album-check.mjs <key>                                              data rules, no browser
    node scripts/album-shoot.mjs info|sheet|sound|film --port <p> --song <key> …    its header lists the flags
Beats in `sheet --beats "a,b"` may be negative and must be quoted. Look at sheets with the Read tool.
This laptop is busy and short of disk (keep nothing over 50 MB; delete your own temp files), at most one dev server per track, never a full `npm test`.
