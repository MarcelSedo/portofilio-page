# The Long Spring

One ride from dusk to morning, and a king who would not die. One canvas, everything drawn by code.

- **The story**: one night, seven hours, no stop between them and no weapons. The land tells it: figures by the road, a few words on the stone
  gates, shadows that run over the ground like slides of a magic lantern. Fall, and the hour begins again. Two ends. In the morning
  the book opens: twelve painted leaves, two lines each.
- **The Wild Hunt**: only the hunt, on any rider and mount, through the same night, with every weapon. What she brings down feeds her bow:
  three arrows at once, five, seven, then it shoots by itself.
- **May Morning**: five minutes, no monsters, one wreath of thirty flowers in the order shown. The only ride that gives golden boughs.
- **Tutorial**: steering, traps, the bow, the runes. It can't kill you.

## Files

| File | What it is |
|---|---|
| `src/night.ts` | **The night, hour by hour** (`HOURS`): light, shadows, trees, the king's form, the words on the gates, the figures by the road, the shadows, what her daughter says and what the hour asks; the names on the stones (`NAMES`) |
| `src/night-art.ts` | How all of that is drawn: trees, walls, gates, the seven forms of the king, the figures, the lantern |
| `src/story.ts` | Which hours are ridden (`STORY`), what each asks and how much (`RULE_NEED`), the ends |
| `src/chapters.ts` | The ground of each hour: colours, weather, what lies on it and how thickly, how much rot, the rhythm of the tasks |
| `src/config.ts` | Every other number to tune (`TUNE`, `MISSION`, `ENDLESS`, `MAY`), riders, mounts, monsters, gear |
| `src/game.ts` | The game: one class, one canvas, one loop |
| `src/book/` | The painted books: `art.ts` (45 pages), `books.ts` (which page and verse when), `engine.ts` (the player) |
| `src/scenes*.ts`, `src/art-*.ts`, `src/sprites.ts` | The places of the memories and everything on the road |
| `src/music.ts`, `src/sound.ts` | Music, made with Web Audio; sounds from CC0 recordings (`public/long-spring/sounds`), with made ones if the file is missing |
| `src/meta.ts` | What lasts between rides: the save (`long-spring-v2`), missions, settings |
| `src/menu/` | **The menus’ pictures**: `wheel.ts` (the wheel, the lantern’s glass, the seven stones: `ITEMS`, `layoutOf`), `lantern.ts` (the shadow figures: `SLIDES`), `stones.ts` (standing stones, slabs, vellum), `cards.ts` and `scenes.ts` (the three cards), `rooms.ts` (what stands inside the pages), `knot.ts` (plaitwork, really woven), `emblems.ts` (the signs) |
| `src/ui/NightMenu.tsx`, `Rooms.tsx`, `Slab.tsx` | The buttons and text over those pictures; `<Slab />` first in any panel turns the panel into stone |
| `src/ui/LongSpring.tsx`, `src/styles/long-spring.css` | The React shell: menus, the bar, dialogs |
| `public/long-spring/` | The pictures of the memories and the studio's logo |

## Tuning

- The length of an hour: `MISSION.chapter.seg` (a third of it, in metres) and `NIGHT.road` (all of it): change both. When something happens: `at` in `HOURS`, 0 to 1.
- How hard an hour is: `shut` in `CHAPTER_LANDS` (how often the way is closed by something to jump).
- The Wild Hunt: `huntersAt` in `config.ts`, and `feed`, `fan` and `furyRun` in `game.ts`.
- An hour's land: `CHAPTER_LANDS` in `chapters.ts`. `rot` 0–1, `waves` 0–0.8 (how unevenly the tasks come), `harder` (one more hunter on
  the last stretch), `peak` (the moment; how long in `PEAK_LEN`, when in `PEAK_AT`, what happens in `peakStart` in `game.ts`).
- Open the page with `?tune` for sliders and for `window.longSpring` in the console.

## Accessibility

Keyboard first, big touch buttons on phones, real buttons and headings in every menu, focus moved to each dialog, every message in a polite
live region. Browser shortcuts (Ctrl, Cmd and Alt) are never taken. Settings: reduced speed, high visibility, less blood, calmer (on by
default with reduced motion: fewer falling things, a lighter dark, no shaking, and the great shadows stand still). Every figure by the
road, every shadow and every word burnt into the ground is also said to screen readers.
