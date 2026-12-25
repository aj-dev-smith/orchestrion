# 8 · Clair de lune (`clair-de-lune`, room `moonpool`)

Debussy, *Suite bergamasque* no. 3, D flat major, 9/8. The quietest track. 45 bars, 410.6 beats at 150 (the beat is an **eighth**), loop 168.0 s, film one loop, 2:48.

## Source
The notes were read from the public-domain LilyPond text at the Mutopia Project (piece 1778, typeset by Keith OHara after the first edition, E. Fromont 1905): <https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1778>. It was resolved to absolute pitches and the finished track was compared with it by script, note for note: 901 notes in the bars used, 29 not struck where he wrote them (listed below). No arrangement or recording was consulted.

## Form (beats; `_form.at(bar, eighth)` gives any other place, in Debussy's own bar numbers)
| beat | section | his bars | what happens |
|---|---|---|---|
| 0 | moonrise | 1–4 | one low call (Ab4), one high answer (Ab5, beat 1.1), the falling thirds |
| 35.9 | descent | 5–8 | the bass walks down eight steps, one **bowl** a step: Db C Bb A Ab Gb F Eb |
| 72.9 | rubato | 15 16 | chords under octaves, over an Eb pedal, pp |
| 90.3 | climb | 19 20 23 24 | bass Ab, Bbb, Db, Eb; bow wheel enters; crescendo |
| 121.2 | crest | 25 26 | four great slow rolled chords (121.2, 127.9, 131.2, 138.5), then diminuendo |
| 142.4 | water | 28 29 30 34 | un poco mosso: arpeggios, grand below and harp above |
| 171.2 | tide | 37–40 | en animant, C sharp minor; the under-voice walks down twelve steps, and the moon climbs one with each |
| 199.2 | peak | 41 42 | the one climax: two streams cascade in thirds; 42 the same, an octave lower, dying |
| 216.7 | calm | 43 47 49 50 | calmato: the tune low in the middle (Gb Ab Bb Db C), sung by the **grand**, over a rocking Ab |
| 252.7 | return | 51–54 59 60 | the opening an octave higher, ppp; at 290.7 the theme at its first pitch, with the one new note (Cb) under it, opening on Gb |
| 309.3 | cadence | 63 64 65 | three climbing steps to the dominant |
| 338.4 | tune | 66 68 | THE MARBLE'S TUNE |
| 356.8 | farewell | 69 70 71 | morendo; one last arpeggio climbs four octaves (377.4) |
| 390.8 | last | 72 | the rolled chord, no louder than the page before it, begun only after bar 71's arpeggio has finished; seven seconds of ring, then the film ends (beat 408.1) |
| 410.6 | end | | |

