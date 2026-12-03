/**
 * The books: the prologue, and the memories that have their own painted pages so far.
 * Each page is one painting and the lines the voice reads under it; `at` is when a line starts
 * to be written, in seconds from the turn of the page.
 */
import { ch2Land1, ch2Land2, ch3Page1, ch3Page2, ch3Page3, ch2Page1, ch2Page2, ch2Page3, ch2Page4, kellsPage1, kellsPage2, kellsPage3, pro1, pro2, pro3, pro4, type PageFn } from "./art";

export type BookLine = [at: number, text: string];
export type BookPage = { paint: PageFn; dur: number; folio: string; lines: BookLine[]; alt: string };
export type BookTitle = { over: string; num?: string; name: string; /** a line under the name: when it is */ sub?: string };
export type Book = { id: string; title: BookTitle; pages: BookPage[] };

export const PROLOGUE: Book = {
  id: "prologue",
  title: { over: "The Long Spring", name: "Prologue" },
  pages: [
    {
      paint: pro1, dur: 11, folio: "i",
      alt: "A green land in bands of pattern, a river winding toward the rising sun.",
      lines: [[2, "Before there were kings, there was the wood."], [4.6, "And the wood dreamed of a woman."]],
    },
    {
      paint: pro2, dur: 16, folio: "ii",
      alt: "Brigid grows up out of moss and water; a green ribbon falls out of the light, and she catches it.",
      lines: [
        [2, "The land gave her roots, and rain, and a name: Brigid."],
        [4.6, "Of who she had been, she remembered nothing."],
        [7, "Only a green ribbon came to her. She knew it, and it spoke."],
      ],
    },
    {
      paint: pro3, dur: 14, folio: "iii",
      alt: "The colour drains from the land, the sun goes black, rot spreads like ink, and a maw of fangs rises out of it.",
      lines: [
        [2, "The world is falling into the dark, the ribbon whispered."],
        [4.8, "The rot has many mouths,"],
        [6.4, "and it hunts whatever still remembers."],
      ],
    },
    {
      paint: pro4, dur: 16, folio: "iv",
      alt: "Brigid stands on the last green rise beside the elk, the ribbon held high; ahead the land is sick and black, but far off the sun comes up and green returns along the road.",
      lines: [
        [2, "But far away there is light, and your memories wait in it,"],
        [4.8, "and the spring waits with them."],
        [6.8, "Ride, Brigid. Bring the spring back."],
      ],
    },
  ],
};

/** the memories (by index) whose pages are painted; the rest keep their single picture */
export const MEMORY_BOOKS: Record<number, Book> = {
  0: {
    id: "ribbon",
    title: { over: "The Long Spring", num: "I", name: "The Ribbon" },
    pages: [
      {
        paint: kellsPage1, dur: 14, folio: "i",
        alt: "Under an apple tree that rings them round, her mother lowers a wreath of grass and blossom onto the head of a small girl.",
        lines: [[2, "My mother tied a ribbon green"], [4.2, "of river-weed and grass:"]],
      },
      {
        paint: kellsPage2, dur: 12.5, folio: "ii",
        alt: "The girl runs across the field with a doe and hares, the green ribbon streaming behind her.",
        lines: [[2, "a girl who wears the field, she said,"]],
      },
      {
        paint: kellsPage3, dur: 16, folio: "iii",
        alt: "Her mother waves under the apple tree; blossom flies from her hand across the river to the girl on the far bank.",
        lines: [[2, "goes where the wild things pass."]],
      },
    ],
  },
  1: {
    id: "hall",
    title: { over: "The Long Spring", num: "II", name: "The Hall", sub: "many springs later" },
    pages: [
      {
        paint: ch2Page1, dur: 13, folio: "i",
        alt: "A king in a red cloak walks up a path between living trees toward Brigid on a throne of roots.",
        lines: [[2, "A king came to my hall of trees,"], [4.2, "its rafters living wood;"]],
      },
      {
        paint: ch2Page2, dur: 14, folio: "ii",
        alt: "By moonlight women in white dance hand in hand round a fire; in front, the king and Brigid hold hands.",
        lines: [[2, "we danced until the petals fell."], [4.2, "I thought we always would."]],
      },
      {
        paint: ch2Page3, dur: 13, folio: "iii",
        alt: "Brigid holds her baby in the warm light; the king stands apart at a window, looking out into the dark.",
        lines: [[2, "One. I had one. I cannot hear"], [4.2, "her name, not yet, not now;"]],
      },
      {
        paint: ch2Page4, dur: 15, folio: "iv",
        alt: "At night in the hall Brigid sits by a cradle hung from a beam and sings; fireflies gather to it.",
        lines: [[2, "I only hear the cradle-song"], [4.2, "I sang beneath the bough."]],
      },
    ],
  },
  2: {
    id: "never-again",
    title: { over: "The Long Spring", num: "III", name: "Never Again" },
    pages: [
      {
        paint: ch3Page1, dur: 12, folio: "i",
        alt: "A graveyard in the snow at dusk; a fresh grave under a Celtic cross, two candles burning, mourners walking away down the hill.",
        lines: [[2, "His mother died at winter’s end."]],
      },
      {
        paint: ch3Page2, dur: 14, folio: "ii",
        alt: "The king kneels at the grave in his red cloak, his crown set down in the snow; Brigid, in white, reaches out to him but does not touch him.",
        lines: [[2, "My king knelt in the snow,"], [3.8, "and knew that he would die like her,"], [5.8, "as all the living go."]],
      },
      {
        paint: ch3Page3, dur: 16, folio: "iii",
        alt: "The snow blackens round the kneeling king and the rot creeps away to the left; a candle goes out, and in the dark a great ornamented eye opens.",
        lines: [[2, "He swore he’d never die like that,"], [4.4, "and something heard, below."]],
      },
    ],
  },
};

/** the land's face of a memory, where it has its own pages */
export const LAND_BOOKS: Record<number, Book> = {
  1: {
    id: "hall-land",
    title: { over: "The Long Spring", num: "II", name: "The Hall", sub: "the land’s way" },
    pages: [
      {
        paint: ch2Land1, dur: 14, folio: "i",
        alt: "The dance round the fire, seen small and far in the middle of the land; behind the hall a little girl crouches at a clear spring, her hand in the water.",
        lines: [[2, "Behind the hall a spring ran clear"], [4.2, "where one small daughter played."]],
      },
      {
        paint: ch2Land2, dur: 15, folio: "ii",
        alt: "At night the wells of the land go dark one by one, and for each a mark is cut in a standing stone; black veins creep up under them.",
        lines: [[2, "The land was counting even then"], [4.2, "each well, as it decayed."]],
      },
    ],
  },
};

/** the book for a memory as it came back: her face, or the land's */
export const bookOf = (i: number, face?: string): Book | undefined => (face === "land" ? LAND_BOOKS[i] : MEMORY_BOOKS[i]);
