# 5 · Maple Leaf Rag — `src/album/tracks/maple-leaf.js` · room `nightstreet`

Scott Joplin, *Maple Leaf Rag* (John Stark & Son, 1899). Public domain. The text was read from the Mutopia Project's
public-domain LilyPond engraving of the 1899 print (piece 23, typeset by Chris Sawer), bar by bar with a small parser, and
looked over against a second encoding of the same edition. The staves in the file (`TOP`, `LOW`) are Joplin's notes in Joplin's spelling;
everything else is our orchestration. No recording and nobody's arrangement was used.

2/4, a beat = a quarter, ♩ = 96 (the 1899 print says "Tempo di marcia"; "not fast" is his marking on later rags), a bar = 2 beats = 1.25 s. 178 beats, 111.25 s of music, loop 115.05 s.
songTime of beat b = 2.6 + .625 b. Straight sixteenths; a tied sixteenth is the accent (`place`, with `phrase` shaping each four bars).

## Form (all of these are in `_form`)

| beat | name | bars | what |
|---|---|---|---|
| 0 | `INTRO` | 4 | ours: rain (kalimba), a train far off (floor tom), two strokes of the clock (0, 2), bass at 2, grand's off-beats at 4.5; the belt climbs the chord a bar at a time |
| 8 | `A` | 16 | grand + belt nearly alone, mp |
| 16 | | | his F flat / E flat jolts, first horns |
| 20 | `CL1` | 2 | THE CLIMB, p to f: Ab Cb Ab, bass and grand 20–21, marimba 21.25–22, STAIRCASE 22.25–24. The lead is silent from its strike at 19.25 until 24 |
| 24 | `TUTTI` | 8 | the band: four repeated chords (24, 24.5, 25, 25.5), again an octave lower at 32 |
| 40 | `B` | 8 | "stacc.": marimba has the figuration, the belt only its top notes (Eb D Db C Bb …). Banjo in, grand out |
| 56 | `B9` | 8 | belt takes the figuration back, trombone below; 62–64 four falling octaves, everybody; 64 belt alone with toms |
| 72 | `A2` | 8 | THE QUIET PLACE. No kit, no brass, rain; **the marble's tune on the tubular bells, 72–80** |
| 84 | `CL2` | 2 | the climb again, bigger |
| 88 | `BACK` | 4 | his bars 13–16 |
| 96 | `C` | 8 | trio, D flat: marimba rolls, trombone tune, ride cymbal; belt in two voices |
| 112 | `C9` | 8 | brass on the ties, B flat 7, E flat minor; 120–122 stop-time on a G diminished |
| 128 | `D` | 8 | A flat, tutti; one clock stroke |
| 144 | `D9` | 7 | |
| 158 | `STOP` | 1 | everybody on three octave E flats (158.5, 159, 159.5), bass walking under |
| 160 | `D2` | 7 | THE PEAK: D's last 8 bars again, staircase obbligato, claps on the off-beats |
| 174 | | 1 | A flat, E flat 7 (174.5) |
| 175 | `LAST` | | the last chord. Lead holds A flat 5 to 178 (1.9 s): the marble leaves |
| 177 | | | one stroke of the clock, rain |

## Choices
- **Abridged** without losing a strain: his A 9–12 and 13–16 are the same four bars an octave apart, so the returning A is 1–8 + 13–16. No strain is
  repeated except D's second half. The original has no introduction; the four bars are ours.
- **The marble's tune** (Eb 1½ Ab ½ G 1 Eb 1 | F 3 C 1) fits Joplin's own harmony at 72: I, V7, I (F is the sixth), V7 (F the ninth, C the thirteenth), and C
  falls to the C flat of his next bar. One change to him: the passing A natural octave at 73.5 is left out there.
- **The stride is split**: an octave's lower note is the string bass, its upper note the grand; the chords are the grand's and the banjo's. The grand is
  limited to 20 strings and 384 notes, the horns to 12 pitches and 320 notes: the part is at 20 / 377 and 12 / 297. Adding any note to either will silently drop another.
