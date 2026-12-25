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
| 124–174 | `pickup`, `hymn`, `hymnA2` | hymn A A', hushed: horns, bow wheel, harp, plucked bass, belt, all at Holst's low octave | 91 |
| 174–222 | `hymnB` | B, opening out: theremin with the strings, choir from its 4th bar, bass in contrary steps | 92 |
| 222–270 | `great`, `greatA2`, `hang` | A A' immense, the tune in three octaves; it stops on F over B flat (262) and hangs | 93–94 |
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
  The bass is his too, and is why the tune sounds the way it does: it opens on A FLAT, never on E flat, and the
  last phrase does not close: F over B flat, held. We use that as the hinge into C major.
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

## The arc (measured with `album-shoot sound`, short-term LUFS)
opening −24 · horn tune −18 · blaze and shout −16 · dance −19, tutti −17.6 · the marble's tune −26 · hymn −23.5, −22, then −20 up to −16 through B ·
great statement −12.5 · return and coda −13.5 to −14 · last chord −12.8. Integrated −15.8, true peak −2.2 dBFS.
The master curve does this on purpose: the bustle is held back 3 to 5 dB so the hymn's second statement is the loudest stretch.
Known: the harp drops 8 of its 242 notes (no free finger); the belt nudges two plates one lane over (a warning, not an overrun).

## The world: the Orrery (`src/rooms/orrery*.js`)
The dial the orchestra stands on is the hub plate of a brass orrery; the album's spine is its axle (z −38). A great round
hole in the stars stands in a brass ring. At the hymn the lamp behind it is lit, and it was Jupiter all along.
- **The hymn plays the globe.** Thirteen enamelled drums; eleven are the hymn's eleven pitches (low south, high north). A drum
  turns 10 degrees a beat, only while its note sounds. Each note sets a carnelian under the brass meridian on its beat, and in the great
  statement the same stones pass the meridian on the same notes. (The upbeat at 216 has none: the drums are whirling home.)
- **When.** 0 Jupiter is far to the right, dark · 54–124 it swings round behind the belt · 102–120 the lamps go out ·
  126 a hairline runs round the limb · 174 the sun clears the limb, upper left · 216–222 the sun goes over · 222 full day, four planets in line before
  Jupiter · 262 the Great Red Spot comes up to the meridian (its edge touches it; drawn .25 rad short, so the causeway's head is clear of it) · 318 all in line again, the gold ribs join pole to pole.
- **Files.** `-score` (pure: cues → every motion) · `-light` (shared uniforms, GLSL, brass) · `-jupiter` · `-sky` (vault, figures, comets, sun) ·
  `-planets` (arms, causeway) · `-dial` (floor, the four wheels, balustrade, keel) · `-footing`.
- **Shots that work** (eye → aim, fov): the whole thing −150,60,430 → 60,95,−300, 34 (meridian clear of the axle) · with the Spot
  −150,170,430 → 60,85,−300, 34 · from the stage −20,9,40 → 8,20,−60, 48 · from the side −60,8,46 → 20,14,−80, 42 · from above
  0,60,45 → 0,−5,−30, 75 · the keel −30,−30,160 → 0,0,−38, 45 · the hole 60,30,30 → 240,40,−70, 60 (beat 84).

## The film (`FILM` in the track; 45 shots, 0.8 to 5 s)
- **In**: one still frame with port, pad and magnet in it, stars streaking past (before songTime 0 the player holds the picture of beat −6.24,
  so a moving way in is not possible without a change in `src/main.js filmBeat`). **−6.238** up from under the keel, over the rail as the wheels start.
- **Bustle**: marimba, horns, their tune drawn in the sky, the dial from above, pogo, kit, the shout and the pull back with the comets.
- **Dance**: autoharp, planets before the hole (60), kalimba, the floor's rings from above (78), grand, the hole behind the stage (96). **102** the lamps go out. **110** bells, **118** the belt in the dark.
- **Hymn**: **126** the whole orrery, black, and the light going round (the first time we see what it is) · bow wheel · harp · string bass against the limb · belt against the limb · **174** the hero pose, sun clearing · theremin · organ · **204** the camera rises off the stage · **216** the sun goes over.
- **222** the hero pose of 174 again, now in full day · horns, bells, the line-up, the belt, each with Jupiter behind · **262** close on the Spot, opening for as long as the chord hangs.
- **Return**: the stage, pogo, one whip along the run marimba, grand, staircase (284), bells, kit, marimba, horns, planets racing to the line-up (308) · **316** silence: only the marble, falling · **318** the chord, wide · **320.3** down with the marble to the drain, ending over it.
- The hero poses rhyme on purpose (174, 222, 318).
