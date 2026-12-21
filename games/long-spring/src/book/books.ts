/**
 * The books: the prologue, and the memories that have their own painted pages so far.
 * Each page is one painting and the lines the voice reads under it; `at` is when a line starts
 * to be written, in seconds from the turn of the page.
 */
import { ch11Page1, ch11Page2, ch12Page1, ch12aPage2, ch12bPage2, ch12aPage3, ch12bPage3, ch9Page1, ch9Page2, ch9Page3, ch10Page1, ch10Page2, ch10Page3, ch3cPage1, ch3cPage2, ch3cPage3, ch2Land1, ch2Land2, ch3Page1, ch3Page2, ch3Page3, ch4Page1, ch4Page2, ch4Page3, ch4Page4, ch5Page1, ch5Page2, ch5Page3, ch6Page1, ch6Page2, ch6Page3, ch7Page1, ch7Page2, ch7Page3, ch2Page1, ch2Page2, ch2Page3, ch2Page4, kellsPage1, kellsPage2, kellsPage3, pro1, pro2, pro3, pro4, type PageFn } from "./art";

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
/** chapter V: one book for both faces, hers and the land's */
const FIRST_BLOSSOM: Book = {
  id: "first-blossom",
  title: { over: "The Long Spring", num: "VI", name: "The First Blossom", sub: "the winter after" },
  pages: [
    {
      paint: ch5Page1, dur: 13, folio: "i",
      alt: "The orchard behind the hall in spring, a tall wood of round-crowned trees beyond it. Brigid and Áine stand under an apple tree in full bloom, seen from behind, Brigid's hand on her daughter's shoulder; a single glowing petal comes loose and falls, and Áine reaches up for it.",
      lines: [[2, "A blossom fell, the first to fall"], [4.2, "in a hundred years of spring;"]],
    },
    {
      paint: ch5Page2, dur: 14, folio: "ii",
      alt: "Under the blossoming apple tree lies a patch of bare black earth. Brigid kneels beside it in profile and lays her palm on it; green shoots come up at its edge and wilt at once. Áine stands behind her, and far off at the edge of the wood the king appears and watches.",
      lines: [[2, "and where it fell, the earth was bare,"], [4.4, "and did not grow a thing."]],
    },
    {
      paint: ch5Page3, dur: 16, folio: "iii",
      alt: "A willow in catkin stands by a ford of stepping stones. A long tooth breaks the ground at its foot; the land round it rots grey and brown, a pit ringed with teeth opens under it and eyes open in the rot. Black climbs the trunk, the leaves and catkins fall, the river darkens downstream, and at last only a broken stump is left.",
      lines: [[2, "The willow by the ford drank black"], [4.4, "so blossoms could not grow."]],
    },
  ],
};

/** chapter VI */
const VOICE_BELOW: Book = {
  id: "voice-below",
  title: { over: "The Long Spring", num: "VII", name: "The Voice Below", sub: "deep in that winter" },
  pages: [
    {
      paint: ch6Page1, dur: 13, folio: "i",
      alt: "Night in the hall. Brigid sleeps in her canopy bed. In the middle of the floor the boards split into a mouth ringed with teeth, green light below it; golden rings of a voice rise out of it, two eyes open in the dark beneath, and the black dog stands between it and the bed, growling.",
      lines: [[2, "A voice came up through root and stone"], [4.4, "and said my name, his way,"]],
    },
    {
      paint: ch6Page2, dur: 13, folio: "ii",
      alt: "A remembered dawn, soft and golden. Brigid sleeps; the king, crowned, kneels at her bedside in profile and leans in, his hand reaching to her hair, and the golden rings of his voice say her name.",
      lines: [[2.4, "the way he said it every dawn."]],
    },
    {
      paint: ch6Page3, dur: 15, folio: "iii",
      alt: "Morning in the hall. The king's crown lies cast down on the floor by the window. The mouth in the floor is still there and wider, three eyes open in it and a green voice rises from it. Brigid stands with her arms spread between it and Áine, who hides behind her; the dog growls at the mouth.",
      lines: [[2.4, "He’d gone. It meant to stay."]],
    },
  ],
};

