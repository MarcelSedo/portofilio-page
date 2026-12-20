# The Circumlocution Office (demo, v0.10)

A browser game after Charles Dickens's *Little Dorrit*. You are a new clerk of the third class in the office
of How Not To Do It: tiptoe through a building cut away like a doll's house, find out who issues which paper,
make friends who whisper loopholes, read the Clerk's Manual of 1792, and keep out of Mr Barnacle Jr.'s sight.
Four petitioners (Doyce, Jo, Smike, Mr Dorrit), one floor, a working week.

```tsx
import { CircumlocutionOffice } from "@/games/circumlocution-office";
<CircumlocutionOffice exitHref="/portfolio#games" exitLabel="Back to the portfolio" />
```

Self-contained: engine (plain JS modules), content, scoped CSS, fonts and art all live here.
Keys: ← → walk · ↑/E door · ↓ hide · 1–9 choose · J journal · B manual · P pause · M sound.

Fonts: Cormorant Garamond, Libre Baskerville, IM Fell English, JetBrains Mono, Caveat, Pinyon Script,
UnifrakturMaguntia — SIL Open Font License (see `src/assets/fonts/OFL.txt`).
Art and code © Marcel Šedo.
