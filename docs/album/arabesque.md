# 2 · Arabesque: The Sky Garden

Claude Debussy, *Première Arabesque* (Durand, 1891), E major. `src/album/tracks/arabesque.js`, room `skygarden`.
116 bpm, 240 song beats, loop 127.9 s, film (−2.2 s to P) 130 s. No drums.

## Form
Song beats (what `film`, `mix` and the room use). `_form.bars[i]` has every barline; `_form.at(scoreBeat)` bends any other
moment (a triplet, a half bar) and `_form.bar(i)` gives a bar's score beat: `at(bar(45) + 1)` is the crest.

| section | `_form` | beats | our bars | Debussy's bars | who carries it |
|---|---|---|---|---|---|
| Wave, p | `WAVE` | 0–8 | 0–1 | 1–2 | harp column, kalimba on the top, belt on the four beats, glass |
| Rise | `RISE` | 8–21 | 2–4 | 3–5 | belt; harp in threes, bow wheel and bass falling F# E D# C# B; rit. in 16–21 |
| Theme, over the grand | `THEME` | 21–29 | 5–6 | 6–7 | belt in THREES, marble grand in TWOS, almost alone |
| Theme, over the marimba | `THEME2` | 29–37.25 | 7–8 | 8–9 | belt + kalimba an octave up (threes), marimba (twos), glass |
| Build | `BUILD` | 37.25–49 | 9–11 | 10–12 | + organ pad, bow wheel, bass; grand and marimba both in twos |
| Hurry (stringendo) | `HURRY` | 49–64 | 12–15 | 13–16 | staircase enters at 56.51, horns and hand bells too |
| Bloom | `BLOOM` | 64–72.3 | 16–17 | 17–18 | the wave again, the tune on top: bells, choir |
| Fold | `FOLD` | 72.3–89 | 18–21 | 19, 21, 24, 25 | belt; marimba rocking in sixes; rit. to E7 |
| Song (un peu moins vite) | `SONG` | 89–116 | 22–27 | 39–42, 45, 46 | THEREMIN with the belt, bow wheel, grand chords, glass, three rolled harp chords |
| Risoluto, C major, f | `RISOLUTO` | 116–132 | 28–31 | 63–66 | HORNS, organ pipes, chimes; `RUNUP` 128.34: marimba G to F |
| Echo, dim. | `ECHO` | 132–149 | 32–35 | 67–70 | belt an octave up, hand bells, choir, no bass; C turns into B# at 144 |
| Return | `RETURN` | 149–157 | 36–37 | 87–88 | the wave, full |
| Sixths | `SIXTHS` | 157–180 | 38–43 | 89–94 | two belt voices falling, theremin on the lower, staircase on the upper, harp then marimba below; bar 43 is a 2/4, broadening |
| GREAT WAVE, the peak | `GREATWAVE` | 180–188 | 44–45 | 95–96 | F#2 to E6: grand, harp, kalimba, staircase; the belt holds one note, then goes over the top in 184–188. `CREST` = 185 |
| Down | – | 188–197 | 46–47 | 97–98 | G#m, B7 |
| Coda | `CODA` | 197–206 | 48–49 | 99–100 | the theme at the top of the belt, the grand in twos |
| The marble's tune | `GUEST` | 206–215 | 50–51 | 101–102 | the theme at home; HAND BELLS and GLASS: B5 E6 D#6 B5, C#6 G#5 |
| Climb | `CLIMB` | 215–230 | 52–54 | 103–105 | harp, then kalimba, then staircase; belt B3 to F#6 |
| Last | `CHORDS` 230, `LAST` 236 | 230–240 | 55–56 | 106–107 | three bell chords (230, 231.5, 234.5); the lead's last note E4 is 4 beats (2.07 s) |

## Sources
The composition only. Notes read bar by bar from the public-domain LilyPond text of the Durand print (Mutopia Project 1777,
typeset by Keith OHara from Durand et Fils, 1904). Checked by script against that text: every note of the lead from bar 2 on is
Debussy's at his pitch and time, except where the belt plays connecting notes (below). In the first version 779 of the 816 score notes were struck by
some machine at pitch (revision 1 changed two glass chords, the Risoluto's last bass note and its organ chord, and did not recount); the rest are nearly all ties, or notes given in another octave. The only pitch class foreign to his
harmony at its moment is the marble's D#.

## Choices
- **3:2.** Triplets are thirds of a beat, duplets halves, never rounded to each other. The two sides are different machines.
- **Tempo.** All lines are written in score beats and go through one map (`RUBATO`), so his rit. / stringendo / tempo rubato bend
  every machine together. Inside a bar the notes lean too (`lean`: a zero-sum push
  that takes from one beat and gives to the next). Never write a barline as a number: ask `at(bar)`. The film does.
- **The line.** Every tune note's velocity comes from a hand-drawn contour (`SING`, `SING2`), not from its beat; the twos have their own (`walk`), upper notes louder.
- **Cuts.** 57 of 107 bars. Every join is his own except 19→21→24, 25→39 and 42→45, all by step in the bass or ii–V.
- **The belt's own notes.** Bars 0–1: the wave's note on each beat. Bar 45: the wave's upper half (he holds the A, so theremin,
  organ and glass do). Bars 52–54: the upper note of each pair, the harp / kalimba / staircase have the lower.
