# 10. HOME (original finale, D major, 4/4, 120 bpm, 276 beats, 141.8 s loop)

Score: `src/album/tracks/home.js`. Section beats: `_form` (same file). Bar = 4 beats = 2 s; a half note is one second.

## The idea
The marble's tune, all eight bars of track 1's version, told alone, as a chorale, in a groove, then in eight disguises, then by everybody.
It moves in its odd bars and holds in its even ones, so a guest can always speak in the held bar.

Two debts to track 1 are paid. Its great statement climbs D F | E G over B flat and C and never gets its D chord with F# on top:
here the same climb (beat 244) lands on F#6 at **beat 252**. Its last statement of the tune stops on B: here the F# comes at beat 7.
The album ends on a tick and one A, which is the first sound of track 1.

Keys fall by thirds, D Bm G Em (the bottom, the sea), then climb by thirds, Gm Bb D.

## Form
| beat | bar | name | key | what happens | the tune is |
|---|---|---|---|---|---|
| 0 | 0 | ALONE | D | belt and tick | alone, bars 1–4 |
| 16 | 4 | CHORALE | D | light organ (choir), organ bass; bow wheel from 24; horns, bass, handbells, music box from 32 | soprano, whole |
| 48 | 12 | ARAB | D | Debussy's two opening bars on the harp column; his first theme on the kalimba (56); kit enters softly | belt, bars 1–4, over his own chords G F#m Em D |
| 64 | 16 | BEE | D | the bee on marimba and staircase; horns stab; fill at 78 | belt and handbells, bars 5–8 |
| 80 | 20 | FUGUE | Bm | subject: alto belt + grand; answer 88: organ + harp; subject 96: organ pedals + bass | belt, in minor (84 Bm, 92 F#m, 100 Bm) |
| 104 | 26 | RAG | G | Maple Leaf bars 1–4 (104), 9–12 (112) on the grand; stop at 119, choked crash | belt, first two bars, on his I V7 I V7 |
| 120 | 30 | SEA | Em | glass harp: Aquarium; falling arpeggios kalimba → harp; tick alone | belt, from 128, half speed |
| 144 | 36 | FORGE | Gm | blows at 144, 145.5, 147, 148.5; run 150; falling chorus and offbeat bass drum from 152 | bass, riff forge, horns, pedals (152) |
| 160 | 40 | MOON | Bb | Clair de lune bars 1–4 on the grand; no tick, no kit | theremin and belt, four times as slow |
| 184 | 46 | HYMN | D | Jupiter's hymn, first half (pickup at 182): theremin, horns, belt; snare roll and runs to 208 | alto belt and handbells, from 202 |
| 208 | 52 | HOME | D | everyone; hymn second half (pickup 210) on horns and theremin | belt in octaves, handbells, whole |
| 240 | 60 | CODA | D | rag figure under the head of the tune | everyone |
| 244 | 61 | CLIMB | Bb, C | track 1's climb | alto belt, its four notes on Bb and on C |
| 252 | 63 | EMPTY | D | **the F# chord**, ringing; 256 Debussy's four chords again, choir, bow wheel, harp; 264 belt and music box; ticks | belt, bars 1–2 then A D C# … |
| 272 | 68 | LAST | D | one tick, one A4 | its first note |

Guests in HOME's held bars: 212 the bee over the fugue subject (grand), 220 the bee with Debussy (kalimba), 228 the bee, 236 the rag (grand + marimba).

## Where the notes come from
- Arabesque 1, Clair de lune, Maple Leaf Rag: read bar by bar in Mutopia's public-domain engravings (pieces 1777, 1778, 23), transposed.
- Aquarium: the flute line's first eight bars, read from the incipit on flutetunes.com. Its harmony here is mine.
- Bee, BWV 578 subject, Thaxted: from memory, not checked against a score. Verdi: the gesture (four tonic blows, falling chromatic chorus, offbeat drum), not a transcription.
- Everything else is original. No arrangement was copied.

## Choices worth knowing
- Debussy's first theme is on the kalimba because the harp column's fingers cannot reach those leaps in time.
  The harp still thins 18 of 284 notes; the kalimba doubles the two that matter (the tops of the Arabesque bars).
- The staircase drops 7 of 115 notes in the fast doublings; the marimba always has the line.
- FORGE to MOON: the tune's "6 3" in G minor is Eb, Bb. MOON to HYMN: his last third F A becomes F# A at 182.
- Riff forge is silent until 144, so the hammers are a new sound.

## Sound (album-shoot sound, whole film mix)
Integrated -16.0 LUFS, true peak -2.0 dBFS, LRA 10.1. Short-term, averaged over 16 beats: ALONE -24, CHORALE -21 to -18, BEE -16, SEA -20, FORGE -14,
MOON -20, HYMN -20 to -17, HOME -13 to -12, EMPTY -20, end -30. The mix was set from solo renders of every machine by section;
these are renders and meters, nobody has listened to it yet. With the cameras in: -16.0 LUFS, -2.5 dBFS, LRA 10.8.
`master.gain` shuts at 275.3, because the next lap's marble strikes its pad (a D) at 275.56, inside the film.

## The world (room `clocktower`, src/rooms/clocktower-home*.js; tests in test/room-clocktower-home.test.js)
The idea: track 1's clock was wound; what winds it are the eight worlds. They are eight glass marbles (radius 12) on toothed brass racks,
hung from a crown gear (144 teeth, centre 0, 4 at y 104) that a 56-tooth pinion on the spine turns. Asleep they are eight identical pearls at y 85.
- **Remembering (48-208).** On each world's downbeat the crown has moved on an eighth and that marble has come down to THE STATION, (0, 41, -35), in front
  of the dial's hub; its glass clears from the foot up. The one before it stands an eighth to the right, (29, ~38-44, -23), and so on round.
  Arrivals: arabesque 48, bumblebee 64, little fugue 80, maple leaf 104, aquarium 120, furnace 144, clair de lune 160 (hangs lower, y 32.5), jupiter 184.
- **Who moves what.** `world.home.worlds[k].notes` (beat, midi, velocity, voice) is computed from the parts that quote that world. Blossoms open and stay
  open; a chromatic path of cells lights and the bee flies it; each pick weaves the notes themselves (subject blue, answer orange, pedals red, marble green);
  windows come on under the neon leaf; eight jellyfish; five hammers land on the beat; fireflies and rings on the water; Jupiter's bands turn.
- **Eclipse (152-188).** The moon crosses the sun, total 162-181: night, stars, corona through the open rose just over the clair de lune marble. Day returns with the hymn.
- **HOME (208).** From 201 to 208 the three other walls lie back like petals (60 degrees), the light goes to noon, all eight marbles go round the
  orchestra once in under half a turn (to 252). Both hands reach XII on the great chord, 252, and their shadow falls down the aisle.
- **Emptying (256-272).** A tick, a world: jupiter first, arabesque last, each goes up and turns to pearl; an hour back a tick; walls close by 271;
  sun down by about 262, before dawn by 271. Hands end at 5:31, where track 1 starts: same light, same pearls.
### Cameras that work (eye, aim, fov)
- The room, from the aisle: `0,14,50 > 0,38,-60, 62`. Every world at its station: `3,33,-2 > 0,41,-35, 40` (fills the frame); eclipse: the aisle shot, 163-181.
- HOME from outside: `34,40,104 > -2,33,-12, 54` (the poster, 246-252), `46,46,118 > 0,30,-8, 52` (also right for the emptying), `-40,30,96 > 4,34,-16, 52`.
  Eyes outside |x| or z about 90 are INSIDE a wall before 203 and after 266.
- HOME from the terrace edge, marbles overhead: `-30,16,70 > 2,34,-20, 60`. The noon shadow: `--cam stage`, 236-254.
- The loop: `-10,4.2,2.6 > -8.7,7.2,-6, 66` at 272-276 is track 1's first shot, pearls out of frame.

## The film (`FILM` in the track file; format and helpers as in track 1)
Every beat from -10.5 to the end, cut on the phrases, always moving.
- **In** (one take): port, marble, pad in one still frame (the player holds beat -5.2 while songTime is below 0), then up to the eight pearls.
- **CHORALE** meets the machines one by one as they enter; 43-48 tilts down with the first marble as it leaves the vault.
- **A world, then who plays it.** Each quoted world opens its section filling the frame, each from its own side (bee and cloth start inside the glass and pull out,
  the street is climbed from awnings to neon leaf), then its machines. 61, 100 and 116 are the wide pictures that show the next one coming.
- **FORGE** is cut on the blows: 144, 145.5, 147, 148.5. **MOON** opens with one take of twelve beats (156-168) as the sun goes; 174 has corona and moonpool side by side.
- **HOME**: 201-208 looks out from the stage while two dials lie down; 208 cuts outside and flies back until the whole flower stands on the cloud. 234 is the shadow clock from above.
- **EMPTY**: 252 is the one square, almost still picture: both hands on XII, their shadow coming down the aisle at us. Then outside (258), and inside again (264) for the last three worlds.
- **Out** (one take, 268 to the end): last tick, last note, and down with the marble into the drain. It is filmed from the left so that the pad, where the next lap's marble lands, stays out of frame.
