# 4 · Little Fugue in G minor (`little-fugue`, room `loom`)

J. S. Bach, BWV 578, c. 1703–07 (public domain). All 68 bars and all four voices, uncut. 4/4 at 116, 280 beats,
a loop of 148.6 s. (The plan said 2:15. The extra bars are his; a cut would have cost an entry or an episode.)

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

Bars are Bach's, 1-based. beat = (bar − 1) · 4 up to bar 67; bar 67 is five beats long (the ritardando), so the chord is
at 269. Everything here is in `_form` (also `song.world.form`), with `bars` (68 bar lines) and `entries`.

| `_form` | beat | bar | what happens | LUFS |
|---|---|---|---|---|
| `subject` | 0 | 1 | 1st entry: soprano, G minor, alone | −19.0 |
| `answer` | 20 | 6 | 2nd: alto, D minor | −18.4 |
| `third` | 46 | 12½ | 3rd: tenor, G minor | −16.8 |
| `pedal` | 66 | 17½ | 4th: pedal, D minor. The first time all the threads are on the loom | −15.4 |
| `episode1` | 84 | 22 | falling fifths, no pedal | −19.0 |
| `tenorFalse` | 96 | 25 | the tenor starts the subject and gives it up after a bar | |
| `subject5` | 100 | 26 | 5th: soprano, G minor, over a pedal D with a trill | −15.9 |
| `episode2` | 118 | 30½ | | −18.7 |
| `flat` | 128 | 33 | 6th: alto, B flat major | −18.1 |
| `steal` | 135 | 34¾ | the tenor takes that subject out of the alto's hands and finishes it | |
| `episode3` | 148 | 38 | | −17.6 |
| `sun` | 160 | 41 | 7th: pedal, B flat major, soprano trilling | −14.8 |
| `tune` | 175 | 44¾ | the marble's tune, gold bells: F5 B♭5 A5 F5, G5 D5 (nine beats, to 184) | −13.8 |
| `episode4` | 180 | 46 | | −17.2 |
| `quiet` | 198 | 50½ | 8th: soprano, C minor | −19.7 |
| `whisper` | 216 | 55 | the lowest point | −24.5 |
| `climb` | 228 | 58 | the tenor climbs by semitones under the soprano | −17.4 |
| `peak` | 240 | 61 | the high B flat; a snare roll from 246 | −14.8 |
| `last` | 250 | 63½ | 9th: pedal, G minor, everyone | −12.2 |
| `rit` | 264 | 67 | five beats for four | −12.1 |
| `chord` | 269 | 68 | G major; harp G B D at 269.5, 270, 270.5; the loom ticks down (273–277.4) | −11.7 |
| `end` | 280 | | | |

Measured from the film's own mix: integrated −16.3 LUFS, range 9.5 LU, true peak −2.3 dBFS.

## For the room and the film

`song.world.threads` is the cloth: per thread `{ key, name, color, machines, notes }`, each note `[beat, midi, beats held,
1 if it belongs to the subject]`. The four voices there are Bach's own notes, with no ornaments and no doublings.
`_form.entries` = `{ n, voice, from, to, key, beat, until, false? }`; entry 5 is there twice (the tenor's false start, then
the soprano) and entry 6 twice (alto, then tenor).

The kick is the batten that beats up the cloth, the closed hat the shuttle's tick.

## The room: the Loom

A mill the size of a cathedral, whose vault was never built. The fugue weaves it. `src/rooms/loom.js`; its score is
`loom-score.js` (pure: cues in, functions of songTime out), its one sun and one score texture are `loom-light.js`.

- **The cloth is the score.** Pitch across (low left, high right), time along, a colour a voice, the subject edged in
  gold. It climbs at 2.2 u/s, the belt's own speed: up the wall behind the stage, over a shoulder, down the nave under the
  ribs. On the chord its rod is on the last rib. All 68 bars hang there at once. In the breath it is let go.
- **The warp is dyed with what is coming**: the notes of the next fourteen seconds or so rise through it to the fell.
- **Four shuttles**, one a voice, each at rest at its note at every onset. Every machine has a thread to the shuttle of its voice;
  the thread tightens before it plays and shivers when it does. The gold thread runs from the belt to the voice with the subject.
