# 3 · Flight of the Bumblebee (`bumblebee`, room `hive`)

Rimsky-Korsakov, the interlude from *The Tale of Tsar Saltan* (1899-1900, public domain). A minor, 2/4, ♩ = 168
(a sixteenth is .089 s), 220 beats, loop 82.4 s. Score: `src/album/tracks/bumblebee.js`.

**The joke: three swats, three misses.** The bee is asleep and snores. The marble wakes it. It flies, gets furious,
lands. While it rubs its wings the marble hums its own tune and somebody tiptoes up. SWAT: one hit, an empty bar,
then from somewhere else, *bzz?* Everybody chases it up the hive and down again; second swat, on the top A. The last
flick, two bangs (the second is the third swat), one long low A for the marble's way out, and during it, far off: *bzz*.

## Form

"b" = the bar in his score (0-100). Beat = 2(b + 4) up to b53, 2(b + 6) after it.

| `_form` | beat | b | what happens | who leads |
|---|---|---|---|---|
| SLEEP | 0 | – | drone, heartbeat, snore; the second snore is cut short at beat 7 | theremin, bow wheel, tongue drum |
| WAKE | 8 | 0 | E7, twice (beats 8, 12); the line falls E6 to B3 | staircase, then grand and kalimba |
| FLIGHT | 20 | 6 | the theme, very light | grand / kalimba, half a bar each |
| FLIGHT_D | 36 | 14 | the theme in D minor | marimba + grand / marimba + kalimba |
| BUZZ | 52 | 22 | angry held notes A against G#/A#; the wedge from beat 60; stuck chord 64-68 | the line in kalimba + grand, on top; horns, bow wheel, theremin under it |
| BUZZ_D | 68 | 30 | the same a fourth higher, louder | the same; horns only on the after-beats from b74, held again from b78 |
| CLIMB | 84 | 38 | G minor galop; top E at 92, the great fall | staircase alone |
| LAND | 96 | 44 | it hovers; his pizzicato E C A F A C twice; wings slow down from 104 | harp and belt |
| HUM | 108 | 50 | **the marble's tune**: E5 A5 G5 E5, F5 C5 | belt, hand bells an octave up |
| SWAT | 116 | – | hit at 116, silence, *bzz?* at 118.75 | kit, horns, bass; theremin |
| FLEE | 120 | 54 | two octaves straight up, E3 to E5 | tongue drum + marimba, grand, kalimba |
| RECAP | 128 | 58 | the theme an octave higher, the galop | grand + marimba |
| RECAP_D | 144 | 66 | D minor | the hocket turns over every half bar (staircase, marimba, grand); the grand gallops on the after-beats, bells on the downbeats |
| HIGH | 160 | 74 | the top, in three steps (160, 168, 176); one bar of drawn breath before 184 | staircase, marimba, grand; theremin descant from 168 |
| FALL | 184 | 86 | second swat on A6, three octaves down | staircase + marimba, toms |
| TAUNT | 192 | 90 | it hangs about, a snare crescendo | marimba, grand, kalimba |
| FLICK | 201 | 94 | from almost nothing: E4 to A6 | kalimba, grand, staircase + marimba, bells |
| TOP / CHORD | 208 / 210 | 98 / 99 | two bangs | everyone |
| LAST | 212 | 100 | low A, 8 beats (2.86 s); the bee leaves from 215 | belt, bass, marimba roll; theremin |
| END | 220 | | | |

## For the room and the film

- The room reads `cues.world`: `form` (= `_form`) and `line`, every sixteenth as `[beat, note, machine, loudness 0..1]`.
  `line` is the swarm's path and says which machine to fly to.
- `_form.swats` = 116, 184, 210. `_form.tune` = 108-116. `_form.away` = 215 (the bee escaping).
- Beats 116.5-118.75 are silent on purpose. Nothing in the picture should fill them.

## The room: the hive (`src/rooms/hive.js`)

