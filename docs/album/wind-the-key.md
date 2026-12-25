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
| WHEELS | 6-13 | 24-56 | The whole 8-bar theme at speed. Harp roots from 24, kalimba at 32, tongue drum + running harp + choir 40, strings 44, bass 48. Hand bells answer with the tune tiny and fast at 29, 38, 45, 53 |
| GEARS | 14-21 | 56-88 | The theme again: second belt voice, hand bells singing a descant (the tune's octave only from 72), marimba, grand, kit, tower bells; horns from 72. At 84 the last D is harmonised by B flat: the floor gives way |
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
- **The small wheel.** In SUNRISE the second belt voice plays the tune's first four notes at double speed where the tune holds a long note
  (bars 30, 31, 38); in between it answers with the same gesture turned toward the next chord. From 156 to 176 it never touches A4: that is where the horns' line and the tune's long notes sit.
- **A register each.** After sunrise: roots below, organ a root and one open interval, bow wheel A3-G4, marimba D4-G5 (from 136), grand a low root and an
  open chord C5-B5, choir from 136. Horns have the tune 120-152, a falling line of their own 152-168 (D5 C#5 C5 B4 A#4 A4), and a third below the tune from 168.
- **The missing note.** Bars 44-45 lead to F# over D and it is refused; the last telling of the tune then also stops before its F#.
  Track 10 is where that note belongs. The closing stack (B E A) leans on E, the key of track 2.
- **A is the hour.** First note, pad note (`album.note`), bell strokes, and the last note of the music box.
- The staircase only plays gestures, in the bars where the tune stands still: 61, 77, 106, 110, 112, 116, 130, 146 (a broken chord), 164 (falling), 174, 180.
- **Three grooves under the sun.** 120-136 half time, 136-152 at a walk, 152-160 only the ride, 160-176 the walk again, 176-184 no groove: blows on 176, 177.5, 179, 180, 181.5, 183 (`HITS`), everybody at once.
- **The climb of THE HOUR** (C# D E at 112, 114, 116) is doubled by the hand bells; the grand hammers the tune out with the belt in KEYS. The strings of the gears are damped when the chord turns.

## The world: The Clocktower (`src/rooms/clocktower.js`)
Inside the head of a clock tower above a sea of cloud. Four 96-unit glass dials are the four walls; the stage is a slate terrace between
them. **The dial is the lens and its shadow is the second clock.** Before the sun the glass is the lamp; at 120 the sun clears the cloud
behind the east dial and throws the whole drawing (numerals, rings, both hands) across the floor. It is one drawing: the iron, the glass and
the shadow read the same table (`clocktower-light.js` DRAWING), so the shadow cannot disagree with the hands. It is mirrored and about seven times as long as it is wide, so it reads from a low eye down
the aisle (VI falls on x 7, z 8 to 55 from 120 to 140), not from above. `day` stands almost still on the horizon for two beats (.5 to .515) and then climbs. By day the floor's brass inlay sinks to .13 inside the aisle so that the shadow has the floor to itself.

- **Twelve panes, twelve notes.** C is XII, C# is I ... A is IX. A melody note lights its pane. F# is VI: the six o'clock pane, lit by the
  sixth stroke, is the one that stays dark at the end, because the F# never comes.
- **The going train.** Ten wheels, one tooth size, really meshed. A sleeping wheel stands 4.6 units forward, out of mesh; it drops
  in with its machines (`wheels`), always whole teeth behind, so late wheels are in step, and at `cut` the wheels draw out again one by one.
  The tick never changes, only what one tick lets through (`grain`: 2 beats, 1, a half, and running at the sun) and how many teeth go by a beat (`rate`: 1 to 5).
- **The escapement** gives half a tooth a swing (`escape(t)`): whenever the anchor is home a tooth lies on that side's ruby. A test looks at every section that ticks.
- **Large answers.** A crash runs through the floor's inlay as a ring of light and through the cloud as a ring; the drive weights come down a notch on
  each step of the bass (`bass`), about 3.1 units a bar in SUNRISE, on real chains over a chain wheel (x ±86, z -76); at 84 the floor goes dark from the middle outward and comes back at 88 (`sink`).
- **Six o'clock.** Six strokes light I to VI, and you can count them (the tune's own panes drop to .28 while the clock strikes); the hands reach 6:00 on 118 and all of it stands still until 120.
- **The pendulum** is 94 units long because gravity here is 14.5 and its period is 32 beats. It crosses the middle on 8, 24, 40 ... 184.
- **The key** is wound 0.3 s to the first tick and runs down to 202. The drive weights sink with it.
- **The last picture.** The sun is solved from it: at 201, when the marble drops into the drain, the hour hand's point throws its shadow on the drain.

### `world` (beats)
`day` [[beat, 0..1]]: 0 before dawn, .455 the last moment before the sun, .5 its edge clears the cloud, .82 here at the cut, 1 the full sun (track 10's) ·
`grain` [[beat, beats a step]], `rate` [[beat, teeth a beat]], `stop`, `cut` · `wheels` [[beat, machine, ...]]: whose wheel drops in when (absent: from the machines' first cues) ·
`bass` [beat, ...]: the weights' notches · `sink` [from, beats, back, beats] · `clock` {six, beats a minute} · `strokes` · `pendulum` {release, catch, period} · `waves` [[beat, size]]: rings in the
cloud · `wind` [t0 s, s a turn, turns] · `drain` [x, z] and `drop` · `reset`: seconds the clock takes to go back at the very end (1). **`drain` follows the belt: z = `stage.belt` z + 4.62** (a test holds it). Every field has a default.
Kept from the score for others to use: `tick`, `teeth`, `mesh`, `hold`.

### Where to put a camera
The dial is at (0, 50, -96); the aisle in front of the belt is open from z -5 to 40. The wide: from (0, 15, 60) to (0, 28, -96), fov 58. The floor and
its shadow: from (0, 40, 44) down to (0, -5, -4). The strokes from inside the wheels: (14, 30, -30) to (-6, 46, -96), fov 75. Key and sun: (26, 30, -20)
to (44, 40, -70). From outside: (150, 60, 150) to (0, 20, -20). The last picture: (-1, 12, 20) to (-1, -5, -8), fov 40. The key stands at (40, 45, -45), the spine behind it.
Big pictures: 0, 8, 24, 56, 84, 118 (stillness), 120 (the sun), 152, 184 (stillness), 196, 201.

## The film
`FILM` in the track file: every beat from -10.5 to the end, cut on the phrases and never still. Machine shots are written with
`on(machine, off, distance, eye y, aim y, lens, side)` in the machine's own terms, so they follow the stage if it moves.
- **In:** one still frame from the floor: the port, the marble falling on the fall line, the pad. Then the key, side on where its shaft enters the plate, round to its face.
- **The marble** has a close shot of its own in blue (11.5-16.5: IX behind it), at 47.4 and 78 in the dawn, at 172 against the sun, and at 188 square on. Eye about 9 units off, a little under the strike line, the dial behind.
- **WHEELS** opens on a wheel dropping into mesh (22.5-28, it lands on 24). Kalimba (32) and bow wheel (44) are reached by tilting down from the wheels; the tongue drum is seen from above.
- **GEARS** opens on the biggest wheel; 64-72 goes from the marimba to the grand in one move; 72-78 is a long lens (fov 18) with the horns behind the marimba.
- **84-91.5** is one take from overhead: the floor goes, the crash of 88 runs through it as a ring, the light comes back from the rim.
- **THE HOUR:** 104 the pendulum's point crosses VI and the hour hand creeps to it; 108 and 110 on the dial as I and II light; the horns under their dial (112); the whole tower and the rings in the cloud (116); 118-120 a slow push on a stopped clock.
- **SUNRISE** starts at eye level down the aisle, where the shadow clock lands on 120, and tilts up to the sun. 134 is the shadow alone; 144 the key and the sun; 152 is outside, pulling back to the whole head of the tower; 159.3 a drive weight that drops on 160 and 164; 172 the marble against the light; 176-184 one rise from the floor over everything and back up to the face.
- **CUT** is the left train drawing out, biggest wheel first (184), then the escapement (186): one tick.
- **Out:** one take from the last note to the drain (196 to the end), with the hour hand's shadow pointing at it. `world.reset: .45` keeps the sun until the fade.
- Known: `filmBeat` in `src/main.js` holds the film at beat -5.2 while songTime is below 0, so the opening 2.2 s are one still frame. The first shot is composed for that.

## The mix
Integrated -16.4 LUFS, LRA 12.3, true peak -1.9 dBFS. RMS by beats (dB): 24-32 -24.8 · 48-56 -21.2 · 56-72 -21.1 · 72-84 -19.3 · 88-96 -19.5 · 96-104 -18.4 · 104-112 -21.4 · 112-116 -18.9 ·
116-118 -17.2 · **120-122 -15.2** · 128-136 -18.1 · 136-152 -16.4 · 152-160 -20.1 · 160-176 -16.5 · **176-184 -14.4**. So the climb ends above KEYS, the sun is 2 dB over the climb, and the last two bars are 2 dB over the walk.
The bare ticks (0-22, 184-200) lie within 5 dB of each other above 4 kHz (RMS of 30 ms, -30 to -35.5 dB; the spread is the camera's distance). Do not judge them by peak: `getNoise` in `src/audio.js` is
filled by `Math.random()`, so the first sample of every hat, and with it the peak, differs by several dB from one page load to the next.
`master.gain` closes at 203.35 because the next lap's pad note (A4, `src/album/hero.js`) sounds at 203.5 inside the film. `master.wind` is the key being wound, between the marble's landing on the pad and the
first tick. `album-shoot sound` renders P seconds from -2.2 and so loses the last 2.2 s: pass `--secs 108`.
