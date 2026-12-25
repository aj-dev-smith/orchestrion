# 8 · Clair de lune (`clair-de-lune`, room `moonpool`)

Debussy, *Suite bergamasque* no. 3, D flat major, 9/8. The quietest track. 44 bars, 389.9 beats at 150 (the beat is an **eighth**), loop 159.8 s, film ≈ 2:42.

## Source
The notes were read from the public-domain LilyPond text at the Mutopia Project (piece 1778, typeset by Keith OHara after the first edition, E. Fromont 1905): <https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1778>. It was resolved to absolute pitches and the finished track was compared with it by script, note for note: 903 notes in the bars used, about 30 not struck where he wrote them (listed below). No arrangement or recording was consulted.

## Form (beats; `_form.at(bar, eighth)` gives any other place, in Debussy's own bar numbers)
| beat | section | his bars | what happens |
|---|---|---|---|
| 0 | moonrise | 1–4 | one low call (Ab4), one high answer (Ab5, beat 1.1), the falling thirds |
| 35.9 | descent | 5–8 | the bass walks down eight steps, one **bowl** a step: Db C Bb A Ab Gb F Eb |
| 72.9 | rubato | 15 16 | chords under octaves, over an Eb pedal, pp |
| 90.3 | climb | 19 20 23 24 | bass Ab, Bbb, Db, Eb; bow wheel enters; crescendo |
| 121.2 | crest | 25 26 | four great slow rolled chords (121.2, 127.9, 131.2, 138.5), then diminuendo |
| 142.3 | water | 27 28 29 30 34 | un poco mosso: arpeggios, grand below and harp above |
| 178.1 | tide | 37–40 | en animant, C sharp minor; the under-voice walks down nine steps |
| 206.1 | peak | 41 42 | the loudest bar: two streams cascade in thirds; 42 the same, an octave lower, dying |
| 223.6 | calm | 43 47 49 50 | calmato: the tune low in the middle (Gb Ab Bb Db C) over a rocking Ab |
| 259.6 | return | 51–54 | the opening an octave higher, ppp; first high chord at 262.8 |
| 297.5 | cadence | 63 64 65 | three climbing steps to the dominant |
| 326.6 | tune | 66 68 | THE MARBLE'S TUNE |
| 345.0 | farewell | 69 70 71 | morendo; one last arpeggio climbs four octaves (365.7) |
| 377.3 | last | 72 | the last chord; the marble lets go at 379.9 and is gone at 383.6 while it rings |
| 389.9 | end | | |

## Choices
- **Cut by whole bars.** Out: 9–14, 17–18, 21–22, 31–33, 35–36, 44–46, 48, 55–62, 67. Joins that are ours: 8→15 (V7 to ii9), 16→19 and 20→23 (the bass keeps rising), 30→34, 34→37 (its augmented chord on Ab is the dominant of C sharp minor), 43→47, 54→63 (V7 to I6), 66→68→69.
- **One bar of ours: 68.** His 66 and 68 are the same left-hand figure under a resting right hand. In 66 the marble hums `5 1' 7 5` over his own Db, F minor, Db (rhythm 2 1 3 3); 68 becomes B flat minor so the tune can finish, `6 3` (6 + 3). Belt an octave up, glass harp at pitch.
- **Rubato** is a curve (`TEMPO`): beats spent per written eighth, .74 in the tide to 1.5 before the last chord. Everything goes through it, so bar lengths differ: use `world.bars` or `_form.at`, never `9 * n`. The room must not draw a metronomic 9/8.
- **Who plays.** Grand = the pianist (all 20 strings, exactly its 384-note limit: add nothing to it); harp column = the strings the grand lacks and the treble from C5 (18 of 18, no pluck lost). Belt = top line and the voice under it. Glass harp = long notes only. Bowls = his bass line and the pedals. Bow wheel only beats 90–223. String bass = roots under the swells. No drums.
- **Not struck as written**: the lowest octave (Eb1, Ab1, A1: below every machine, played an octave up); inner notes the bow wheel holds instead of the hands re-striking (19, 23, 24); a few repeated notes a sixteenth apart that one hammer cannot repeat (34, 40); small held doublings (26, 30, 43, 47, 51–54). The bow wheel, bowls and bass add doublings, never a new pitch class, except the marble's tune.
- **Sound**: −15.7 LUFS integrated, true peak −2.1 dBFS, LRA 10.8. Opening ≈ −21 short-term, crest −12, peak −11, last page −20 to −23. Measured with no film and no room: check again when the cameras are placed (`master.near` is .2, so distance hardly moves the faders).

## For the room and the film
- `cues.world`: `bars` [[beat, bar]], `sections` [[name, beat]], `loud` [[beat, 0..1]] (the tide), `tune` [[beat, note]], `descent` (the eight bowls, [beat, note]), `crest`, `peak`, `last`, `end`.
- The lead uses only **two** balls and the gold one strikes 112 of its 174 notes: the opening call and answer (0, 1.1), then every lead note from 251 to the end, so the whole return, its own tune and the last chord. Follow it there.
- It strikes nothing between beats 1.1 and 18.5, or 69.1 and 100.

## The room: `moonpool`, The Moon Pool
A drowned basalt hall under the machine. The moon is only in the water: overhead there is stone. All light is the lake's.
- **Score** (`src/rooms/moonpool-score.js`, pure): 174 drops, one per lead note, fall from the vault and meet their reflections on the beat (x = pitch, lane x −31..31, z −2.5..1.5, ~50–67 u high, 2.6–3.0 s of fall); every strike of every machine is a ring on the lake and, larger and later, a ring of light on the stone; the grand's notes light 88 columns of the far shore; the arpeggios light the roof stone by stone, and six gold stones are the marble's tune.
- **Moon** (`Q.moon(t)`, centre above the water, radius 42, at x −24, z −150): under until beat 179.7 (first edge out), half out 191.7, wholly clear 203.0–338.8, half under 354.6, last edge gone 378.9. It sinks a step with each bowl (35.9–72). `Q.light(t)`: the marble's first ring uncovers it (beats −10 to −5), its fall puts it out (383.6 to 389). `Q.night(t)`: the hall goes dark from the calm (223.6) to the return (259.6), so the roof reads as stars.
- **Framing**: from an eye `E` u above the water, a moon sunk `h` is seen mirrored `D·E/(E + h)` ahead of the eye on the line to it (`D` = horizontal distance to (−24, −150)). High eyes looking down lose the moon but get rings.
- **Hazards**: keep the eye above y −5.3 (the lake is a mirror at −5.5; under it there is nothing) and inside the shore (about |x| < 90, z < 95); near the lane a drop is a 3 u streak; the mirror is a second draw of the scene.
- The boat (−45.5, 32.5) and the stepping stones are the scale: a rowing boat about 4 m long. It leans with the rings.
