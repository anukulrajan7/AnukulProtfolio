# Art Bible: Skyline

Structure from the `art-bible` skill. Drawn in code (Canvas 2D), reusing the "Ink and Tile" palette and ink lines of the story game. Sign-off: not reviewed, because the art-director agent is not installed.

## 1. Visual Identity Statement

**Rule:** *a building is a person's life with the front wall taken off.*

1. **Height is status.** When unsure, put the more powerful thing higher. (Pillar: every way up costs something.)
2. **Light is people.** A lit window is someone who is with you. (Pillar: people remember.)
3. **Marks, never only colour.** Any meaning shown by colour also has a shape or a word. (Pillar: you can see why.)

## 2. Mood & Atmosphere

| State | Feeling | Light | Words | Energy |
|---|---|---|---|---|
| Title | Looking up | Early morning, pale sky | clean, tall, quiet | calm |
| Act 1 | Small in a big place | Flat daylight, white and cobalt | neat, close, dry | measured |
| Act 2 | Risky and alive | Late afternoon, yellow and coral | warm, busy, open | brisk |
| Act 3 | The ground moved | Night, lilac and mint glow | sharp, humming, wide | fast |
| The Vote | Held breath | Dark room, one lamp per seat | still, close | tense |
| Good ending | Earned | Night with many lit windows | warm, wide | slow |
| Bad ending | Emptied | Grey dawn, one window | plain, quiet | still |

## 3. Shape Language

People are rounded blocks with one mark each: Nisha a straight bob, Kabir a quiff, Farah a headscarf, Tom glasses, Leela a long coat. Towers are straight boxes: Banyan wide, Paperplane tapering with a crane, Halo low with a ring, yours narrow at first. Attacks are diagonal, everything else is upright, so danger always reads.

## 4. Color System

| Colour | Means | Backup |
|---|---|---|
| Cobalt #2E3BF0 | You and your company | Flag on the roof |
| Ink #121217 | Lines and text | |
| White, #F2F1EC | Paper and panels | |
| Sun #FFC83D | Choice and lit windows | Outline |
| Coral #FF5B38 | Paperplane, loss, danger | ▼ and diagonal stripes |
| Mint #3DDC97 | Gain, safe | ▲ |
| Lilac #C3B5FF | Halo and AI | Ring |
| Sky #8ED1FC | Banyan | Tree mark |

Text on panels keeps at least 4.5:1 contrast. The interface keeps the same colours in all three acts; only the sky and light change.

## 5. Character Design Direction

Heads and shoulders at about 40 px. Attitude shows on the face and as a word: Furious, Cold, Neutral, Warm, Ally. The player has a cobalt jacket and a badge that changes colour each rung.

## 6. Environment Design Language

Act 1 is a cutaway of Banyan: five visible floors, the lift shaft, the lobby tree. Your floor is lit. Act 2 is a street with four towers whose heights follow market share. Act 3 is the same street at night. Windows carry the story: they go dark after layoffs, and a new tower starts with three.

## 7. UI/HUD Visual Direction

**Art view.** Ink outlines, hard shadows, display font for names, hand font for asides, mono for numbers.
**UX view.** Scene on the left and decisions on the right when wide; scene on top when narrow. Cards have two to four choices; the quarter plan has up to six per tab. Text 16 px or more. Buttons 44 px or more. Every choice shows its effects as chips before you pick. Full keyboard: number keys choose, Esc opens the menu. Reduced motion removes shakes and slides.
**Conflict:** none left open.

## 8. Asset Standards

No image files. Scene is logical 640 x 400, drawn at up to 2x. Target 60 fps on a laptop, 30 on a phone. Static parts are cached as paths.

## 9. Reference Direction

| Reference | Take | Avoid |
|---|---|---|
| SimTower | Cutaway floors you read at a glance | Pixel grid |
| Reigns | One card, clear effects | Two meanings hidden behind a swipe |
| The story game in this Arcade | Ink line, palette, type | Reusing its characters |
