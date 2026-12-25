# 9 · Jupiter, the Bringer of Jollity (Gustav Holst), abridged

Track `src/album/tracks/jupiter.js`, room `orrery`. 324 beats at 144, 2:19 with the marble's way in and out.

## Source
Holst, *The Planets*, op. 32 (written 1914, first full score Curwen / Goodwin & Tabb, London 1921). Holst died in
1934; the score is public domain. Read page by page from the scan at archive.org, item `planets00hols`
(Jupiter = printed pp. 73–112). The hymn was cross-checked against the hymnal form of the tune ("Thaxted"). No recording
or later arrangement was used, and no words.

| our beats | section (`_form`) | what | printed page |
|---|---|---|---|
| 0–12 | `wheels` | the ostinato E G A, A C D, E G A, A C D: three-note wheels turning in semiquavers, one entering each beat | 73 |
| 12–24 | `horns` | first tune, horns *f molto pesante* on A3; 25 one C chord | 73–74 |
| 26–30 | `climb` | C–E held in the horns, the wheels re-enter from the bottom | 75 |
| 30–42 | `blaze` | the tune in the basses under all four wheels, timpani on its rhythm | 75–76 |
| 43–48 | `shout` | E major over G sharp, 5 beats | 76 |
| 48–54 | `fanfare` | rehearsal I: G F C, E D, C B A G falling while the bass climbs D E F, A C, E F G A | 76 |
| 54–78 | `dance` | 3/4, eight bars: horns, dry downbeats G F G Dm | 83 |
| 78–102 | `danceAll` | the same eight bars, tutti, with the running fourths (A D D G C E) and the horns' counter-tune | 87–88 |
| 102–110 | `fall` | rehearsal VII: F sharp major over B flat, then B flat–C–E–G hammered out in the tune's rhythm, dying to one drum | 89 |
| 110–124 | `guest` | THE MARBLE'S TUNE in E flat (Bb Eb D Bb, C, G), hand bells over the belt | ours |
| 124–174 | `pickup`, `hymn`, `hymnA2` | hymn A A', hushed: strings alone (bow wheel, harp, plucked bass, belt; the horns only touch G3), the horns enter with A' (150) as an inner voice; all at Holst's low octave | 91 |
| 174–222 | `hymnB` | B, opening out: theremin with the strings, choir from its 4th bar, bass in contrary steps | 92 |
| 222–270 | `great`, `greatA2`, `hang` | A A' immense, the tune in three octaves (the staircase has the top one from 246); it stops on F over B flat (262) and hangs | 93–94 |
| 270–276 | `back` | C major: Holst's B flat simply steps up to C | 96 |
| 276–288 | `backTune`, `rush` | the tune in the basses under the wheels, then the pentatonic run up four octaves | 97 |
| 288–304 | `coda`, `hammer` | Presto: fourths C F Bb D G C in quavers; from 296 the tune's rhythm hammered on C | 111–112 |
| 304–318 | `call`, `last`, `hush` | brass C, F, B flat, D; C major; two beats of nothing (316–318) | 112 |
| 318–324 | `end` | one chord | 112 |

`_form.hymnBars` = first beat of each of the 24 hymn bars (6 beats each) · `danceBars` = the 16 dance bars (3 each) ·
`chords` = the big single chords · `guestNotes` = the marble's tune.

## Choices
- **One tempo.** Holst joins the hymn to the dance by "crotchet = the old minim": at 144 the hymn is 72, one hymn bar
  is six of our beats, and no tempo change is needed. Everything starts on a multiple of 6 (so `barBeats: 6`).
- **What went**: the second and third tunes' own expositions (pp. 77–82), the 3/4's development, the middle return
  (pp. 98–109) and the slow B major memory of the hymn. What stayed is in his order and in his keys.
- **Compressed**: opening ostinato 12 beats (his 10); rehearsal VII from 24 bars to 4; return ostinato 6 beats.
- **The hymn's form is his**: A A' B A A'. "Twice" = the hushed A A' and the immense one; B is the road between.
  The bass is his too, and is why the tune sounds the way it does: each strain opens on A FLAT, touches E flat only in passing
  (the quaver in the sixth bar, moving under a chord that is still sounding), and the last phrase does not close: F over B flat,
  held. We use that as the hinge into C major.
- **The marble's tune** ends on G, the third of E flat, which is the hymn's own first note: at beat 124 the guest hands over
  on the same pitch. The belt sings it low, in the octave it then sings the hymn in; the hand bells double it above.
- **Ours, not Holst's**: the theremin's descant and the hand bells' peal in the great statement; the harp's rising waves
  (his harps play crotchet chords there); the belt's opening three-against-four; harmony over the marble's tune.
- **Simplified**: the belt leaves two sets of quick turns (beat 20, bars 6–8 of the first dance) to the horns, who play them.
- Horn notes stay in the machine's 12 pitches, so the coda's top B flat is sounded an octave down there and at pitch by the belt.

## Who plays
belt (three voices) · marimba, kalimba, grand, staircase (the four wheels; the running fourths; the run) · horns · pogo (bustle bass) ·
string bass (hymn bass only) · autoharp (dance downbeats) · harp column (hymn only) · bow wheel · theremin · choir and organ · hand bells ·
chimes · kit (toms = his timpani; cymbals and bass drum on the arrivals only).