Inside a skep of comb 200 units across, and the wall of it is a keyboard. `hive-score.js` (pure, tested) solves it all
from the cues; the other `hive-*.js` files only draw it.

- **The wall** (`hive-wall.js`): an isomorphic hex keyboard, 96 cells round. Right is a semitone, up-right +4, up-left +3.
  Each sixteenth of the line lights the cell of its own pitch, and that cell keeps some honey. The tune is nearly all
  semitones, so the light crawls. The drum turns (at most .42 rad/s) to keep the live cell within .75 rad of the middle.
- **The bumblebee** visits the machine that has the line (`world.line`). She sleeps on the flag comb until `WAKE`.
- **The swarm** is 1900 bees on her path, some beats behind. The top is three events on three downbeats (critic: not a slow morph): at 160 they
  SNAP to her in a ball, at 168 they ARE one giant bee, at 176 it rears and opens its wings; a ring of light runs round the wall each time. She looks
  it in the face, slips round behind and sits on its tail, head down, tail up against the comb: the second swat lands within two units of
  somebody (tested), and it bursts outward from the point of contact (400 u/s), every bee pointing the way it flies.
- **The swatter** rides the brass spine. Its head is flat on the comb exactly at 116, 184 and 210, and she is elsewhere.
  In the empty bar only crumbs fall and she slips back; at 118.75 ("bzz?") she is sitting on it.
- **The honey**: the line's cells, and more below them that its loud notes spill into (`spill`). **A swat empties the wall**: as the shock
  (190 u/s) passes a cell its honey falls to a seventh over .4 s, and only what is played after that fills it again (278 cells over .3
  before the first swat, 4 after it; 223 and 4 at the second). A fresh cell is bright, an old one dark honey (~1.7 s); the last flick (201-208)
  stays lit behind the run like a comet until the bang, which sends a ring round the wall from the cell it ended in.
- **The honey rope** (`hive-comb.js`): a flattened, twisting ribbon with a swelling for every bass note, folding into the vat; the vat rises
  through the song, is brim full just before HIGH and runs over the side.
- **The light goes with the tune** (`lead(t, machine)`): the machine that has the line this half bar gets a shaft of sun and a pool on the floor; the others drop back.
- **The gold marble lights the room** on its way in and out (`world.hero`, `hero(t)`: port, pad, magnet; pin, drain).
- **The light** is a place and an hour: the sun stands behind the RIGHT of the wall, the left is violet shade, three beams come down
  from the crown. `tint` gives each section its colour: pale morning (FLIGHT), amber-red (BUZZ), full gold (HIGH), plum (TAUNT).
- **The ground** (`hive-ground.js`): stumps of comb and standing honey outside the stage; round the drain a ring of honey cells that
  takes the marble's gold and lets it fade, and a small bee (`guest`) that comes to look in after it.
- **Bee vision**: over `HUM` the light is ultraviolet, ordinary honey goes dim, and each of the six notes of the marble's tune opens a slow bloom on a
  cell of its own pitch (`TUNE_AT`), up on the wall above the belt, where the camera sees them all.
- **For the camera** (x, y, z): the sleeping bee (-51.5, 18.5, -56.7); the swats at x -52.5, z -56.7, heights 19, 55, 40;
  the giant about (0, 44, -42), (2, 50, -40) reared, its tail at (-50, 55, -50) by 184; the honey rope falls at (50, -43); the crown is overhead
  at y 180. The wall is best from (0, 14, 66) looking at (-6, 26, -40), fov 58.
- The machines stand by hand (`stage`). Nothing is within 7 units of the marble's pad, or 11 of its drain.

## The film (`FILM` in the track)

She is in nearly every shot, and the swatter is always seen before it falls.

- **In** (to beat -7.28): port, magnet and pad on the right, the bee asleep and the swatter behind on the left. Then across the hive
  and down its wall to the one who snores.
