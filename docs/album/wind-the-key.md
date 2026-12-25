# 1. Wind the Key

Original music (no source tune but the marble's own, `docs/ALBUM.md`). D major, 4/4, 120 bpm, 51 bars, 204 beats, loop 105.8 s.
The data is `src/album/tracks/wind-the-key.js`; every beat below is exported as `_form`.

## The idea
Two beats are one real second, all the way through. The clock ticks once a second and never changes; the tune, the
wheels and the harmony arrange themselves round it. The tune is told slow (one ball, alone), at walking pace, and slow
again with the whole machine. It ends one note short.

## Form (beat = bar x 4)
| section | bars | beats | what happens |
|---|---|---|---|
| TICK | 0-5 | 0-24 | One tick, one A (8 beats). At 8 the tune, half speed, alone; the harp puts one low note under each chord (D at 8, B at 16). At 16 the music box takes up its slack and is up to speed at 24 |
| WHEELS | 6-13 | 24-56 | The whole 8-bar theme at speed. Kalimba at 32, tongue drum + harp + choir 40, strings 44, bass 48. Hand bells answer with the tune tiny and fast at 29, 38, 45, 53 |
| GEARS | 14-21 | 56-88 | The theme again: second belt voice, hand bells an octave up, marimba, grand, kit, tower bells; horns from 72. At 84 the last D is harmonised by B flat: the floor gives way |
| KEYS | 22-25 | 88-104 | The tune in B flat (88), in C (96); toms |
| THE HOUR | 26-29 | 104-120 | Everything over an A. The clock strikes six on A: 108 110 112 114 116 118. At 118 all stop; the sixth stroke rings alone for one second |
| SUNRISE | 30-45 | 120-184 | The tune at half speed, full machine, over a bass that walks down the D scale a bar a step (D C# B A G F# E A). At 152 the second stanza steps back, then climbs. 176 B flat, 180 C |
| CUT | 46 | 184-188 | The D chord does not come. One tick |
| POISED | 47-50 | 188-204 | The marble alone: A D C# A, then B at 196 (LAST), held over B E A D. The F# is withheld. The music box climbs E A D A (197, 198.25, 199.75, 201) as the marble falls; it is through the drain at about beat 201.1. The last tick is 200: the next one never comes |

Harmony of the theme, a bar each: D | Bm | G D/F# | Em A | D/F# | G | Bm Em A | D (second time B flat).

## Choices
- **Gears.** Before sunrise each ostinato has its own number of teeth: music box 3 eighths, harp 4 eighths, kalimba 5 sixteenths,
  marimba 7 sixteenths; the first tooth is accented. They always take their note from the chord of the moment, so they
  cross without clashing. At 120 every wheel has 8 teeth and the 3+3+2 rhythm of the grand, tongue drum and kick turns square.
- **The small wheel.** In SUNRISE the second belt voice plays the tune's first four notes at double speed inside the big ones.
- **The missing note.** Bars 44-45 lead to F# over D and it is refused; the last telling of the tune then also stops before its F#.
  Track 10 is where that note belongs. The closing stack (B E A) leans on E, the key of track 2.
- **A is the hour.** First note, pad note (`album.note`), bell strokes, and the last note of the music box.
- The staircase only plays gestures, in the bars where the tune stands still: 61, 77, 106, 110, 112, 116, 130, 146, 162, 174, 180.

## For the room and the film: `world`
`day` (0 before dawn, .36 held through the breath, .66 two beats after 120, .82 at the cut: the full 1 is track 10's) · `tick` (every
beat the clock ticks) · `strokes` (the six) · `wake` ([machine, the beat it first plays]) · `teeth` ({machine: [teeth, beats a tooth]}) with `mesh` (120) ·
`cut` (184) · `hold` (spans where the great wheels should stand still). The big pictures: 0, 8, 24, 56, 84, 118 (stillness), 120 (the sun), 152, 184 (stillness), 196.

## The mix
Measured stem by stem and section by section. Integrated -15.8 LUFS, true peak -1.8 dBFS. Short-term by section: TICK -27 to -22,
WHEELS -21, GEARS -18, KEYS -17, HOUR -16, SUNRISE -13.4 (stepping back to -14.3), the end -23.5. The tune (belt + horns + hand bells)
sits 3.5 dB under everything else at the thickest point of GEARS, 1 to 3 dB under it through SUNRISE, and 5.5 dB under only in the last
two bars of THE HOUR, which are a crescendo and not a tune. `master.wind` is the key being wound, between
the marble's landing on the pad and the first tick. `album-shoot sound` renders P seconds from -2.2 and so loses the last 2.2 s: pass `--secs 108`.