## The arc (measured: `album-shoot sound --secs 141`; plain RMS of each section in dBFS, not LUFS)
wheels -24 · horn tune -19 · blaze and shout -18.5 · dance -21.5, tutti -18 · the marble's tune -26.5 · hymn -25, -24, then -22 up to -20.5 through B ·
great statement -16.5, its second strain -14.5 · the hanging chord -14.5 (restruck at 266, so it grows) · return -15, coda -16.5 · last chord -15 (its first beat -11.3). Integrated -15.9 LUFS, LRA 11.6, true peak -2.1 dBFS.
The master curve does this on purpose: the bustle is held back so the hymn's second statement is the loudest stretch. The held beats 316-318 fall to -50 dB.
The pulse in the hymn: a beat falls 4 to 4.4 dB before the next (it was 5.4 to 7.3 and pumped), 3 dB in the great statement.
`mix` values are clamped to 0..1 (`src/main.js`): to raise a machine past that, raise its velocities or lower the others.
`--secs 141` matters: without it the render stops at P - 2.2 s and cuts the end of the drain (`src/main.js`, `len = min(P - t0, secs ?? P)`).
Known: the harp drops 8 of its 242 notes (no free finger); the belt nudges two plates one lane over (a warning, not an overrun).

## The world: the Orrery (`src/rooms/orrery*.js`)
The dial the orchestra stands on is the hub plate of a brass orrery; the album's spine is its axle (z −38). A great round
hole in the stars stands in a brass ring. At the hymn the lamp behind it is lit, and it was Jupiter all along.
- **The hymn plays the globe.** Thirteen enamelled drums; eleven are the hymn's eleven pitches (low south, high north). A drum
  turns 10 degrees a beat, only while its note sounds. Each note sets a carnelian under the brass meridian on its beat, and in the great
  statement the same stones pass the meridian on the same notes. (The upbeat at 216 has none: the drums are whirling home.)
- **The wheels in the floor** turn one tooth per note and stand still until their first: the four wheels of the ostinato, then in the hymn harp,
  string bass, organ, and from 222 the hand bells. Each note lights a lamp on its wheel's ring and the ring glows with it. The planets swing on the dance's bars and flash on its downbeats.
- **When.** 0 Jupiter is far to the right, dark (and nothing lights it before 126: the shout at 43 goes to the setting's windows, the causeway and the planets) · 54–124 it swings round behind the belt · 102–120 the lamps go out ·
  126 a hairline runs round the limb · 174 the sun clears the limb, upper left, and WAITS: no more than half the disc is lit until the downbeat itself · 222 the day arrives on the note (full by 223), a wave of window light from pole to pole, the causeway's lamps running out, four planets in line before
  Jupiter · 262 the Great Red Spot comes up to the meridian (from the left; its right edge touches it and it stops, drawn .20 rad short, so the causeway's head is clear of it) · 316 all in line again, and still through the silence · 318 the gold ribs run pole to pole and every stone comes back.
- **Comets** step up the sky a note at a time, on the onsets given in `world.comets`; the run at 284 is the big one.
- **Light.** The hemisphere light leans to Jupiter's side through the hymn (`S.tilt`), and stands up again when the room is hidden; the stage lamps go down for the silence and
  when the marble leaves (`S.hold`). Brass hardly takes hemisphere light (it reflects the env map): a dark horn is a camera problem, so shoot the horns against the globe or the sky.
- **Files.** `-score` (pure: cues → every motion) · `-light` (shared uniforms, GLSL, brass) · `-jupiter` · `-sky` (vault, figures, comets, sun) ·
  `-planets` (arms, causeway) · `-dial` (floor, the wheels, balustrade, keel) · `-plumbing` (the marble's pipe from the axle to its port, and the lit drain: only where a track's `world.port` / `world.drain` say) · `-footing`.
- **Shots that work** (eye → aim, fov): the whole thing −150,60,430 → 60,95,−300, 34 (meridian clear of the axle) · with the Spot
  −150,170,430 → 60,85,−300, 34 · from the stage −20,9,40 → 8,20,−60, 48 · from the side −60,8,46 → 20,14,−80, 42 · from above
  0,60,45 → 0,−5,−30, 75 · the keel −30,−30,160 → 0,0,−38, 45 · the hole 60,30,30 → 240,40,−70, 60 (beat 84).

## The film (`FILM` in the track; 49 shots)
- **In**: one still frame, the marble falling past the black hole, stars streaking (before songTime 0 the player holds the picture of beat -6.24,
  so a moving way in is not possible without a change in `src/main.js filmBeat`). **-6.238** up from under the keel, over the rail as the four wheels start, their lamps running past.
- **Bustle**: marimba, horns, their tune drawn in the sky by the pen and followed (18), low along the rail for the wheels and the first comet (25), pogo, kit, the shout and the pull back.
- **Dance**: autoharp, planets before the hole (60), kalimba (69), autoharp (73.5), overhead on the players (78), a planet crossing the hole close to (84), grand, the hole behind the stage (96). **102** the lamps go out.
  **110** bells, **118** the marimba's quavers under the marble's last note, and back until the hole is all there is.
- **Hymn**: **126** the whole orrery, black, and the light going round · the bow wheel's rim and cups (138) · harp from its foot (144) · string bass from inside its frame (150) · the lit limb close, stones crossing on their notes (156) ·
  belt · **174** the hero pose, sun clearing · theremin, low, its ball in front (186) · organ · **204** the camera rises off the stage · **216** half lit, waiting.
- **222** ring and stage whole, day, then one flight over the stage to the globe · horns (234), chimes (240), the line-up (246), staircase (252), each with Jupiter behind · **258** the Spot slides in and stops on the hanging chord (262), then the frame opens for as long as it hangs.
- **Return**: the stage, pogo up from the end of its neck (276), the run: marimba 284, then one low wide from behind the staircase with the comet over it (285.5), down the row of bells (288), kit, marimba, horns, round the axle on to the line of the planets (308 to 316) ·
  **316** silence: only the marble against the sky, held, then falling · **318** its strike cuts to the whole machine, seen along that line · **320.31** down with it into the drain.
- The poses at 126, 174, 222 and 318 rhyme on purpose.