/** chapter VII */
const TOO_MANY_TEETH: Book = {
  id: "too-many-teeth",
  title: { over: "The Long Spring", num: "VIII", name: "Too Many Teeth", sub: "the long night" },
  pages: [
    {
      paint: ch7Page1, dur: 7, folio: "i",
      alt: "A crooked hall like a bad dream, its walls leaning in sharp planes, dark red runes cut into them, a fire behind the table. The lords, black shapes with terrible eyes, bend over heaps of rotten meat like beasts and tear at it, blood spurting from their mouths; the bread lies untouched. Only the crowned king does not eat: he sits upright and looks straight ahead.",
      lines: [[1, "The lords stopped eating bread. They ate"], [3, "the meat raw from the bone,"]],
    },
    {
      paint: ch7Page2, dur: 12, folio: "ii",
      alt: "Brigid stands before the table, seen from behind, the only white thing in the dark hall. The lords go on feeding; their crooked shadows on the wall open jaws wider than a man's. The king looks at her and slowly grins from ear to ear, his lips drawn back off too many teeth.",
      lines: [[2, "and laughed across the table, and"]],
    },
    {
      paint: ch7Page3, dur: 7, folio: "iii",
      alt: "Brigid runs down a leaning passage with Áine held in her arms, her hair and gown streaming back; torches, posts and red runes rush past. Behind her, in the firelit door of the hall, the lords stand grinning, and their long shadows crawl along the floor after her.",
      lines: [[1.2, "their teeth were not their own."]],
    },
  ],
};

