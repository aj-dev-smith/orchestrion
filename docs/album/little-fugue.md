# 4 · Little Fugue in G minor (`little-fugue`, room `loom`)

J. S. Bach, BWV 578, c. 1703–07 (public domain). All 68 bars and all four voices, uncut. 4/4 at 116, 280.32 beats,
a loop of 148.8 s. (The plan said 2:15. The extra bars are his; a cut would have cost an entry or an episode.)

**The idea.** Four voices are four threads. A thread keeps its colour and its machines from its first entry to the
last chord. The belt's marble is the shuttle: it carries the subject, whichever thread has it. So the eye has two
rules. Follow a colour to follow a voice; follow the marble to follow the subject.

| thread | colour | machines |
|---|---|---|
| soprano | crimson `#ff3355` | harp column + kalimba hand over hand (between them, nearly every note), staircase (the bright half, his long trills), bow wheel (held notes) |
| alto | green `#38e0a0` | marble grand, tongue drum (his rarest notes), glass harp (held notes) |
| tenor | amber `#ff9a2e` | marimba (every note but two), bellows horns (held notes and its subjects) |
| pedal | blue `#3f7bff` | light organ (every note, held; the 16' stop under the entries), pogo bass (the same line, low) |
| the marble | gold `#ffe2a0` | the belt; its own tune on tubular bells and handbells |

## Form

Bars are Bach's, 1-based. The time gives in three places (`RIT`): a breath of .12 beat before the sun (last crotchet of bar 40), one of
.2 before the last entry (bar 63, beat 2), and bar 67, which is five beats long. So a beat is (bar − 1) · 4 up to bar 40, then .12 more,
then .32 more, and the chord is at 269.32. The table has the even beats; `_form` (also `song.world.form`) has the real ones, with
`bars` (68 bar lines), `beats` (every printed crotchet), `strokes` (the chord and its three harp notes) and `entries`. `at(bar)` and
`even(beat)` in the track file convert; `album-shoot --beats` wants real ones.

| `_form` | beat | bar | what happens | dBFS |
|---|---|---|---|---|
| `subject` | 0 | 1 | 1st entry: soprano, G minor, alone | −22.6 |
| `answer` | 20 | 6 | 2nd: alto, D minor | −20.1 |
| `third` | 46 | 12½ | 3rd: tenor, G minor | −17.8 |
| `pedal` | 66 | 17½ | 4th: pedal, D minor. The first time all the threads are on the loom | −16.8 |
| `episode1` | 84 | 22 | falling fifths, no pedal | −20.7 |
| `tenorFalse` | 96 | 25 | the tenor starts the subject and gives it up after a bar | |
| `subject5` | 100 | 26 | 5th: soprano, G minor, over a pedal D with a trill | −18.2 |
| `episode2` | 118 | 30½ | | −20.3 |
| `flat` | 128 | 33 | 6th: alto, B flat major | −20.6 |
| `steal` | 135 | 34¾ | the tenor takes that subject out of the alto's hands and finishes it | |
| `episode3` | 148 | 38 | | −19.8 |
| `sun` | 160 | 41 | 7th: pedal, B flat major, soprano trilling | −16.3 |
| `tune` | 175 | 44¾ | the marble's tune, gold bells: F5 B♭5 A5 F5, G5 D5 (nine beats, to 184) | −17.0 |
| `episode4` | 180 | 46 | | −20.5 |
| `quiet` | 198 | 50½ | 8th: soprano, C minor | −25.8 |
| `whisper` | 216 | 55 | the lowest point | −28.5 |
| `climb` | 228 | 58 | the tenor climbs by semitones under the soprano | −19.1 |
| `peak` | 240 | 61 | the high B flat; a snare roll from 246 | −15.9 |
| `last` | 250 | 63½ | 9th: pedal, G minor, everyone | −14.8 |
| `rit` | 264 | 67 | five beats for four | −15.8 |
| `chord` | 269 | 68 | G major, the loudest moment; harp G B D half a beat apart; the loom ticks down | −13.1 |
| `end` | 280 | | | |

Mean level (dBFS RMS) of each section of the film's own mix. The whole: integrated −16.3 LUFS, range 11.2 LU, true peak −2.8 dBFS.
The louder machine of the voice that has the subject is .7 to 5 dB over the loudest machine of any other voice, in every entry.

## For the room and the film

`song.world.threads` is the cloth: per thread `{ key, name, color, machines, notes }`, each note `[beat, midi, beats held,
1 if it belongs to the subject]`. The four voices there are Bach's own notes, with no ornaments and no doublings.
`_form.entries` = `{ n, voice, from, to, key, beat, until, false? }`; entry 5 is there twice (the tenor's false start, then
the soprano) and entry 6 twice (alto, then tenor).

The kick is the batten that beats up the cloth, the closed hat the shuttle's tick. They mark the form: the tick alone from bar 6, the first
blow with the pedal (17½), the full pattern only under the sun (41) and the last entry (63½), nothing in the quiet.

## The room: the Loom

A mill the size of a cathedral, whose vault was never built. The fugue weaves it. `src/rooms/loom.js`; its score is
`loom-score.js` (pure: cues in, functions of songTime out), its one sun and one score texture are `loom-light.js`.

- **The cloth is the score.** Pitch across (low left, high right), time along, a colour a voice, the subject edged in
  gold. It climbs at 2.2 u/s, the belt's own speed: up the wall behind the stage, over a shoulder, down the nave under the
  ribs. On the chord its rod is on the last rib. All 68 bars hang there at once. In the breath it is let go.
- **The warp is dyed with what is coming**: the notes of the next fourteen seconds or so rise through it to the fell.
- **Four shuttles**, one a voice, each at rest at its note at every onset. Every machine has a thread to the shuttle of its voice;
  the thread tightens before it plays and shivers when it does. The gold thread runs from the belt to the voice with the subject.
  Under every machine lies a carpet in its voice's dye, and its pad's valance is dyed too: the machines' own paint is not ours to change.
- **Four bobbins** hold exactly the thread their voices need, and are bare on the chord.
- **The old entries answer**: when a new one starts, the earlier subjects wake together and a bright spot runs through each, note for note with the
  new one, its light trailing behind (`relight`: two waves, so an old one dies away under the next; a false start wakes nobody). On the chord, all of them (`blaze`).
- **The building keeps time**: the loom takes a tooth on every printed beat, the wheels step, each kick sends a ripple up the cloth and
  a glint along the batten's lip, a voice's piers glow with its notes, and the glow walks down the nave. The last rib's two catches close on the rod a notch
  a beat (`latch`), shut on the chord, and open when the cloth is let go. The rod shudders; the four strokes (gold, then blue, green, crimson) run home along
  the ribs and the cloth. Nothing that turns strobes at 30 frames a second, and wheels, sky and bobbins are where the next lap finds them (tested).
- **The voice with the subject stands in front** (`uLead`): its fresh cloth, its warp and its threads are brighter and thicker than the others'. `held` caps every
  driven dye below white, so the hue survives.
- **The marble's tune is woven too**: its nine beats are gold picks right across the cloth, and a gold selvedge.
- **The sun is behind the cloth**, so the same score lies in coloured light on the floor, the machines' pads and the piers.
- **The building takes the dye**: a voice's pier, skeins and runnel take its colour when it enters.
- **The day** (`song.world.light`, each a list of `[beat, value]`): `sun`, `cloud`, `dusk`; `warm` (−1 slate, 0 noon, 1 gold), `rays` (the shafts
  under the vault), `stain` (how strongly the cloth colours the floor: up in 148–155 and at the sun), `calm` (the loom behind the belt goes dark while a
  camera is on the marbles; made from `BELT_SHOTS`, so keep that in step with the film). A cool morning, noon, slate for the
  quiet and the whisper, clear at the sun entry, gold from the last entry, dusk in the breath.

Where things are (x right, z to the audience, floor −5.5):

| | |
|---|---|
| belt | (0, −10); the marble's port (9.07, 13.45, −6.1), pad (9.07, 3.0, −7.5), dock (9.75, 12.1, −9.1), drain (4.5, −5.5, −6.5) |
| fell (where a note is woven) | y 26, z −38, x ±30; the shuttles' rails y 22.5–25, z −34 to −36.5 |
| the cloth's road | wall z −38 to y 64; quarter circle, radius 28, about (y 64, z −10); flat at y 92 to z 215 |
| piers | x ±50, z −38 + 25.31 k, to y 66; ridge of the vault y 107 |
| bobbins | pedal (−50, −25), tenor (−50.5, 1), alto (50.5, 1), soprano (50, −25) |
| spine | (−15, −70), to y 170 |
| the sun | azimuth 8.6° right of straight behind the loom, 48° up, 39° at the chord |

## The film

A shot a line in `FILM` (three lines hold two) (the track file), `filmCarry` on, written in even beats. Two rules, the same as the eye's: an entry is a
cut to its colour (the 3rd, 8th and 9th open on that voice's shuttle, the 7th on its pipes, then go to its machine), and between entries the camera goes
to see the roof grow. Every cut lies .05 beat before its beat. Almost no shot is a machine alone (the six marbles at 222 are): the loom, its thread or its carpet is there too.

| beats | what is seen |
|---|---|
| to 0 | the marble falls from its port against the morning and is thrown to its magnet; the crimson shuttle leaves the selvedge |
| 0–20 | one thread: the shuttle, the harp column under the loom, the belt very near |
| 20–46 | green: the first sight of the whole mill, the grand, two threads in the cloth, the two machines from above on their carpets |
| 46–66 | amber: its shuttle, the horns, the marimba, then the two bobbins: the amber one half given away, the blue one still full |
| 66–84 | blue: organ, pogo bass from above; the stairs |
| 84–100 | the rod goes over: the first roof. The marbles from under them. The horns' false start |
| 100–128 | the soprano takes it, the old entries light again; the crimson shuttle head on, down its own rail; the mill from its aisle; from under the new roof |
| 128–160 | the sun through the glasses, the amber shuttle takes the subject, the belt from the side, the score on the floor, the fill |
| 160–198 | the pipes, then the vault in full sun; pipes, the trill from behind the cloth, the marble's tune on its bells and in the cloth, the rod under the sky, hammers |
| 198–228 | the crimson shuttle; a cut to the bow wheel; the mill in slate, the harp; outside over the roof in cloud; six marbles very near |
| 228–250 | the amber shuttle's climb, then one rise up the cloth and back; the roll |
| 250–264 | the blue shuttle along its rail, the pipes and up with their light, the four threads square on, the belt from over its magnets |
| 264–271 | the catch closes on the rod; from 267.45 the camera stands still: home on the chord, and the light runs back down the roof |
| 271 – end | one move down with the marble, to the drain before it gets there; it drops through the floor; the cloth is let go and the sky is where it was; the drain |

- **In the count-in the picture stands still.** The film's clock holds at beat −5.03 until songTime 0 (`filmBeat` in main.js), so
  the opening camera is placed there and sees the whole fall. The entry at −9.4 is the same pose.
- **Render it to its end**: `album-shoot film --from -2.2` alone is one loop long and stops 2.2 s early (beat 278, before the fade).
  Add `--secs 151`. The camera is back on the drain from 279.3, so the short one ends on the sky: render the long one.

## Choices

- **The marble's tune** sits over the pedal's cadence into B flat at bar 44, beat 4. It needs no change to any of the
  voices, and it does not clash with them: it is a fifth line for nine beats.
- **The belt** plays each subject note for note up to its last bar and a quarter, then in quavers. Between entries it takes the
  quavers of the leading line. It leaves out a few notes more (`REST`) so that the juggle breaks no limit. The machines play
  those notes, so nothing is missing.
- **Trills.** The short ones are written out as main note, upper note, main note. The long ones start on the upper note, ease from quavers into semiquavers, swell, and
  stop on the main note (`trill`).
- **The last chord** keeps its root: the organ holds G2 G3 B3 to the end, the pogo plucks a low G again at +4 and +7, and the loom runs down in four slower and slower blows.
- **Handed over.** Three low E flats the harp could not reach and five notes below its range go to the grand; one low D in
  bar 26 goes from the marimba to a horn; three quick Cs in bar 13 go from the grand to the tongue drum. One turn of
  the tenor's trill in bar 18 is left out.
- **One hand.** Every voice shapes the subject the same way (`SHAPE`: up to its third note, back through its second bar, out along the run)
  and touches it the same way (`touch`: how much of its length a note sounds). A sequence comes back softer (22, 55) or stronger (38).
  The free voices are lifted where a machine of theirs is too soft for its line (`LIFT`).
- **Tempo.** Faster than most organists play it: at 116 the semiquavers are .129 s, about the quickest the belt can
  juggle. It is a mill.
- **Mix.** Each family sits below the marble (`mix`), and the shape of the whole is drawn after the bus (`master.gain`).
  Live playback has the mix and not that curve, so it is flatter and about 2 to 5 dB louder.

## Sources

- The notes: read from the Mutopia Project's LilyPond text of BWV 578 (Padraic Fanning, after the Bach-Gesellschaft edition,
  vol. 38, Breitkopf & Härtel 1891), https://github.com/MutopiaProject/MutopiaProject/pull/1096. That engraving is CC BY-SA 4.0;
  the notes are Bach's, and they are written out here in our own notation.
- Checked against an independent CC0 four-part MusicXML (PDMX). They disagree on eight pitches in 68 bars. In each case the
  Bach-Gesellschaft reading is kept, as it fits the harmony or the sequence.
- A check of the finished parts: every note sounds a pitch class one of the four voices has at that moment, except the trills'
  upper notes and the gold bells.
