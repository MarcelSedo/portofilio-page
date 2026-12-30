# Miss Wren's Home for Misplaced Masterpieces

A browser game about British culture. Render it with your card deck:

```tsx
import { MissWren } from "@/components/games/miss-wren/MissWren";
import { cards } from "@/content/games/britain";
export default function Page() { return <MissWren cards={cards} />; }
```

## Files

| File | What it holds |
| --- | --- |
| `MissWren.tsx` | The shell: fonts, scaled stage, saving, navigation, dialogs |
| `Study.tsx` | Miss Wren's study and the choice of expedition |
| `Timeline.tsx` | Expedition I (time attack on the shelf, loupe, ledger) and the first lesson |
| `Daily.tsx` | The Daily Folio: lobby, daily round, leaderboard and sharing |
| `folio.ts` | Daily Folio rules shared with the server: London day, seeded deck, replaying moves, nicknames |
| `lesson.tsx` | Lesson steps, Miss Wren's lesson panel, first-visit room introductions |
| `Letters.tsx` | Expedition III, patrons' letters and the exhibition room |
| `Archive.tsx` | The Archive: parcel, catalogue and cabinet on one table, no clock |
| `filing.ts` | Which drawer and folder a maker belongs to (list new bands in `GROUPS`) |
| `world.ts` | The world outside: the story Miss Wren tells in the Archive and small hints for the Study |
| `archive-styles.ts` | CSS of the Archive, added to `STYLES` |
| `Gallery.tsx` | Paintings restored from earned puzzle pieces, cabinet of curios |
| `overlays.tsx` | Result card, Guide and Settings dialogs |
| `kit.tsx` | Small shared pieces: hint medallion, speech bubble, desk header |
| `core.ts` | Types, constants and helpers shared by every room |
| `hooks.ts` | Stage scaling, the once-a-second clock, pointer drag and drop |
| `sound.ts` | Rain and effects, all real recordings (`recordings.json`; bring them in with `node tools/sounds/fetch.mjs`) |
| `scenes.tsx` | Painted SVG scenes: the study, the desk, the exhibition room |
| `patrons.ts` | The twelve patrons: rank, look and voice for each verdict |
| `patronArt.ts` | Drawn patron figures with three moods (pleased, cool, appalled) |
| `standing.ts` | The Home's good name: tiers, verdicts, standing changes and patron pay |
| `parts.tsx` | Card faces, exhibit objects, curio icons |
| `art.tsx` | Draws every work: six compositions round a motif, with the title set on the object |
| `painted.tsx` | Pictures for works of art by subject (a horse, a fern, a hat); add a title to `TITLES` |
| `prints.ts` | Hand-drawn prints for the best-known works, keyed by kind and title |
| `treasures.tsx` | The title card, and the crate when a patron sends a new painting |
| `data.ts` | Hand-written content: ledger cards, letters, paintings, curios |
| `pool.ts` | Movements, makers and works that generated letters draw on |
| `readings.ts` | What each work can be said to be about; open letters and the patrons' remarks come from here |
| `generate.ts` | Random letters |
| `puzzle.ts` | Jigsaw piece shapes |
| `styles.ts` | All CSS, scoped under `.mw-root` |

Progress is saved in `localStorage` under `miss-wren-home-v1`. Sound is off until the player turns it on.

## Adding content
- **Ledger + loupe:** add an entry to `LEDGER` keyed by the card id. The first option of each question is the right one (the game shuffles them). Never mention a year.
- **Maps:** add a movement to `POOL` in `pool.ts`. A maker belongs to one movement only and no title may appear twice; `poolProblems()` in `generate.ts` checks this.
- **Letters:** add to `LETTERS` in `data.ts`, with nine candidates of which three or four have `fits: true`, three theses (one right), a hint and a curio.
- **Paintings:** add to `PAINTINGS` with the exact Wikimedia Commons file name. If an image fails to load, the puzzle falls back to coloured pieces.