export const MEMORY_BOOKS: Record<number, Book> = {
  0: {
    id: "ribbon",
    title: { over: "The Long Spring", num: "I", name: "The Ribbon" },
    pages: [
      {
        paint: kellsPage1, dur: 14, folio: "i",
        alt: "Under an apple tree that rings them round, her mother lowers a wreath of grass and blossom onto the head of a small girl, then folds her hands.",
        lines: [[2, "My mother tied a ribbon green"], [4.2, "of river-weed and grass:"]],
      },
      {
        paint: kellsPage2, dur: 12.5, folio: "ii",
        alt: "The girl runs across the field with a doe and hares, the green ribbon streaming behind her.",
        lines: [[2, "a girl who wears the field, she said,"]],
      },
      {
        paint: kellsPage3, dur: 16, folio: "iii",
        alt: "Her mother waves under the apple tree; blossom flies from the tree across the river to the girl on the far bank.",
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
        alt: "Brigid holds her baby in the warm light; the king stands close beside her, his hand on her shoulder, the morning sun in the window behind them.",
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
    id: "court",
    title: { over: "The Long Spring", num: "III", name: "The Court", sub: "the year she was born" },
    pages: [
      {
        paint: ch3cPage1, dur: 12, folio: "i",
        alt: "A golden morning on the green before the hall: bunting over the grass, the court in a ring dancing hand in hand round an apple tree in blossom; in front, the king and Brigid, seen from behind, hand in hand.",
        lines: [[2, "Our hall grew loud with harp and song,"], [4.2, "with friends from every glen;"]],
      },
      {
        paint: ch3cPage2, dur: 13, folio: "ii",
        alt: "Under the sun the court stands in a half ring, arms raised, cheering; Brigid lifts her newborn daughter up to them in both hands, the king close beside her with his hand on her shoulder, and petals fall all round.",
        lines: [[2, "and in the spring a daughter came,"], [4.2, "and spring came in again."]],
      },
      {
        paint: ch3cPage3, dur: 15, folio: "iii",
        alt: "On the green, old signs light up in the grass one after another, and out of each a young apple tree grows into blossom; Brigid, the child on her arm, watches with the king beside her.",
        lines: [[1.5, "I drew the old signs in the grass"], [3.5, "the way my mother knew;"], [7, "and where I drew, an apple tree"], [9.2, "for every sign there grew."]],
      },
    ],
  },
  3: {
    id: "never-again",
    title: { over: "The Long Spring", num: "IV", name: "Never Again" },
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
  4: {
    id: "the-cup",
    title: { over: "The Long Spring", num: "V", name: "The Cup", sub: "that same winter" },
    pages: [
      {
        paint: ch4Page1, dur: 11, folio: "i",
        alt: "The hall at night. Brigid sleeps in a canopy bed, her copper hair, tied with a green ribbon, hanging over its edge. The king, his back to us, lifts a gold cup from a chest where a knife lies; a candle burns on the window sill. The big black hound looks up at him, wagging its tail.",
        lines: [[2, "He took a knife, he took a cup,"]],
      },
      {
        paint: ch4Page2, dur: 13, folio: "ii",
        alt: "Seen from the top of a stone stair, the king goes down it with a candle, away from us. Celtic spirals are carved along the edges of the steps and walls; the dark creeps along the walls, thicker further down, and three eyes open in it, one by one.",
        lines: [[2, "he went below the light;"]],
      },
      {
        paint: ch4Page3, dur: 15, folio: "iii",
        alt: "In the dark below, a great mouth of teeth opens. The king kneels, his crown on, and holds a gold cup up to it; bright green runs out between its teeth and falls in streams and drops into the cup, which cracks.",
        lines: [[2, "He begged it not to let him die."], [4.6, "It filled the cup with night."]],
      },
      {
        paint: ch4Page4, dur: 16, folio: "iv",
        alt: "Dawn in the hall. Brigid holds the king, one arm round his neck and one round his side, her head on his shoulder; he has his back to us and turns his face toward the hound, which growls at him, its back up. His long shadow runs up the wall, crowned, with eyes that open.",
        lines: [[2, "he climbed back up, and something looked"], [4.6, "out of his eyes all night."]],
      },
    ],
  },
  5: FIRST_BLOSSOM,
  6: VOICE_BELOW,
  7: TOO_MANY_TEETH,
  8: {
    id: "his-eyes",
    title: { over: "The Long Spring", num: "IX", name: "His Eyes", sub: "the night she fled" },
    pages: [
      {
        paint: ch9Page1, dur: 11, folio: "i",
        alt: "Night. Far behind on its hill the hall still has every window lit for the feast; Brigid runs down the path with her daughter in her arms, towards the sheep on the hillside.",
        lines: [[2, "We fled the hall that night, and hid"], [4.2, "among the hill-farm sheep;"]],
      },
      {
        paint: ch9Page2, dur: 11, folio: "ii",
        alt: "Under the stars Brigid sits against an old dry-stone wall, the sheep pressed round her; the child sleeps in her lap.",
        lines: [[2, "the wall was old, the dark was wide,"], [4.4, "my daughter fell asleep."]],
      },
      {
        paint: ch9Page3, dur: 14, folio: "iii",
        alt: "Beyond the wall the wood is black; low among the trunks two yellow eyes watch, unblinking. The sheep huddle against the wall, and Brigid looks back over it.",
        lines: [[1.6, "And all night long, out of the wood,"], [3.8, "two lights that did not blink:"], [7, "he watched her as the wolf will watch"], [9.2, "the lambs come down to drink."]],
      },
    ],
  },
  10: {
    id: "her-name",
    title: { over: "The Long Spring", num: "XI", name: "Her Name", sub: "by the stream" },
    pages: [
      {
        paint: ch11Page1, dur: 12, folio: "i",
        alt: "A bright stream between reeds; a green ribbon drifts away on the water, and Brigid, on the bank, reaches after it.",
        lines: [[2, "Her name: I lost it in the stream"], [4.2, "like ribbon from her hair."]],
      },
      {
        paint: ch11Page2, dur: 14, folio: "ii",
        alt: "Four old ogham stones stand in a half ring on the grass; their notches light up gold one after another, spelling a name, and Brigid stands among them holding the green ribbon to her heart.",
        lines: [[2, "I have it now. I’ll hold it tight."], [5.5, "Her name was Áine. There."]],
      },
    ],
  },
  9: {
    id: "to-see-the-sea",
    title: { over: "The Long Spring", num: "X", name: "To See the Sea", sub: "at dawn" },
    pages: [
      {
        paint: ch10Page1, dur: 14, folio: "i",
        alt: "Dawn. Brigid and her small daughter, seen from behind, walk hand in hand down a road between the fields towards the shining sea.",
        lines: [[1.5, "I woke my daughter before dawn"], [3.5, "and whispered: come with me."], [6.5, "We’re going on a journey, love."], [8.7, "We’re going to see the sea."]],
      },
      {
        paint: ch10Page2, dur: 14, folio: "ii",
        alt: "An old stone bridge over a gorge, broken in the middle. At its far end stands the king, dark against the dawn, crowned, with yellow eyes and a smile full of teeth; at the broken edge Brigid and the child, hand in hand, about to leap.",
        lines: [[1.5, "He found us at the bridge. He smiled"], [3.7, "with teeth that were not his."], [6.6, "We leapt. Of all of it, the land"], [8.8, "lets me keep only this:"]],
      },
      {
        paint: ch10Page3, dur: 10, folio: "iii",
        alt: "Only two hands, a woman's and a child's with a green ribbon round the wrist, held fast against the light of the sea.",
        lines: [[2.5, "that we were holding hands."]],
      },
    ],
  },
};

/** the land's face of a memory, where it has its own pages */
export const LAND_BOOKS: Record<number, Book> = {
  5: FIRST_BLOSSOM,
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
/** the last memory has two books, one for each end of the road */
const WHERE_SHE_WENT = (end: "together" | "alone"): Book => ({
  id: `where-she-went-${end}`,
  title: { over: "The Long Spring", num: "XII", name: "Where She Went", sub: end === "together" ? "and he came back" : "and spring came" },
  pages: [
    {
      paint: ch12Page1, dur: 11, folio: "i",
      alt: "Dusk in a dark wood; a glowing green ribbon winds ahead through the branches, and Brigid follows it.",
      lines: [[2, "I followed where her ribbon went,"], [4.2, "beyond the last of light,"]],
    },
    {
      paint: end === "together" ? ch12aPage2 : ch12bPage2, dur: 11, folio: "ii",
      alt: end === "together"
        ? "Night, and a fire that never goes out; the child sits by it, Brigid comes up to her, and the king, come back, kneels beside them with his crown laid in the grass."
        : "Night, and a fire that never goes out; the child sits by it, and Brigid comes up to her.",
      lines: [[2, "and found her sitting by a fire"], [4.4, "that never ends at night."]],
    },
    end === "together"
      ? {
          paint: ch12aPage3, dur: 14, folio: "iii",
          alt: "Day under a great apple tree in blossom: the king and Brigid stand side by side, and their daughter runs round the tree, petals falling everywhere.",
          lines: [[1.6, "Not in the world of living things,"], [3.8, "but somewhere past the rain,"], [6.8, "our daughter runs beneath the boughs,"], [9, "and we are whole again."]],
        }
      : {
          paint: ch12bPage3, dur: 13, folio: "iii",
          alt: "Dawn at the edge of a wood: Brigid stands alone in the grass, the wind going through it in green ribbons, and a doe comes out of the trees towards her.",
          lines: [[2, "Each spring I bring is Áine’s spring."], [5, "She’s in the green of things."]],
        },
  ],
});
export const LAST_BOOKS = { together: WHERE_SHE_WENT("together"), alone: WHERE_SHE_WENT("alone") };
export const bookOf = (i: number, face?: string, end?: "together" | "alone"): Book | undefined =>
  face === "land" ? LAND_BOOKS[i] : i === 11 ? LAST_BOOKS[end ?? "alone"] : MEMORY_BOOKS[i];

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
/** the title page of a chapter: its own book's, or a plain one with its number and name */
export const titleBook = (i: number, name: string): Book =>
  MEMORY_BOOKS[i] ?? { id: `title-${i}`, title: { over: "The Long Spring", num: ROMAN[i], name }, pages: [] };