- **Four bobbins** hold exactly the thread their voices need, and are bare on the chord.
- **The old entries answer**: when a new one starts, the earlier subjects light up again, note for note. On the chord, all of them.
- **The sun is behind the cloth**, so the same score lies in coloured light on the floor, the machines' pads and the piers.
- **The building takes the dye**: a voice's pier, skeins and runnel take its colour when it enters.
- **The day** (`song.world.light`): `sun`, `cloud`, `dusk` as `[beat, value]`. Overcast for the quiet and the whisper, clear at
  the sun entry and at the chord, dusk in the breath.

Where things are (x right, z to the audience, floor −5.5):

| | |
|---|---|
| belt | (0, −10); the marble's port (9.07, 13.45, −6.1), pad (9.07, 3.0, −7.5), dock (9.75, 12.1, −9.1), drain (4.5, −5.5, −6.5) |
| fell (where a note is woven) | y 26, z −38, x ±30; the shuttles' rails y 22.5–25, z −34 to −36.5 |
| the cloth's road | wall z −38 to y 64; quarter circle, radius 28, about (y 64, z −10); flat at y 92 to z 215 |
| piers | x ±50, z −38 + 25.28 k, to y 66; ridge of the vault y 107 |
| bobbins | pedal (−50, −25), tenor (−50.5, 1), alto (50.5, 1), soprano (50, −25) |
| spine | (−15, −70), to y 170 |
| the sun | azimuth 8.6° right of straight behind the loom, 48° up, 39° at the chord |

## The film

47 shots, one a line in `FILM` (the track file), `filmCarry` on. Two rules, the same as the eye's: an entry is a cut to its
colour, and between entries the camera goes to see the roof grow. Every cut lies .05 beat before its beat.

| beats | what is seen |
|---|---|
| to 0 | one shot: the marble falls from its port, lands, is thrown to its magnet; the camera goes on up to the loom as the first shuttle slides to its note |
| 0–20 | one thread: the crimson shuttle, the harp column, the belt |
| 20–46 | green: the first sight of the whole mill, the grand, two threads in the cloth, the two machines talking |
| 46–66 | amber: horns, marimba, then along the rails until the blue shuttle starts |
| 66–84 | blue: organ, pogo bass; the stairs |
| 84–100 | the rod goes over: the first roof. The gold marble. The horns' false start |
| 100–128 | the soprano takes it, the old entries light again; mallets, kalimba; from under the new roof |
| 128–160 | the sun through the glasses, the amber shuttle takes the subject, the belt, the score on the floor, the fill |
| 160–198 | the vault in full sun, pipes, trill, the marble's tune on both sets of bells, the rod under the sky, hammers |
| 198–228 | the bow wheel, the bass, the harp; outside over the roof in cloud; six marbles very near |
| 228–250 | the tenor's climb, then one rise up the cloth and back; the roll |
| 250–269 | the pedal from the floor, four shuttles, the belt, the rod on the last rib |
| 269 – end | the whole roof; the magnet lets go, the marble drops through the floor, the cloth and the day are let go |

- **In the count-in the picture stands still.** The film's clock holds at beat −5.03 until songTime 0 (`filmBeat` in main.js), so
  the opening camera is placed there and sees the whole fall. The entry at −9.4 is the same pose.
- **Render it to its end**: `album-shoot film --from -2.2` alone is one loop long and stops 2.2 s early (beat 278, before the fade).
  Add `--secs 151`. The camera is already above the drain at 277.6, so both ends work.

## Choices

- **The marble's tune** sits over the pedal's cadence into B flat at bar 44, beat 4. It needs no change to any of the
  voices, and it does not clash with them: it is a fifth line for nine beats.
- **The belt** plays each subject note for note up to its last bar and a quarter, then in quavers. Between entries it takes the
  quavers of the leading line. It leaves out a few notes more (`REST`) so that the juggle breaks no limit. The machines play
  those notes, so nothing is missing.
- **Trills.** The short ones are written out as main note, upper note, main note. The long ones alternate in semiquavers.
- **Handed over.** Three low E flats the harp could not reach and five notes below its range go to the grand; one low D in
  bar 26 goes from the marimba to a horn; three quick Cs in bar 13 go from the grand to the tongue drum. One turn of
  the tenor's trill in bar 18 is left out.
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