- **The marble's tune** sits in the coda because its harmony, I then vi, is exactly the coda's left hand, and the theme has just
  left that octave. It is in duplets against the triplets.
- **Sound** (revision 2). -16.0 LUFS integrated, true peak -2.2 dBFS, range 8.3 LU. The great wave is the loudest thing (-9.9 short-term),
  then the C major (-13). Three places drop at once, on purpose: the theme's first bar (-3 dB after the held bar 4), the Bloom (subito p
  after bar 15, about -4 dB) and the last E. `master.gain` does the drops, and mutes the film from beat 239.5 so the next lap's first pad strike is not heard.
- **`mix` cannot boost**: main.js clamps a step value above 1 to 1. Make a part louder in its velocities or lower the others.
- **The marble's tune is a guest** in bars 50-51: the hand bells play it under the theme (.42 / .36), the glass only its two long notes.

## Limits met
Belt: no overruns (4 balls lead, 2 alto). Harp column: 17 strings; it cannot play the wave's fastest turn at the top (F#5, D#5, E5),
so the kalimba has those. Grand 20, staircase 14, chimes 13, glass / bells / horns / bow wheel 12: all full. A new pitch
means giving one up.

## The world: `skygarden` (the house that was a bud)

A glasshouse above the clouds that is a flower on the album's spine. Shut, its twenty petals (12 inner, 8 outer) are light-tight round the spine; it opens with the song. `src/rooms/skygarden-score.js` is the whole score, pure (cues in, closed-form functions of songTime out); the other `skygarden-*.js` files draw it.

- **Three against two is rain.** Two iron stems (x ±16.5, z −24), each with a lily bowl. Gold drops are the threes, green the twos; each falls 40 u under the engine's own g (2.35 s) and lands on its note. Drops that share a beat are level all the way down, joined by a thread.
- **The house** (beats): shut to 115; a crack (.22) that is already open ON the C major at 116, shut again from 133; opens to .34 on the return at 149, a step wider on every barline of the sixths (to .55), gathers to .44, and is thrown open by the great wave's own run: a pair of petals a note, from behind the belt round to the audience (`world.unfurl`, 182.7 to 185, 2.9 beats a petal). Falls back from 215, shut by the end. Horn knocks and the run off the crest push it (`sway`).
- **The vine** climbs the spine: a blossom per lead note, a leaf per "two". **Beds** round each machine stay shut until it first plays. **Six lotuses** open on the marble's six notes (206 to 215). **Paper sheets** fold into birds on the middle section's notes and leave one a note, on 28 different triplets of the harp and kalimba in bars 36 to 39 (`TAKEOFF`); new sheets unroll in the breath.
- **The twelve inner petals are the twelve notes in fifths**, F# straight behind the belt, E major's seven across the back.
- Seam: vine bare, pool shut, sheets hung at both ends of the loop. If a machine's box covers a lily, that rain stands down (`rain.place`), so keep the organ's and bow wheel's boxes outside |x| 21.4.
- Tests: `test/room-skygarden.test.js`.

## The light and the film
- **The sun** gets into the shut house through ten clear panes (`skygarden-light.js`): shafts, each with its pool of light on the floor, two of which survive the cloud. Pads, belt and spine throw a soft shadow away from it.
- **A note lights its petal** from the hinge to the tip in about a beat. The clouds under the house and the kites answer the low notes (`push`).
- **`world.dusk`** ([beat, 0..1], `uDusk` in the house's shaders): a cloud before the sun. The glass, floor and planting go to blue slate while the machines keep their own light, and the notes in the petals show three times as strongly. From outside, shut, the notes light the glass across the house from their petal (the sun is behind it): a lantern in the Bloom. Blue when the marble arrives, still under cloud for the first two bars of the tune (so the rain and the petals tell), morning by 29.5, clouded for the song (93 to 114.8), clear at the C major (117.4), clouded for the echo, clear on the return, blue again on the last page. Both ends of the loop are .85.
- **The film**: 46 shots, written as `SHOTS` (first beat, pose, last pose) and cut on `at(bar)`, so a moved barline takes its cut along. The marble arrives in one fixed frame from outside the belt's left end. One view comes back: straight up the spine to the crown, shut (8), cracked as the sun comes out (112 to 120), wide (182.6), closing a step a chord (230). At 16 the camera goes down with the first rain and reaches the lily as the theme starts (its marks follow the drops' own parabola: if bar 4 or the theme's downbeat moves, move them). The birds have 161 to 167, held over a barline so a step of the house is seen. The great wave is three shots: the pool, straight up while the petals behind the belt go (182.6), and from the sky for the last six (184, the crest).
- From outside: the bud, backlit and lit by its notes (64), the crack (124), the cup (153), the great wave (184), the open flower (192).
- **`film` clock**: `main.js filmBeat` holds at beat -5.03 while songTime < 0, so the first camera is one fixed frame with port, pad and magnet in it. If that is ever fixed, the same entries drift slowly instead.
- Render with `--secs 131`: `shootFilm` defaults to P seconds from `from`, so a film opened at -2.2 without it stops 2.2 s early and the marble never leaves.
