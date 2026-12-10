# Miss Wren's Home for Misplaced Masterpieces

Drop this folder into `components/games/miss-wren/` and render:

```tsx
import { MissWren } from "@/components/games/miss-wren/MissWren";
import { cards } from "@/data/time-traveller-cards"; // your existing deck file, unchanged
export default function Page() { return <MissWren cards={cards} />; }
```

| File | What it holds |
| --- | --- |
| `MissWren.tsx` | The game: Study, Desk (Timeline, Map, Letters), Gallery, menu, dialogs, saving |
| `scenes.tsx` | The painted SVG scenes (Study with Miss Wren, the desk from above) |
| `data.ts` | Hand-written extras: ledger cards and loupe small print, maps, patrons' letters, paintings, curios |
| `puzzle.ts` | Jigsaw piece shapes |
| `styles.ts` | All CSS, scoped under `.mw-root` |

Progress is saved in `localStorage` under `miss-wren-home-v1`.

## Adding content
- **Ledger + loupe:** add an entry to `LEDGER` keyed by the card id. The first option of each question is the right one (the game shuffles them). Never mention a year.
- **Maps:** add a `MapSet` to `MAPS`. Every movement needs the same number of makers, every maker the same number of works.
- **Letters:** add to `LETTERS`; exactly three candidates should have `fits: true`.
- **Paintings:** add to `PAINTINGS` with the exact Wikimedia Commons file name. Four names are verified; the ones marked `check on Commons` should be confirmed. If an image fails, the puzzle falls back to coloured pieces.
