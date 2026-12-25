# 6 · Aquarium

Camille Saint-Saëns, "Aquarium", No. 7 of *Le Carnaval des animaux* (written 1886, published 1922; he died in 1921:
public domain). `src/album/tracks/aquarium.js`, room `aquarium`.

**Source.** The full score, Durand 1922, printed pp. 17–24 (a scan on archive.org, item `ybimslp01550`), read by eye bar
by bar: flute, "harmonica", two pianos, muted strings. The notes were typed from that reading, not from a MIDI file.

## Form

A minor to A major, 4/4, ♩ = 78.95 (the 3.8 s seam is five beats). 40 bars = 160 beats; the music is 2:02, the loop 2:05.
Beat 0 sounds at 2.6 s; beat b at 2.6 + .76 b. The same numbers are in `_form` and in the song's `world` block.

| section | beats | bars (from 0) | what happens | level (LUFS) |
|---|---|---|---|---|
| A | 0–32 | 0–7 | the tune (E5) on the belt, glasses half a beat behind an octave up, harp rising, music box + kalimba falling. Strings and bass steal in at 8 and 16. Staircase runs at 5–8 and 13–16 | −18, −16 |
| E1 | 32–48 | 8–11 | first descent: two voices of broken diminished sevenths sinking by half steps over a pedal E. Runs start on 33 | −20 |
| A2 | 48–80 | 12–19 | the tune at E6, theremin under it, grand and organ added. Staircase 53–56, 61–64 | −15 |
| E2 | 80–96 | 20–23 | second descent, three voices, pedal A. Runs start on 81 | −16 |
| B | 96–112 | 24–27 | the light: A G# A B, C E over D, twice (theremin joins at 104). Staircase 101–104, 109–112 | −15 |
| C | 112–136 | 28–33 | **the whale**, 12 beats said twice (112, 124) | **−13** (peak), −14 |
| D | 136–144 | 34–35 | chromatic descent, C#7 to D5 in two bars | −17 |
| TREM | 144–148 | 36 | A trembling against its neighbours | −20 |
| Z | 148–156 | 37–38 | A major rises; **the guest** | −21 |
| LAST | 156–160 | 39 | the last chord; the lead's A5 (four beats) is the marble's way out | −20 |

Inside C (from 112 or 124): theremin C4 at +0 and +4, E4 at +3 and +7, then A4 D4 E4 at +8 +9 +10. The kalimba's
scale runs from +.5 to +2 and +4.5 to +6, landing on the glasses' E6. Upward surges at +3 +7 +8 +9 +10 +11.