- The horns' `Fm` at the tie in D (130.75 …) is Joplin's C and F over the middle of the bar, voiced so that no D flat rubs against the C.
- **D, D9, D2 are three choruses**, not one three times: no marimba roll at 128, the full figure at D9, off-beat dyads and the staircase's call and answer at D2.
- The kit's brushes breathe over four bars; ride only on 0, .5, .75 so the trio skips without shuffling.
- The staircase only runs down or hops a little (7 marbles, 14 pitches at most): it uses 12 pitches, 49 notes, none dropped. A rising run or C7 loses notes.
- Clashes that stay are his: E flat over F flat (16–20, 80–84), A natural under A flat (135.5), C over the G diminished (121).
- The belt's velocity goes through `forGain`, so `LEVEL` (one hairpin for the whole band) means the same for the belt and the machines. Who leads is a second table by beat
  (`LEAD` / `UNDER`): the tune is in front in A, the quiet place and D / D2; `LAST` goes round `forGain`. `song.mix` is clamped to 0..1 in main.js, so a mix above 1 does nothing.
- The solver reports 1 hard-limit decision on the lead; `auditJuggler` finds no contact, limit or lateness problem in the finished plan.

## For the room and the film: `world`
`strains`, `train` [beat, length], `climb`, `clock` [beat, note], `rain` [beat, amount], `windows` (= `LEVEL`), `stops` (every tutti hit),
`harmony` [beat, chord] by eighths,
`words` [three beats] (the club's name), `pane` [beat, 0..1] (how much window light a high view wants), `marble` {port, pad, drain} (places from `album-shoot info`; pad and drain carry their beats),
`bands` [beat, height 0..1] (B's falling octaves as rows of windows), `blink` [from, to, floor] (the street goes dark between hits). Machines on stage: belt (2 voices), dulcimer, bass, strum, horns, marimba, staircase, bells, kalimba, drums.

## The room: `nightstreet` (Maple Leaf Street)
A wet street after midnight. The city above the water plays the right hand (a note is a row of warm windows, pitch is height); its reflection plays the
left hand (bass: the left wall, gas green; chord: the right wall, rose). The same windows, two hands. They disagree until `STOP`, step together on its four hits, and are one city from `D2`.
- Pure score: `src/rooms/nightstreet-score.js`. `world.hands`, `agreeOn`, `last`, `end`, `tune`, `awake` feed it, beside the fields above.
- The train on the viaduct: a car a beat. The leaf: one neon tube a strain (8, 40, 72, 96, 128, 160); under it the club's name, a word at a time: MAPLE 24, LEAF 96, CLUB 160 with the stem. The clock tower: the marble's six notes light six windows.
  The crossing is a keyboard of 88 keys, both hands on it. After the last chord the street floods to one mirror.
- At a stop the whole street goes to a tenth between two hits (`dim`). A climb lights the wall a rung at a time and holds until the band is in (`climb`). A drop off the viaduct is a left-hand note (`drip`).
- The train's own light is dark at the moment two trains are equally near, so it never jumps (tested).
- The machines stand on brownstone, iron and planks with an amber gas-pipe edge (`footMaterial`, `streetStyle`) in a pool of gaslight that answers their strikes, stronger from `TUTTI`.
- **`nightstreet-dress.js`**: machines come lit for a blue studio. While this room is the one on show they mirror this street (one 256 px cube, drawn once), the page's own two directional
  lights stand at the kerb, blue steel and white trim become brown and gas amber, and the stage goes dark with the town at a stop. All of it is put back when the group's `visible` goes false or on dispose (tested).
  Values only: no lamp and no shader program is added; what an instrument animates (`emissiveIntensity`) is not touched.
- **`nightstreet-people.js`**: the paper people. A couple in the eight poses of a cakewalk, one per half beat, the kick on the off-beat; neighbours who are not dancing; who rides the train.
- A wheel on the rail joint throws a blue-white spark on the beat and a sixteenth later (`axle`), and the car dips. The marble leaves a gold ring on the water at both ends (`mark`).
- The flood comes out of the marble's drain and reaches the kerbs in 1.2 s (`front`). A brass gutter carries the marble's port under the railway from the spine (`gutter`).
- The mirror pass skips still parts under .42 u (`restage`): calls at beat 10 1549 to 1361, at 160.5 1699 to 1455.
- Where: water y -5.5; walls x +-46 (kerb 39.5); crossing street z -40..-67; viaduct deck y 22.5; leaf (0, 46, -58.5); clock (35, 63, -150); keyboard z 45.6..56.6.
- The marble, with this `stage`: port (.79, 13.45, -3.63), pad (.79, 3.01, -5.03), drain (1.5, -5.5, -4.03).

## The film (`FILM` in the track file; `filmCarry: true`)
One cut per phrase or half phrase, a move in all but the opening hold. In beats:
- **−9** under the port: the marble falls out of its gutter to pad and magnet, then a pull back to the whole street and the first train · **4** along the grand's keys and hammer balls, PIANOS & ORGANS behind · **8** the two cities at the waterline (the picture's thesis) · **16** belt · **20** the climb: marimba and the wall · **22.25** staircase · **24** the band from high right, MAPLE comes on · **28** kit · **32** horns · **36** bass · **40** the train head-on · **44** along the marimba's bars · **48, 52** banjo, belt · **56** horns to the leaf
- **62** the facade's four octaves, a row a hit · **64** toms · **68** the crossing played as a keyboard · **72** tubular bells · **73.45** the clock tower's six windows · **80** kalimba · **84** up the wall to the roofs · **88, 92** horns, bass · **96** train, spark and LEAF
- **103** Cornet Theatre · **107** two mallets, close · **112** ride and kit · **116** the couple in the window between a cat and a pianist · **120** stop-time seen in the street, past the grand · **122** belt · **128** over the grand from the roofs · **132** banjo · **136** horns · **140** up the belt to the leaf · **144** kit · **148** the crossing from the bass end · **152** low, leaf and belt together · **155** the bass balls, close, no water in sight
- **158, 158.5, 159, 159.5** the four stop hits: each a step back at the waterline, dark between · **160** cut up over the belt: the stem and CLUB are struck, the two cities agree · **165** up the staircase to the Cornet Theatre · **168** the other couple · **170** kit and belt · **172** down from over the band · **175** the flood runs out of the drain, then down with the marble, past the pad's pole, to the gold ring.

Things to know:
- **Render it with `--secs 117.25`.** The marble is released at beat 176.63 and gone at 179.01. `album-shoot film` and `sound` without `--secs` take P seconds from −2.2 s and stop at beat 176.4, before the way out.
- The camera's clock stands still before songTime 0 (`filmBeat` in main.js): the pose at beat −4.16 is what is seen all the while the marble falls, so that pose holds port, pad and magnet in one frame.
- `master.fade` is the PICTURE's fade to black at P: .35 s, so that the drain is seen (1.4 s hid it).
- `nightstreet-footing.js` has a `flush` hook for the belt: its kerb stops short of the drain, which it used to cut in two.
- **Shader rules this film found, frame by frame.** (1) A wall seen dead edge-on gave one NaN pixel, and the bloom made a black square of it: the world position is a `centroid` varying and every colour goes through `sane()`. (2) Never `pow(x, 2.)` with an x that can be negative (undefined in GLSL; it blanked every shop front as soon as the compiler took it at its word): use `sq()`.
- The belt's machine is replaced when its plan arrives from the workers, and nothing tells the room: `makeDress` compares who is on stage every frame and dresses the newcomer (it stayed blue before).
- Mirror and picture together: 1260–1510 draw calls in the wide shots, 176 at the dancers (1280 × 720).
- Sound of the whole take at 117.25 s: −16.3 LUFS, −1.4 dBTP, LRA 7.8. By 16 beats from 0: −22.8 −17.9 −16.5 −16.6 −18.1 −19.0 −17.7 −16.6 −15.3 −15.0 −13.3. Measured, not listened to.
- A stray G sharp pluck at 177.65 is `src/album/hero.js`: the next lap's pad strike fires while this lap's marble is still on its way out.
