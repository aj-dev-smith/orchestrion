# 7. The Furnace: the score

Verdi, *Dies irae* (opening chorus, *Messa da Requiem*, 1874). G minor, Allegro agitato, half note = 80,
written here as quarter = 160 in 4 (1 beat = .375 s). 276 beats, loop 107.3 s. songTime of beat b = 2.6 + .375 b.
Song: `src/album/tracks/furnace.js` (`_form` exports every section's beat). The stage, the room and the film are built (last two sections).

## Form

Bar m = beats 4m to 4m + 4. The LUFS column is from the
first version; the revisions moved single sections by up to 2 dB (integrated -15.8, see Sound).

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

`album-shoot sound`, revision 2: integrated -15.8 LUFS, true peak -2.1 dBFS, LRA 11.6. Weight came from
`master.trim` and from lowering everyone else in `mix`; the arc between sections is drawn in `master.gain`. **`master.gain`
is only in the rendered film, not in the live page.** Measured only: nobody has listened to it on speakers yet.

What revision 1 made true, and how it was measured:

- The great drum's answer (beats b+1, b+3 of HAM2, WAIL2, DIES) is the loudest low end: its strongest partial between 37 and 98 Hz is 5 to 12 dB over the chord's a beat before.
- HAMMERS: v .74 to 1 over 18 blows, a machine added at 6, 10 and 14; the gate is .36 beat, and `AIR` in `master.gain` lets the
  whole mix breathe out 2.4 dB on each half-beat up to the stentato, and climb 4.4 dB. Blow over half-beat, beats 140-155: 4 to 6.5 dB (was 1.5 to 3).
- The lead's pitch is among the two loudest on every note of a beat or more in SOLVET, BREAK and FLASH, and within 4 dB of the top in DIES.
- Revision 2: the hammers' D flat (138, 142, 146, 150) is within 1 dB of the loudest pitch; 138 to 156 climbs 5 dB; the choir's stair (10-15, 50-55) went from
  9-18 dB under the basses to 4-10, the second time louder; the A#3 under the bells is 7 to 17 dB below each bell. The film's gain shuts at 275.3: nothing over
  -69 dBFS after it. **Why it must**: the belt's next lap lands its marble on the pad (`album.note`) before the film ends, and that note was in the wav.
- FLASH is 1.3 dB over BREAK. G3 was cleared out of the chords (it masked every G minor wail).

Known: no marimba note is past its limits now (one carriage move, beat 227.75, still peaks at 413 u/s2 for 400), the pogo has 1 overrun. All are heard on time.

## For the room and the film

`song.world` (all in beats): `form`; `blows` [beat, force], the 8 hammer chords; `answers`, the great drum off the
beat; `crown` [beat, force, 'all'?], a ram stroke for every loud crash that had none; `pulse`, the drum alone (EBB to TUNE), a lift of the ball's light; `flash`, every furnace on the wall thrown open (E major); `walk` [beat, length], the 22 blows from 138 (a quarter each, the last four 1.25 beats); `falls` [beat, length]; `pour` [161, 3];
the three chromatic flights run up both stairs (in `falls1`, `falls2`); `heat` [beat, 0..1], how hot the core is.

Moments: 41 (the first off-beat answer), 96 (everything stops), 161 (the pour, the loudest bar), 196 (the lights
go out at once), 260 (the bell). `album.note` is G4.

# The world: the forging of the moon

`src/rooms/furnace.js`. A round iron forge (a wall 160 u in radius) built round one ball of metal, 66 u across, at (0, 60, -112).
The song's drums hammer it, and when it is cold it is the Moon: every crater on it was a blow. No lights: one lamp,
the ball, is worked out in every shader (`furnace-light.js`), and `mood`'s two fills follow it for the machines.

| what | played by |
|---|---|
| black shell cracks open | the four chords, beats 0 2 4 6, a quarter each |
| five steam hammers over the ball (rams 0-3 at 128, 52, 170 and 10 degrees; the Maul at 90) | `blows` go round the rams, `answers` are the Maul, `walk` marches 2 0 1 3, `crown` fills in. 82 blows |
| the ball turns between blows | solved backward: each crater of the finished face lies under its hammer when it lands; never over 3.5 rad/s (now 2.5) |
| wall of furnace mouths, a terrace a semitone | `choir`: every note of the belt, horns and organ, open as long as it is held |
| two stairs of 14 basins, a semitone a step | `falls1` (the tune), `falls2` (the voice under it); a slide on the unison runs |
| the pour: crucibles tip 63 degrees, a sheet of metal, a front that goes down 14 basins | `pour` [161, 3]: basin 0 at 161.4, basin 13 at 163.8; then a front along the sow at 33 u/s (`sowAt`), at the far end by 168.4 |
| casting beds between the band and the wall: a row of moulds poured each bar, cooling for eight | the bar line |
| the wall's mouths, a wave of light that starts behind the ball and runs round the hall | `flash`: 128 and 133 to 135 |
| basins spit as a flight goes up through them | `rise` [beat, midi] |
| a ring of light and dust off the marble's pad | `land` (-10.72) |
| runners in the sand to every machine | every coming strike has its own slug, born at the stair's foot, at the pad on the note (`slugsAt`) |
| heat, draught, embers, fog | `heat` |
| last turn, 200 to 248 | `face`: seas, then Tycho's rays, come round to us as it cools |
| six temper colours cross the ball | the six bells, `tune`: straw, bronze, purple, peacock, pale blue, silver |
| moonlight runs to the tap hole, and drains from the far end inward | LAST, 268, solved to be there with the marble; dry at the last frame |
| the tap hole: a bronze pipe with no bottom, drawn by one disc's shader; the marble's light goes down it | `exit` (274.68, `hero.beats.gone`) |
| dusk: from 200 the ball no longer lights the walls or the smoke | `uDusk`, from `heat` |

Score (pure): `furnace-score.js`, tested in `test/room-furnace.test.js`. Another song is forged by its own drums. A second
lap: the moon goes out, the ball turns back, black by the first blow.

## For the film

Poses that held up (eye, aim, fov): the hall `0,12,86 / 0,48,-60 / 46`; the ball `0,30,40 / 0,58,-112 / 28`; its
side `-20,50,-10 / 0,60,-112 / 42`; crown from below `-40,60,-50 / -8,98,-112 / 50`; from behind, over the stage
`0,70,-205 / 0,30,20 / 60`; band under the ball `-28,3,40 / 2,16,-40 / 60`; drums under the ball `22,.5,14 / 17,46,-112 / 66`;
from the right `38,10,32 / -10,8,-30 / 58`; a stair `-52,30,-28 / -62,38,-66 / 60`; tap hole `3,-1.6,17 / 4.5,-5.5,1 / 46`.

- The wall is at 160 u from (0, -62): keep z under 90 on the axis. A roof beam and crane girders cross above y 95 near z 0.
- The automatic `stage` shot looks down at the machines and cuts the ball off.
- Ball in frame from beat 200: the turn is slow (18 s) and worth one long shot. Bells at 260-267 want the ball large.
- The belt hides the lower third of the ball from low, central eyes; from x = -28 or 38 it clears.

- Hooks hang at x -70, -31, 34, 66 on z -46 and 34 (y about 34 to 50): keep them off the line to the ball.

For track 8: `solveFurnace(cues).hits` holds every crater (`p` a unit vector on the ball, `r` radians, `sea`, `rays`);
`FACE` is its final attitude, `SUN` its place. The last frame is a full moon lit from the upper left.

# The film

`FILM` in the track file, `filmCarry: true`: 52 shots, every one a move, beats -14 to 279.3.

| beats | shots |
|---|---|
| -14 .. 0 | steep up from under the pad: port, moon-pale skylight, the marble's fall and its ring; the black shell close |
| 0 .. 16 | one long pull back while four blows open the ball a quarter each; the belt from its right side, then its left |
| 16 .. 39.5 | the band under the ball; the left stair corner to corner under the whole sun; staircase; the slide over the casting beds |
| 39.5 .. 48 | HAM2, a cut a chord: crown and Maul, kit, guitar with ram 2 and the Maul over it, the ball |
| 48 .. 104 | horns; the Maul from the front, its face and the contact in frame; theremin, marimba, the slide coming at the lens, wheel, horns, one still wide for the SWELL |
| 104 .. 135.5 | guitar; the left ram (108) and the upper left (112) at contact; organ; one crane up both stairs with the flights into the FLASH; the ball against the white wall |
| 135.5 .. 161.5 | kit; on the axis while four rams go round like a clock; behind ram 1; side on to ram 2; right pair from the front; left pair; horns; the stentato pulls back 76 u |
| 161.5 .. 190 | under one crucible, then the hall as both fronts come down; metal to every pad; six beats on the Maul; bass from its open side, belt |
| 190 .. 252 | the lights go out inside one take (196); the turn from the front (210), raking over the craters (222), along the marimba's bars, over the limb (240), the dead hook against the moon (246) |
| 252 .. 268 | the drum under the cold ball; hall wide for straw and bronze, chimes and wheel for purple and peacock, then the moon to silver |
| 268 .. 279.3 | one take: last note, magnet, the drop, over the ring and straight down the pipe after the marble |

- **main.js holds the picture of songTime 0 (beat -6.93) through the count-in** (`filmBeat` clamps t < 0), so the marble's fall is seen from one fixed
  pose; it was chosen to hold port, pad and magnet. Were the clamp lifted, the shot already moves from beat -14.
- **A film from -2.2 needs `--secs 109.5`**: without it `shootFilm` stops 2.2 s early, before the drain.
- The room borrows the house's two directional lights while it is drawn (`lend` in furnace.js: the key shines from the ball) and gives
  them back in the ball's `onAfterRender`. Anything drawn by a different renderer path must keep that callback.