## Choices
- **Cut by whole bars.** Out: 9–14, 17–18, 21–22, 27 (28 is the same bar), 31–33, 35–36, 44–46, 48, 55–58, 61–62, 67. Joins that are ours: 8→15 (V7 to ii9), 16→19 and 20→23 (the bass keeps rising), 26→28, 30→34, 34→37 (its augmented chord on Ab is the dominant of C sharp minor), 43→47, 54→59 (Ab7 to Db), 60→63 (Gb down to F), 66→68→69.
- **One bar of ours: 68.** His 66 and 68 are the same left-hand figure under a resting right hand. In 66 the marble hums `5 1' 7 5` over his own Db, F minor, Db (rhythm 2 1 3 3); 68 becomes B flat minor so the tune can finish, `6 3` (6 + 3). Belt an octave up, glass harp at pitch.
- **Rubato** is a curve (`TEMPO`): beats spent per written eighth, .74 in the tide to 2.4 before the last chord, 2.2 under it. Everything goes through it, so bar lengths differ: use `world.bars` or `_form.at`, never `9 * n`. The room must not draw a metronomic 9/8.
- **Who plays.** Grand = the pianist (all 20 strings, exactly its 384-note limit: add nothing to it; in 28 and 29 the first note of a six is the string bass's, which pays for the tune in 43 and 47); harp column = the strings the grand lacks and the treble from C5 (18 of 18, no pluck lost). Belt = top line and the voice under it. Glass harp = long notes only. Bowls = his bass line and the pedals (not the Ab of 43 and 47: it would lie inside the tune). Bow wheel only beats 90–216. String bass = roots under the swells (the F# he ties through 41 is struck again at its second beat, because a string dies). No drums.
- **Touch.** Sixteenths are shaped, not accented (`run`: the bass of each six, then a wave that follows the line, each bar leaning on another six). Chords are voiced to the top, soft ones spread by 15–20 ms a note.
- **Not struck as written**: the lowest octave (Eb1, Ab1, A1: below every machine, played an octave up); inner notes the bow wheel holds instead of the hands re-striking (19, 23, 24); a few repeated notes a sixteenth apart that one hammer cannot repeat (34, 40); small held doublings (26, 30, 43, 47, 51–54, 60). The bow wheel, bowls and bass add doublings, never a new pitch class, except the marble's tune.
- **Sound**: measured on the offline render, −20.0 LUFS, range 12.3 LU, true peak −2.1 dB. RMS by bar: 1 −29.6, crest 25 −21.6, tide 37 to 40 −21.8 −21.3 −19.1 −16.1, peak 41 −13.8, return 51 −31.3, last 72 −33.8. The last chord enters at −25, holds near −35 to beat 401, is under −60 by 405. Side / mid −8.2 dB in the blow. The range is `master.gain` (after the limiter); the peak is at +.7 dB, and `master.width` opens there. Tightest balances, in the struck note's own band: the C4 of 43 and 47 is only 2 dB over the Eb3 below it, and the first Cb of 69 is 2 dB over its Ab3 (70: level with it).

## For the room and the film
- `cues.world`: `bars` [[beat, bar]], `sections` [[name, beat]], `loud` [[beat, 0..1]] (the tide), `tune` [[beat, note]], `descent` (the eight bowls, [beat, note]), `ascent` (the twelve steps of the bass under the tide), `farewell` (nine dotted quarters), `crest`, `peak`, `last`, `end`.
- The lead uses only **two** balls and the gold one strikes 113 of its 178 notes: all of the return, its own tune and the last chord. `marble.pad` / `marble.drain` hold where and when it lands and leaves (`album-shoot info`): they move if the lead changes.

## The room: `moonpool`, The Moon Pool
A drowned basalt hall under the machine. The moon is only in the water: overhead there is stone. All light is the lake's.
- **Score** (`src/rooms/moonpool-score.js`, pure): a drop per lead note falls from the vault and meets its reflection on the beat (x = pitch, lane x −31..31, z −2.5..1.5, ~50–67 u high, 2.6–3.0 s of fall); strikes are rings on the lake and, larger and later, rings of light on the stone (strikes of one raft within .12 s are one ring, and in the thickest water the faintest give way, so that rings live ~5 s); the pianist's notes, grand and harp, light 88 columns of the far shore from the left horn (Db2) to the right (Db6); the arpeggios light the roof stone by stone, a lit stone answers when its note comes back, and six gold stones, an arch over the moon (`GOLD` in moonpool-stone.js), are the marble's tune: they outlive it, and go out one by one in the black water round the drain; fireflies (`moonpool-flies.js`) go out one by one from beat 357, all but one, which comes to where the marble went and is the last light.
- **Moon** (`Q.moon(t)`, centre above the water, radius 42, at x −24, z −150): comes up under the thirds (−64 to −46), sinks 4.4 u with each bowl (35.9–72.9, to −81), first edge out just after 171.2, one step (~6.7 u: a heave in the first 60 % of the note, then a rest) with each step of the bass, its lower limb tears free ON 199.2, sets a step a dotted quarter from 356.8, under on the last chord. Each step in the water sends a great slow ring from its water line (`Q.tides`); the peak's passes the lane 4 s later. `Q.light(t)`: the marble's first ring uncovers it, its fall puts it out.
- **Dark** (`Q.hush(t)` = [near the moon, far from it, how far "near" reaches]): .85 for the moonrise, opens for the crest, .9 for the water and the tide; at the peak light runs out from the moon over the hall in 2.6 s; it draws in again in the calm, and by the return it has gone back into the moon. **Shaders read it only through `nightAt()`**: its two halves switch in one frame, the blend never does.
- **Before the moon** (`Q.dawn`, `Q.ember`): the nearest stone barely there, and the marble's own light going down its post.
- **The grand's lacquer** (`moonpool-lacquer.js`): a skin of light a hair off the case (its outline from the machine's own string arithmetic) that mirrors the moon, its image, the lake's rings. Additive, one draw; the machine's file is untouched.
- **Cost**: only drops in the air and open crowns are drawn (`drops.live`): at most 12 and 5, not 178 of each, twice.
- **Framing**: from an eye `E` u above the water, a moon sunk `h` is seen mirrored `D·E/(E + h)` ahead of the eye on the line to it (`D` = horizontal distance to (−24, −150)). High eyes looking down lose the moon but get rings (seen steeply the lake shows only what shines).
- **Hazards**: keep the eye above y −5.3 (the lake is a mirror at −5.5; under it there is nothing) and inside the shore (about |x| < 90, z < 95); near the lane a drop is a 3 u streak; the mirror is a second draw of the scene.
- The spine stands at (44, −105), right of the moon and dark: nothing crosses the moon's face from the front. The boat (−45.5, 32.5) and the stepping stones are the scale. It leans and lifts with the rings.

## The film (`FILM` in the track)
39 slow shots, one move each, cut on his bars.
- **Shape**: out of the dark and back to the whole pool in one take (to 18.5) · close work through the moonrise · the first two bowls (35.9), then the drowned moon sinking under them (41) · the boat on the moon (62.4) · the crest wide (121.2) · the grand's strings before the belt (131.2) · the roof's first stones, from open water (142.4) · the moon breaks the surface with nothing beside it (171.2) · the wheel beside it (184.8) · a locked shot of its last four steps (189.3) · the one wide with a full moon: before, blow, after in one take, from the left, so that the gap opening over the water is clear of the belt (197.9) · its wave comes in (206.8) · the grand's marbles at eye level (216.7) · the light goes back into the moon (246.5) · the return: the gold marble left, the moon right (255.2), the grand alone in its rings (273.2), the empty far shore (280.6), the theme again (288.8) · the cadence upside down in the lake (309.3) · over the strings to the marble (320.2) · its tune (338.4), its six gold stones (346.9) · the moonset (356.8) · the last arpeggio along the shore (377.4) · the last chord, the fall, the drain and one firefly in one take (389.3).
- **The whole moon is rationed** after the peak: 216.7, 233.6, 273.2, 280.6 and most of 309.3 have only its light or its image.
- **The marble is filmed from outside the belt's end posts** in 255.2, 288.8 and 338.4, so that moon and machine stand side by side: from anywhere nearer the front the posts and chains stand across the moon like bars.
- **Two clocks to know.** The camera stands still until songTime 0 (beat −6.5: `filmBeat` stops there), so the first pose must hold port, pad and magnet. And a whole film is one loop long from −2.2 s: it **ends at beat 408.1**, not at 413.6. The master's last slope and the drain shot are timed to that (`master.fade` 1 s).
