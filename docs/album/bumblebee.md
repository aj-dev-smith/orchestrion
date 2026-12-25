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
| BUZZ | 52 | 22 | angry held notes A against G#/A#; the wedge from beat 60; stuck chord 64-68 | horns, bow wheel, theremin; line in kalimba + grand |
| BUZZ_D | 68 | 30 | the same a fourth higher, louder | same; line in marimba, staircase, grand |
| CLIMB | 84 | 38 | G minor galop; top E at 92, the great fall | staircase alone |
| LAND | 96 | 44 | it hovers; his pizzicato E C A F A C twice; wings slow down from 104 | harp and belt |
| HUM | 108 | 50 | **the marble's tune**: E5 A5 G5 E5, F5 C5 | belt, hand bells an octave up |
| SWAT | 116 | – | hit at 116, silence, *bzz?* at 118.75 | kit, horns, bass; theremin |
| FLEE | 120 | 54 | two octaves straight up, E3 to E5 | tongue drum + marimba, grand, kalimba |
| RECAP | 128 | 58 | the theme an octave higher, the galop | grand + marimba |
| RECAP_D | 144 | 66 | D minor | staircase + marimba |
| HIGH | 160 | 74 | the top, everyone; the loudest stretch | staircase + marimba, theremin descant |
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
  Each of the 769 sixteenths lights the cell of its own pitch, and that cell keeps some honey. The tune is nearly all
  semitones, so the light crawls. The drum turns (at most .42 rad/s) to keep the live cell within .75 rad of the middle.
- **The bumblebee** visits the machine that has the line (`world.line`). She sleeps on the flag comb until `WAKE`.
- **The swarm** is 1500 bees on her path, some beats behind. Over beats 162-169 they gather into one giant bee, which
  bursts on the second swat.
- **The swatter** rides the brass spine. Its head is flat on the comb exactly at 116, 184 and 210, and she is elsewhere.
  In the empty bar only crumbs fall and she slips back; at 118.75 ("bzz?") she is sitting on it.
- **Bee vision**: over `HUM` the light is ultraviolet and a ring opens from each note of the marble's tune.
- **For the camera** (x, y, z): the sleeping bee (-51.5, 18.5, -56.7); the swats at x -52.5, z -56.7, heights 19, 55, 40;
  the giant's body about (0, 46, -44), then (-40, 55, -41) by 184; the honey rope falls at (50, -43); the crown is overhead
  at y 180. The wall is best from (0, 14, 66) looking at (-6, 26, -40), fov 58.
- The machines stand by hand (`stage`). Nothing is within 7 units of the marble's pad, or 11 of its drain.

## The film (`FILM` in the track)

She is in nearly every shot, and the swatter is always seen before it falls.

- **In** (to beat -7.28): one still frame with port, pad and magnet, the bee asleep and the swatter behind. Then from the crown straight
  down to the one who snores; she wakes and leaves an empty frame.
- **Swats**: 114-120 one take, still from the hit until *bzz?*, then it leans in on her sitting on the swatter. 180-186 the giant's face,
  the red thing rising behind it, a cut on the hit to the side: it bursts. 209-212 close, with her underneath.
- **Peak**: 160-184, the swarm gathers over the band. **Flick**: 201-208, one take from the kalimba up to the comb, after her.
- **Out**: 212-216.6 the marble's last note below, she goes up into the light of the crown; then down with the marble to the drain.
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

−16.5 LUFS integrated, true peak −1.6 dBFS, loudness range 8.8 LU. Short-term, one reading every 16 beats: sleep −23,
flight −21, buzz about −18, climb −16, hum −19, high −13, the last flick about −17, the end −15.
Three same-pitch bow-wheel repeats (beats 44, 45.5, 84) join the stroke before them; every other note is struck.
