# Sound Bible: Skyline

Structure from the `team-audio` sound bible template. Everything is synthesized in WebAudio. There are no audio files.

## Audio Vision

**Sonic identity.** An office heard through a wall that slowly becomes a city heard from a roof. Small, dry, close sounds at the bottom; wide, bright ones at the top.

**Pillars**
1. **One number drives the music.** Tension, 0 to 1, opens and closes layers.
2. **The badge motif.** Four notes, D F A G. Plain at the start, brassy when you found a company, broken in the new era, whole again only if people stayed.
3. **Mute loses nothing.** Every sound has a visible twin.

| Reference | Take | Avoid |
|---|---|---|
| Frostpunk 2 | Score follows the mood of the crowd | Gloom for its own sake |
| Offworld Trading Company | Every attack has its own sound | Alarm overload |
| Mini Metro | Interface notes in the music's key | Randomness that never resolves |

## Music Direction

Instruments: electric piano pad, round bass, soft kick and brushed hat, plucked square, filtered saw "brass", low drone. Avoid: orchestra, guitar, chiptune leads.

| State | Tempo | Key | Layers | Change |
|---|---|---|---|---|
| Title | 72 | D dorian | Pad, motif every 8 bars | Fade in 1.5 s |
| Act 1, job | 84 | D dorian | Pad, bass; hats at 0.3; pluck at 0.5 | Next bar |
| Act 2, company | 100 | F major | Adds kick and brass motif | Next bar |
| Act 3, new era | 116 | A minor | Adds drone and 16th pluck; motif loses a note | Next bar |
| The Vote | Same | Same | Drums drop out, heartbeat at tempo, drone | 0.5 s |
| Good ending | 72 | F major | Pad and whole motif | 1 s |
| Bad ending | 60 | D minor | One pad chord, motif's first two notes | 1 s |

Tension opens layers at 0.3 (hats), 0.5 (pluck) and 0.75 (drone).

Rules: music changes only on a bar line. Two silent bars after a promotion, a firing or a lost vote. Scheduled with a 25 ms timer and 100 ms lookahead.

## Sound Effects

| Event | Sound | Visible twin |
|---|---|---|
| pick | Short pluck in key | Button press |
| card | Paper slide, filtered noise | Card enters |
| gain | Two rising notes | Green chip with ▲ |
| loss | One falling note | Red chip with ▼ |
| promo | Motif, full, with lift bell | Lift rises a floor |
| fail | Low double knock | "Not this time" |
| secret | Breath and high shimmer | Secret badge |
| warn | Two low tones, like a door knock | Warning banner on the rival tower |
| hit | Thud and glass tick | Tower shakes |
| block | Firm click and open fifth | Shield mark |
| cash | Three soft coins | Cash chip |
| seatWin, seatLose | Up a fifth, down a fifth | Seat turns colour and gets a mark |
| era | Long riser into silence | Lights change |
| win, lose | Ending cadences | Ending card |

People speak in short blips. Pitch: Nisha 1.15, Kabir 0.95, Farah 1.0, Tom 0.8, Leela 1.05, others 0.9.

Room tone: office hum in Act 1, street in Act 2, server hum and wind in Act 3.

Priority: warning, result, speech, interface, room. No sound is louder than a warning. Nothing starts suddenly (8 ms attack or more).

## Mixing

Master into a compressor. Buses: music 0.30, effects 0.55, voice 0.40, room 0.30. Music ducks to 45% under speech. Players get separate sliders for music and effects, plus one mute.

## Technical

- The audio context is made inside the click on "Play with sound".
- Pauses when the tab is hidden, resumes on the next touch or key. Handles the Safari `interrupted` state by trying to resume on every gesture.
- At most 24 voices at once.
- Music sits below effects by default (music 60%, effects 80%).

## Accessibility

No information by sound alone. Voices are always on-screen text. No sudden loud sounds, and nothing above 4 kHz that lasts.