Integrated −15.8 LUFS, true peak −2.2 dBFS, range 6.7 LU (rendered with `album-shoot sound`'s path).

## The marble's tune

E A G# E | F# C# (5 1' 7 5 | 6 3; 1½ ½ 1 1 | 3 1), hand bells, beats 148–156, over A then F# minor with A held. It is the
loudest single voice there. His score has one rising A-major bar and one last chord; the F#-minor bar (152–156) is the
only bar added to the piece.

## Who plays what

- **Belt**: lead = the tune, then the top voice of each descent; alto = second violin, the middle voice; bass = cello, the low voice.
- **Glass harp** = his harmonica part. **Kalimba** (tuned E4–E6, white notes) = the lower half of piano one's falls in A and B, and his harmonica glissando in C.
- **Harp column** = piano two, six to the beat. **Music box** = the top of piano one's falls. **Dulcimer** (grand) = their lower half in A2, the big chords in C.
- **Staircase** = the falls under each long note. **Theremin** = the flute. **Bow wheel**, **string bass** = the muted strings.
- **Tongue drum** = the episodes' syncopated pedals. **Organ** (`|choir`): harmony only, not in the score. **Hand bells**: chord tones in C, then the guest. No drums: he wrote none.

## Where it departs from the score

- The descents sound an octave lower than the pianos, in the belt's range. The first has two voices (his low one waits for the second). In the second the low voice plays every other note, and the middle voice's first beat is in eighths, so no two balls touch.
- The falls keep his ten-to-the-beat spacing, but the music box drops some notes of each turn (a tine cannot be plucked again for 2.6 s). The kalimba has no sharps, so it skips them.
- On the staircase his three equal falls are one long one: five steps to the beat, each beat starting a step lower.
- The harp's ripples skip or replace a few notes that its eighteen strings lack; some beats leave the sixth sixteenth empty.
- The bars of rolled chords use the notes each machine has, and a few inner octaves are missing.

## The room: the drowned street

Track 5's street, under the sea. Straight up, the neon city is still there, bent round the rim of the one round
window the light comes through (Snell's window). `src/rooms/aquarium.js`; its score is `aquarium-score.js` (pure).

| what you hear | what moves |
|---|---|
| every note of the tune | lets go a bubble; 16 beats later it meets the surface and opens a ring there. The newest notes also send bright lines over the sand |
| the falling / rising accompaniment | the two wave trains the caustics are made of |
| the glasses | the jellies: one per pitch, a push on its note, home for the next |
| the fast runs | a band of silver through the shoal, then the shoal pours |
| the falling tens | the kelp's bladders |
| every bar | strikes one more street lamp, near to far: 40 by the end |
| C, 112-136 | the whale: out of the haze past the dead station, an eye on the marble (a blink at 122.8), over the belt at 124, away. Its shadow puts out the sand's light |
| the kalimba's scale in C (112.5, 116.5, 124.5, 128.5) | runs side to side over the whale's pleats |
| the guest's six notes | light the six dead letters on the station roof: MARBLE |
| after the last note | the drain he leaves by shows red |

The machines stand on lifted kerbstones (`aquarium-footing.js`). The spine is at (37, -49): green with weed below,
brass from the tide line up. The surface is at y 66.

**The whale's nose** (x, y, z), by beat: 116 (23, 34, -79) · 118 (8, 31, -62) · 120 (-2, 32, -45) · 122 (-9, 34, -24) ·
124 (-10, 38, -5) · 126 (-9, 40, 18). **Its left eye**: 120 (17, 30, -60) · 122 (5.5, 28.7, -43) · 124 (-1, 31, -26).
It looks best from the side and below. From the front wide it hides behind the belt until about 121. `G.body(t, x, y, z, out)`
gives any point of it at any time.

## The film

31 shots, 72 cameras (`FILM` in the track file, `filmCarry: true`), one unbroken list from beat -9 to 162. Nothing is static, most
cuts fall on phrases. The gold marble only plays at 33-48, 49-61, 81-95 and 137-156 (between those it hangs on its magnet), so the
close shots of the belt are there.

| beats | picture |
|---|---|
| -9 | from the sea floor: the marble falls out of the window's light, onto its pad, up to its magnet |
| -3.42 | the window and the city round it, tilting down to the whole street; the first silver run |
| 8, 16, 20, 24, 28 | glasses, harp, kalimba, bow wheel, music box |
| 31 | the marble lets go and sinks through the first descent |
| 40 | the tongue drum, the marble still falling behind it |
| 48 | from above: the light comes back over the sand |
| 53, 56.5, 64, 72 | staircase, the marble, theremin, grand |
| 80, 88, 92 | the second descent: from above, from behind the belt, the string bass's last A |
| 96, 101, 104 | up into the light; the stairs from under them; among the jellies, the shoal going by |
| 112 | the theremin calls |
| 116, 120, 124, 128, 132 | the whale: head on, its eye (the blink at 122.8), over the whole orchestra, its belly on the window, away |
| 136, 144 | the last descent; the tremble, with the drain waiting behind it |
| 148, 152 | the guest: bells below, letters above; then MARBLE |
| 155.9 | the last note, the magnet, the drain; red light from below |

The first shot is one still pose in practice: `filmBeat` in `src/main.js` holds the film's clock at beat -3.421 until songTime 0,
so a glide before that is never seen. The cut at -3.42 comes right after it, because at songTime 0 the gold ball changes
magnets in one frame (`src/album/hero.js` finds its first magnet on the count-in's clock). Do not hold the first shot longer.
The bells and the kalimba changed places so that the sign stands over the bells.