- **The wall as the subject**: 40-44 and 140-143.5, close on the live cell, a sixteenth at a time, the caps falling past.
- **BUZZ**: over her shoulder as she dives at the horns; from under the bells, her above them; one push in on her face, the swarm behind, 60-68;
  then from the floor behind the grand.
- **Hand to hand**: close-ups of the hocket itself at 28-33 (over the tines at the grand; the hammers), 131.5 (grand), 150-152 (marimba).
- **CLIMB**: from the top of the staircase down it, then from its foot up. **RECAP** opens from straight above (128-131.5), her shadow going from
  machine to machine; 143.5-150 from behind the staircase; 156.5-160 the honey, she comes to look, it runs over.
- **Peak**: 160 wide, 168 from under the giant, 172-178 in profile as it rears, 178-180.4 from behind its shoulder, how small the band is, 180.4 she looks it in the face.
- **Swats**: 114-120 one take, still from the hit until *bzz?*. 182.3-186 high on the left: her on its tail, the red head raised, the
  swing, the burst, all in one shot. 208 low, her and the raised swatter on one diagonal. 209.2-212 from the other side.
- **TAUNT**: through the bow wheel (192), from under the hand bells (196.4).
- **Out**: 212-216.6 she goes up into the light; then down with the marble, along the belt, to the drain. It ends on a small bee looking into the hole.
- **The clock**: `main.js filmBeat` stands at beat -7.28 while songTime < 0, so the pose on -7.28 is the whole opening.
- **Render with `--from -2.2 --secs 84.57`** (P is 82.37): without `--secs` the film stops at beat 217, before the drain.
- **The seam**: the belt's plan swaps balls at songTime 0, so the gold marble jumps from x -9.5 to x 7.7 there. The cut on -7.27 hides all but
  one frame of it.

## Sources

Two independent public transcriptions in ABC notation, read as text and compared: a violin / flute part and a
101-bar piano reduction (♩ = 144) with its harmony. Where they disagree:

- b38-43 at the higher octave (from D6), as in the violin / flute part.
- b14, beat 2: D minor (F natural), because the melody has the F; the reduction's chord does not fit it.
- b90-93 follow the piano reduction.

No engraved edition was checked, so treat single accidentals in inner parts as the reduction's.

Ours, not his: the four sleeping bars, the marble's tune over b50-53, the two bars of the swat, the theremin,
the drums, the length of the last note, and all the scoring.

## Choices

- **The line is dealt out by the sixteenth** (`WHO`). The machines' limits decide: a kalimba tine needs .205 s, a grand
  string about .2 s, a marimba two sixteenths between notes, the staircase has 14 pitches. The dealing was searched
  until nothing of the line was dropped.
- **The belt plays the bones**, .179 s a note at the fastest, mostly every other sixteenth or fewer. The solve is clean:
  4 balls, no limit overruns, shortest flight .357 s.
- **Balance**: `LEVEL` is dB per machine per section, set by rendering every machine alone. `master.trim` is .5 so the
  belt and the kit, which have no fader but velocity, keep enough of it for their light and sparks. The bus limiter
  flattens a long tutti, so `master.gain` draws the arc again.

## Measured (offline render)

−16.4 LUFS integrated, true peak −1.8 dBFS, loudness range 8.4 LU (the rendered film). RMS per beat, dBFS (mono, about 2.4 lower than a stereo film meter): flight −22 to −26,
buzz −16 to −20, the marble's tune −21 to −25, first swat −16.5, the empty bar −40, recap −20, sub. p at 152 −23, high −17 / −16.5 / −16.2 with the line 4.5 to 5 under the mix,
the bar before the second swat −23.5, the swat −13.4 (the loudest thing before the last two bangs), the last flick −27 rising to −15.6, the bangs −13.8 and −12.8.
Three same-pitch bow-wheel repeats (beats 44, 45.5, 84) join the stroke before them; every other note is struck.
