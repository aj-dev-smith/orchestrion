# 7. The Furnace: the score

Verdi, *Dies irae* (opening chorus, *Messa da Requiem*, 1874). G minor, Allegro agitato, half note = 80,
written here as quarter = 160 in 4 (1 beat = .375 s). 276 beats, loop 107.3 s. songTime of beat b = 2.6 + .375 b.
Song: `src/album/tracks/furnace.js` (`_form` exports every section's beat). `film: []` and the stage are open.

## Form

Bar m = beats 4m to 4m + 4. LUFS = measured over the section in the finished mix, just before the last small
change (which only lowered the belt and the master in TUNE and LAST).

| section | beat | bars | Verdi | what happens | LUFS |
|---|---|---|---|---|---|
| HAM1 | 0 | 0-1 | 1-2 | four G minor blows on 0 2 4 6, silence between | -15.6 |
| IRAE1 | 8 | 2-3 | 3-4 | the chorus climbs a stair Eb E F F#, the strings rain down against it | -15.4 |
| WAIL1 | 16 | 4-7 | 5-8 | the chromatic wail falls from a held G; drum on 2 and 4 | -17.5 |
| FALL1 | 32 | 8-9 | 9-10 | one unison run, G6 to the bottom | -17.4 |
| HAM2 | 40 | 10-11 | 11-12 | the blows again; the great drum answers each one a beat late | -14.2 |
| IRAE2 | 48 | 12-13 | 13-14 | the stair, louder, chinas | -13.7 |
| WAIL2 | 56 | 14-17 | 15-18 | the wail, guitar chugging, drum and tom off the beat | -15.6 |
| FALL2 | 72 | 18-19 | 19-20 | the run again | -16.2 |
| SOLVET | 80 | 20-23 | 21-24 | "Solvet saeclum", D minor, brass and arpeggios, to A major | -16.4 |
| SWELL | 96 | 24-25 | 29-30 | the floor drops out: two notes a tone apart, a stair in the basses, a drum far down | -21.5 |
| BREAK | 104 | 26-31 | 31-36 | blow and answer, then a chromatic flight up; C minor, Bb minor, G# minor | -15.8 |
| FLASH | 128 | 32-33 | 37-38 | E major, a white wall | -15.9 |
| HAMMERS | 136 | 34-38 | 39-43 | every quarter a blow (chords on B C Db C) | -13.0 |
| STENT | 156 | 39 | 44 | four blows of 1.25 beats: a 5-beat bar | -12.7 |
| FLARE | 161 | 40 | 45 | G major, a run up two octaves: the crucible tips (3-beat bar) | -11.7 |
| DIES | 164 | 41-48 | 46-53 | the wail over the pedal, everybody | -13.3 |
| EBB | 196 | 49-56 | 54-61 | the same bars an octave down, no guitar, no snare | -21.8 |
| EMBERS | 228 | 57-62 | 62-65, 72-73 | whispers round G, C, F, Bb | -24.1 |
| QUANTUS | 252 | 63-64 | 74-75 | "Quantus tremor": Bb on one note | -24.3 |
| TUNE | 260 | 65-66 | ours | the marble's tune, bells | -20.7 |
| LAST | 268 | 67-68 | ours | Db major; the lead's last note is F5, 8 beats (3 s) | -23.2 |
| END | 276 | | | | |

## Source and cuts

Followed bar by bar in the 1895 Schirmer vocal score (plate 10447, public domain scan, archive.org item
`requiemcomposedi00verd`, printed pages 19-28). The orchestration is ours, from the composition: no
recording, no MIDI file and no modern arrangement was used.

- Cut: his 25-28 (an exact repeat of 21-24) and 66-71 (two more links of the embers' sequence).
- The *stentato* bar is five beats and the next one three, so the beat grid never moves.
- Ours, not his: guitar, kit, the bells except where they double a blow, bars 65-68.
- The great drum on the off-beats is his idea. We hold it back in HAM1 so its first answer, beat 41, is news.

## The marble's tune

Beats 260-268, chimes, B flat minor: F4 A#4 A4 F4 | F#4 C#4 = 5 1' 7 5 | 6 3, lengths 1.5 .5 1 1 | 3 1, over
i and VI (choir and bowls). The belt drops an octave there so nothing sits beside the bell. It then settles on
D flat major, the key of track 8.

## Casting

- **Belt**: lead = the chorus's top line; alto = inner chorus; bass = the basses' own stair. No sustained runs:
  the .094 s notes are single pickups ("Di-**es** i-**rae**").
- **Riff, pogo, bass**: Verdi's bass line, which already is a riff. **Horns**: his brass. **Organ**: strings' harmony and the choir.
- **Marimba, staircase, dulcimer**: the violins' sixteenths, shared. At full speed the marimba takes every other note.
- **Theremin**: the wail (16, 56) and "Dies irae" (164). **Chimes**: the anvil, then the tune.
- **Bow wheel**: inner voices. **Bowls**: the last two chords only.

## Sound

`album-shoot sound`: integrated -15.9 LUFS, true peak -2.0 dBFS, LRA 11.6. The guitar was already at full
gain, so weight came from raising `master.trim` and lowering everyone else in `mix`; the arc between sections is
drawn in `master.gain`. Alone, in DIES: kit -19.7, belt -20.4, organ -23.6, guitar -23.9, horns -26.4.
In TUNE: chimes -26.0, belt -27.7. Measured only: nobody has listened to it on speakers yet.

Known: the marimba solver plays 23 of 655 notes past its carriage limits, the pogo has 1 overrun. All are heard on time.

## For the room and the film

`song.world` (all in beats): `form`; `blows` [beat, force], the 8 hammer chords; `answers`, the great drum off the
beat; `walk` [beat, length], the 22 blows from 138 (a quarter each, the last four 1.25 beats); `falls` [beat, length]; `pour` [161, 3];
`sparks`, the three chromatic flights; `heat` [beat, 0..1], how hot the core is.

Moments: 41 (the first off-beat answer), 96 (everything stops), 161 (the pour, the loudest bar), 196 (the lights
go out at once), 260 (the bell). `album.note` is G4.
