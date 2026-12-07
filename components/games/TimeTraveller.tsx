"use client";

import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  Libre_Baskerville,
  Cormorant_Garamond,
  IM_Fell_English,
  JetBrains_Mono,
  Caveat,
} from "next/font/google";

const baskerville = Libre_Baskerville({
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--tt-text",
});

const cormorant = Cormorant_Garamond({
  weight: ["600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--tt-display",
});

const fell = IM_Fell_English({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--tt-note",
});

const mono = JetBrains_Mono({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--tt-mono",
});

const caveat = Caveat({
  weight: ["600", "700"],
  subsets: ["latin"],
  variable: "--tt-hand",
});

/* --------------------------------------------------------------------------- Types */
export type CardKind = "book" | "art" | "music" | "stage" | "film";
type GameMode = "classic" | "scrambled" | "interpretation";
type ViewName = "study" | "desk" | "rewards" | "catalogue";

export interface CultureCard {
  id: string;
  title: string;
  creator: string;
  year: number;
  kind: CardKind;
  fame: 1 | 2 | 3 | 4 | 5;
  note: string;
  tags: string[];
  url?: string;
}

interface CatalogueRecord {
  cardId: string;
  catNo: string;
  rarity: 1 | 2 | 3 | 4;
  count: number;
  misdated: boolean;
}

interface TimelineEntry {
  card: CultureCard;
  correct: boolean;
}

interface InterpretationThesis {
  id: string;
  text: string;
  correct: boolean;
}

interface InterpretationChallenge {
  id: string;
  title: string;
  brief: string;
  candidates: CultureCard[];
  matchingIds: Set<string>;
  theses: InterpretationThesis[];
}

interface RewardSummary {
  points: number;
  tierLabel: string;
  relicName: string;
  summary: string;
}

interface FeedbackMessage {
  ok: boolean;
  text: string;
}

interface BookSpine {
  x: number;
  y: number;
  w: number;
  h: number;
  c: string;
  mark: boolean;
}

/* --------------------------------------------------------------------------- Constants */
const CLASSIC_FAME = 3;
const ROUND_TARGET = 5;
const STORAGE_KEY = "archivist_catalogue_v1";

const KIND_LABELS: Record<CardKind, string> = {
  book: "Literature",
  art: "Fine Art",
  music: "Music",
  stage: "Stage",
  film: "Cinema",
};

const RARITY_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: "Common",
  2: "Uncommon",
  3: "Rare",
  4: "First Folio",
};

const WREN_QUOTES: string[] = [
  "Mind the binding on the seventeenth-century folios — damp air from the Thames warps the vellum faster than careless hands.",
  "A date is never a mere numeral; it is the company a work kept when the ink was still wet.",
  "When two manuscripts quarrel over priority, examine the political climate of the parish rather than the title page.",
  "Duplicates in the lower drawer are hardly wasted — trade a pair whenever a century eludes your memory.",
  "Every era leaves fingerprints in its cadence: Augustan symmetry, Romantic tempest, or modernist fracture.",
];

const CURATORIAL_BRIEFS: {
  id: string;
  title: string;
  brief: string;
  tag: string;
  theses: InterpretationThesis[];
}[] = [
  {
    id: "romantic-sublime",
    title: "The Romantic Sublime & Nature’s Tempest",
    brief:
      "Select three specimens embodying British Romanticism’s turn toward wild landscape, inner tempest, and visionary imagination.",
    tag: "romantic",
    theses: [
      {
        id: "t-rom-1",
        text: "British Romanticism elevated awe, untamed nature, and subjective feeling above neoclassical order and industrial rationalism.",
        correct: true,
      },
      {
        id: "t-rom-2",
        text: "Romantic artists rejected landscape and myth entirely in favour of strict documentary realism of factory life.",
        correct: false,
      },
      {
        id: "t-rom-3",
        text: "The movement originated in post-war British cinema before spreading backward into eighteenth-century verse.",
        correct: false,
      },
    ],
  },
  {
    id: "victorian-social",
    title: "Victorian Industrial Society & Moral Conscience",
    brief:
      "Assemble three works interrogating class division, urban upheaval, and moral responsibility during the nineteenth century.",
    tag: "victorian",
    theses: [
      {
        id: "t-vic-1",
        text: "Victorian letters and visual culture wrestled directly with rapid industrialisation, social inequality, and ethical reform.",
        correct: true,
      },
      {
        id: "t-vic-2",
        text: "Nineteenth-century British authors avoided contemporary social conditions in favour of medieval courtly romances.",
        correct: false,
      },
      {
        id: "t-vic-3",
        text: "Victorian art was exclusively produced for private royal chapels and banned from public exhibition.",
        correct: false,
      },
    ],
  },
  {
    id: "modernist-rupture",
    title: "Modernist Rupture & Stream of Consciousness",
    brief:
      "Curate three works from the early twentieth century that fractured traditional narrative, harmony, or poetic form.",
    tag: "modernist",
    theses: [
      {
        id: "t-mod-1",
        text: "Responding to mechanized warfare and psychological interiority, British modernism dismantled linear chronology and conventional form.",
        correct: true,
      },
      {
        id: "t-mod-2",
        text: "Early twentieth-century modernism sought to restore strict Jacobean five-act verse drama without alteration.",
        correct: false,
      },
      {
        id: "t-mod-3",
        text: "Modernist creators worked strictly anonymously and refused all publication in periodicals or presses.",
        correct: false,
      },
    ],
  },
  {
    id: "renaissance-stage",
    title: "Tudor & Jacobean Verse, Stage & Polyphony",
    brief:
      "Gather three Renaissance works reflecting the flowering of English drama, sacred polyphony, and humanist print.",
    tag: "renaissance",
    theses: [
      {
        id: "t-ren-1",
        text: "Tudor and Jacobean England fused humanist scholarship, vernacular theatricality, and intricate vocal polyphony.",
        correct: true,
      },
      {
        id: "t-ren-2",
        text: "Elizabethan theatres operated under strict silence laws prohibiting spoken blank verse on public stages.",
        correct: false,
      },
      {
        id: "t-ren-3",
        text: "English Renaissance composers abandoned liturgical Latin and vernacular song for solo electric instrumentation.",
        correct: false,
      },
    ],
  },
  {
    id: "postwar-britain",
    title: "Post-War Britain: Realism, Myth & New Wave",
    brief:
      "Select three post-1945 British works grappling with vanished empire, working-class realism, or mythic reinvention.",
    tag: "postwar",
    theses: [
      {
        id: "t-pw-1",
        text: "Post-war British culture oscillated between gritty social observation of austerity Britain and sweeping mythic world-building.",
        correct: true,
      },
      {
        id: "t-pw-2",
        text: "After 1945, British film and literature ceased depicting regional accents or working-class domestic life.",
        correct: false,
      },
      {
        id: "t-pw-3",
        text: "Post-war British creators rejected cinema and broadcasting as illegitimate media.",
        correct: false,
      },
    ],
  },
];

/* --------------------------------------------------------------------------- Archive Dataset */
const DEFAULT_CARDS: CultureCard[] = [
  {
    id: "beowulf-ms",
    title: "Nowell Codex (Beowulf Manuscript)",
    creator: "Anonymous Anglo-Saxon Scribe",
    year: 1000,
    kind: "book",
    fame: 5,
    note: "Surviving Old English heroic epic preserved in Cotton MS Vitellius A.xv.",
    tags: ["medieval"],
  },
  {
    id: "canterbury-tales",
    title: "The Canterbury Tales",
    creator: "Geoffrey Chaucer",
    year: 1392,
    kind: "book",
    fame: 5,
    note: "Frame-narrative pilgrimage in Middle English verse spanning estates of medieval England.",
    tags: ["medieval"],
  },
  {
    id: "morte-darthur",
    title: "Le Morte d’Arthur",
    creator: "Sir Thomas Malory",
    year: 1485,
    kind: "book",
    fame: 4,
    note: "Printed at Westminster by William Caxton, shaping Arthurian prose romance.",
    tags: ["medieval", "renaissance"],
  },
  {
    id: "utopia-more",
    title: "Utopia",
    creator: "Sir Thomas More",
    year: 1516,
    kind: "book",
    fame: 4,
    note: "Humanist philosophical dialogue describing an ideal island commonwealth.",
    tags: ["renaissance"],
  },
  {
    id: "spem-in-alium",
    title: "Spem in alium",
    creator: "Thomas Tallis",
    year: 1570,
    kind: "music",
    fame: 4,
    note: "Monumental forty-part Renaissance motet scored for eight five-voice choirs.",
    tags: ["renaissance"],
  },
  {
    id: "faerie-queene",
    title: "The Faerie Queene",
    creator: "Edmund Spenser",
    year: 1590,
    kind: "book",
    fame: 4,
    note: "Allegorical Elizabethan epic celebrating Tudor virtue in nine-line Spenserian stanzas.",
    tags: ["renaissance"],
  },
  {
    id: "hamlet-quarto",
    title: "The Tragedy of Hamlet, Prince of Denmark",
    creator: "William Shakespeare",
    year: 1601,
    kind: "stage",
    fame: 5,
    note: "Revenge tragedy first staged by the Lord Chamberlain’s Men at the Globe.",
    tags: ["renaissance"],
  },
  {
    id: "king-james-bible",
    title: "The Authorised King James Bible",
    creator: "47 Royal Translators",
    year: 1611,
    kind: "book",
    fame: 5,
    note: "Jacobean translation whose cadence profoundly shaped English prose.",
    tags: ["renaissance"],
  },
  {
    id: "duchess-of-malfi",
    title: "The Duchess of Malfi",
    creator: "John Webster",
    year: 1614,
    kind: "stage",
    fame: 3,
    note: "Macabre Jacobean tragedy performed at the Blackfriars and Globe theatres.",
    tags: ["renaissance"],
  },
  {
    id: "paradise-lost",
    title: "Paradise Lost",
    creator: "John Milton",
    year: 1667,
    kind: "book",
    fame: 5,
    note: "Blank-verse epic of the Fall composed after the Restoration.",
    tags: ["restoration"],
  },
  {
    id: "dido-and-aeneas",
    title: "Dido and Aeneas",
    creator: "Henry Purcell",
    year: 1689,
    kind: "music",
    fame: 5,
    note: "Baroque chamber opera culminating in Dido’s chromatic ground-bass lament.",
    tags: ["restoration"],
  },
  {
    id: "robinson-crusoe",
    title: "Robinson Crusoe",
    creator: "Daniel Defoe",
    year: 1719,
    kind: "book",
    fame: 5,
    note: "Castaway chronicle widely regarded as a cornerstone of the English realist novel.",
    tags: ["enlightenment"],
  },
  {
    id: "gullivers-travels",
    title: "Gulliver’s Travels",
    creator: "Jonathan Swift",
    year: 1726,
    kind: "book",
    fame: 5,
    note: "Bittersweet satire of human pride, politics, and speculative science.",
    tags: ["enlightenment"],
  },
  {
    id: "rakes-progress",
    title: "A Rake’s Progress",
    creator: "William Hogarth",
    year: 1735,
    kind: "art",
    fame: 4,
    note: "Eight moralising canvases and engravings tracing Tom Rakewell’s ruin in London.",
    tags: ["enlightenment"],
  },
  {
    id: "messiah-handel",
    title: "Messiah (HWV 56)",
    creator: "George Frideric Handel",
    year: 1742,
    kind: "music",
    fame: 5,
    note: "English-language oratorio with scriptural libretto compiled by Charles Jennens.",
    tags: ["enlightenment"],
  },
  {
    id: "johnson-dictionary",
    title: "A Dictionary of the English Language",
    creator: "Samuel Johnson",
    year: 1755,
    kind: "book",
    fame: 4,
    note: "Landmark lexicographical monument illustrated with literary quotations.",
    tags: ["enlightenment"],
  },
  {
    id: "blue-boy",
    title: "The Blue Boy",
    creator: "Thomas Gainsborough",
    year: 1770,
    kind: "art",
    fame: 4,
    note: "Full-length costume portrait paying homage to Anthony van Dyck.",
    tags: ["enlightenment"],
  },
  {
    id: "songs-of-innocence",
    title: "Songs of Innocence and of Experience",
    creator: "William Blake",
    year: 1794,
    kind: "book",
    fame: 5,
    note: "Hand-illuminated relief etchings pairing contrary states of the human soul.",
    tags: ["romantic"],
  },
  {
    id: "lyrical-ballads",
    title: "Lyrical Ballads",
    creator: "William Wordsworth & Samuel Taylor Coleridge",
    year: 1798,
    kind: "book",
    fame: 5,
    note: "Manifesto collection opening with 'The Rime of the Ancient Mariner'.",
    tags: ["romantic"],
  },
  {
    id: "pride-and-prejudice",
    title: "Pride and Prejudice",
    creator: "Jane Austen",
    year: 1813,
    kind: "book",
    fame: 5,
    note: "Comedy of manners examining marriage, irony, and moral discernment in Regency England.",
    tags: ["romantic"],
  },
  {
    id: "frankenstein",
    title: "Frankenstein; or, The Modern Prometheus",
    creator: "Mary Shelley",
    year: 1818,
    kind: "book",
    fame: 5,
    note: "Gothic philosophical novel conceived during the 1816 Year Without a Summer.",
    tags: ["romantic"],
  },
  {
    id: "ode-to-a-nightingale",
    title: "Ode to a Nightingale",
    creator: "John Keats",
    year: 1819,
    kind: "book",
    fame: 4,
    note: "Meditative Romantic ode contrasting mortal transience with timeless song.",
    tags: ["romantic"],
  },
  {
    id: "hay-wain",
    title: "The Hay Wain",
    creator: "John Constable",
    year: 1821,
    kind: "art",
    fame: 5,
    note: "Six-foot Suffolk Stour valley landscape celebrated at the 1824 Paris Salon.",
    tags: ["romantic"],
  },
  {
    id: "fighting-temeraire",
    title: "The Fighting Temeraire",
    creator: "J. M. W. Turner",
    year: 1839,
    kind: "art",
    fame: 5,
    note: "Luminous elegy showing a Trafalgar warship towed by a steam tug at sunset.",
    tags: ["romantic", "victorian"],
  },
  {
    id: "jane-eyre",
    title: "Jane Eyre",
    creator: "Charlotte Brontë",
    year: 1847,
    kind: "book",
    fame: 5,
    note: "First-person Bildungsroman asserting fierce moral and spiritual autonomy.",
    tags: ["victorian"],
  },
  {
    id: "wuthering-heights",
    title: "Wuthering Heights",
    creator: "Emily Brontë",
    year: 1847,
    kind: "book",
    fame: 5,
    note: "Yorkshire moorland tragedy framed through nested narrators.",
    tags: ["romantic", "victorian"],
  },
  {
    id: "ophelia-millais",
    title: "Ophelia",
    creator: "Sir John Everett Millais",
    year: 1852,
    kind: "art",
    fame: 4,
    note: "Pre-Raphaelite canvas painted en plein air along the Hogsmill River in Surrey.",
    tags: ["victorian"],
  },
  {
    id: "bleak-house",
    title: "Bleak House",
    creator: "Charles Dickens",
    year: 1853,
    kind: "book",
    fame: 5,
    note: "Fog-shrouded indictment of the Court of Chancery and Victorian urban neglect.",
    tags: ["victorian"],
  },
  {
    id: "alice-wonderland",
    title: "Alice’s Adventures in Wonderland",
    creator: "Lewis Carroll",
    year: 1865,
    kind: "book",
    fame: 5,
    note: "Subterranean logic-play illustrated with wood-engravings by John Tenniel.",
    tags: ["victorian"],
  },
  {
    id: "middlemarch",
    title: "Middlemarch",
    creator: "George Eliot",
    year: 1871,
    kind: "book",
    fame: 5,
    note: "Panoramic 'Study of Provincial Life' on the eve of the 1832 Reform Act.",
    tags: ["victorian"],
  },
  {
    id: "mikado",
    title: "The Mikado",
    creator: "W. S. Gilbert & Arthur Sullivan",
    year: 1885,
    kind: "stage",
    fame: 4,
    note: "Savoy comic opera satirising British bureaucracy in distant disguise.",
    tags: ["victorian"],
  },
  {
    id: "importance-of-being-earnest",
    title: "The Importance of Being Earnest",
    creator: "Oscar Wilde",
    year: 1895,
    kind: "stage",
    fame: 5,
    note: "'A Trivial Comedy for Serious People' premiered at St James’s Theatre.",
    tags: ["victorian"],
  },
  {
    id: "enigma-variations",
    title: "Variations on an Original Theme ('Enigma')",
    creator: "Sir Edward Elgar",
    year: 1899,
    kind: "music",
    fame: 5,
    note: "Fourteen orchestral portraits of the composer’s Malvern circle, including 'Nimrod'.",
    tags: ["victorian"],
  },
  {
    id: "planets-holst",
    title: "The Planets, Op. 32",
    creator: "Gustav Holst",
    year: 1918,
    kind: "music",
    fame: 5,
    note: "Seven-movement astrological orchestral suite first heard privately in London.",
    tags: ["modernist"],
  },
  {
    id: "waste-land",
    title: "The Waste Land",
    creator: "T. S. Eliot",
    year: 1922,
    kind: "book",
    fame: 5,
    note: "Fragmented polyphonic poem of post-war disillusionment and mythic renewal.",
    tags: ["modernist"],
  },
  {
    id: "mrs-dalloway",
    title: "Mrs Dalloway",
    creator: "Virginia Woolf",
    year: 1925,
    kind: "book",
    fame: 5,
    note: "Single June day in London rendered through luminous stream of consciousness.",
    tags: ["modernist"],
  },
  {
    id: "thirty-nine-steps",
    title: "The 39 Steps",
    creator: "Alfred Hitchcock",
    year: 1935,
    kind: "film",
    fame: 4,
    note: "British espionage thriller establishing Hitchcock’s 'wrong man' archetype.",
    tags: ["modernist"],
  },
  {
    id: "brief-encounter",
    title: "Brief Encounter",
    creator: "David Lean & Noël Coward",
    year: 1945,
    kind: "film",
    fame: 5,
    note: "Suburban railway romance underscored by Rachmaninoff’s Second Piano Concerto.",
    tags: ["postwar"],
  },
  {
    id: "nineteen-eighty-four",
    title: "Nineteen Eighty-Four",
    creator: "George Orwell",
    year: 1949,
    kind: "book",
    fame: 5,
    note: "Dystopian warning on surveillance, Newspeak, and historical erasure.",
    tags: ["postwar"],
  },
  {
    id: "third-man",
    title: "The Third Man",
    creator: "Carol Reed & Graham Greene",
    year: 1949,
    kind: "film",
    fame: 5,
    note: "Shadow-drenched post-war Vienna noir accompanied by Anton Karas’s zither.",
    tags: ["postwar"],
  },
  {
    id: "lord-of-the-rings",
    title: "The Fellowship of the Ring",
    creator: "J. R. R. Tolkien",
    year: 1954,
    kind: "book",
    fame: 5,
    note: "First volume of Tolkien’s philological legendarium of Middle-earth.",
    tags: ["postwar"],
  },
  {
    id: "look-back-in-anger",
    title: "Look Back in Anger",
    creator: "John Osborne",
    year: 1956,
    kind: "stage",
    fame: 4,
    note: "Royal Court kitchen-sink drama heralding the 'Angry Young Men' generation.",
    tags: ["postwar"],
  },
  {
    id: "war-requiem",
    title: "War Requiem, Op. 66",
    creator: "Benjamin Britten",
    year: 1962,
    kind: "music",
    fame: 4,
    note: "Composed for the consecration of the rebuilt Coventry Cathedral, pairing Latin Mass with Wilfred Owen’s poems.",
    tags: ["postwar"],
  },
  {
    id: "kes",
    title: "Kes",
    creator: "Ken Loach",
    year: 1969,
    kind: "film",
    fame: 4,
    note: "Naturalist Yorkshire portrait of a working-class boy training a kestrel.",
    tags: ["postwar"],
  },
  {
    id: "remains-of-the-day",
    title: "The Remains of the Day",
    creator: "Kazuo Ishiguro",
    year: 1989,
    kind: "book",
    fame: 5,
    note: "Booker-winning interior reckoning of an English butler at Darlington Hall.",
    tags: ["postwar"],
  },
];

/* Decorative Bookcase Spines for The Study */
const STUDY_BOOKS: BookSpine[] = (() => {
  const palette = ["#4a2318", "#1d3b2e", "#263248", "#5c3c1e", "#3d2438", "#2d2219"];
  const shelves = [128, 208, 288, 368];
  const out: BookSpine[] = [];
  let seed = 17;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (const shelfY of shelves) {
    let x = 656;
    while (x < 936) {
      const w = 7 + Math.floor(nextRand() * 7);
      const h = 38 + Math.floor(nextRand() * 26);
      const c = palette[Math.floor(nextRand() * palette.length)];
      const mark = nextRand() > 0.55;
      out.push({ x, y: shelfY - h, w, h, c, mark });
      x += w + 1.5;
    }
  }
  return out;
})();

/* --------------------------------------------------------------------------- Helpers */
function formatYear(year: number): string {
  return year < 0 ? `${Math.abs(year)} BC` : String(year);
}

function formatCentury(year: number): string {
  if (year <= 0) return "Antiquity";
  const c = Math.ceil(year / 100);
  const mod100 = c % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? "th"
      : c % 10 === 1
      ? "st"
      : c % 10 === 2
      ? "nd"
      : c % 10 === 3
      ? "rd"
      : "th";
  return `${c}${suffix} Century`;
}

function getCardSubtitle(card: CultureCard): string {
  return card.creator;
}

function getCardNote(card: CultureCard): string {
  return card.note;
}

function sourceUrl(card: CultureCard): string {
  return (
    card.url ||
    `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(
      `${card.title} ${card.creator}`
    )}`
  );
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickUniqueYears(pool: CultureCard[], count: number): CultureCard[] {
  const shuffled = shuffle(pool);
  const picked: CultureCard[] = [];
  const usedYears = new Set<number>();
  for (const c of shuffled) {
    if (!usedYears.has(c.year)) {
      usedYears.add(c.year);
      picked.push(c);
      if (picked.length === count) break;
    }
  }
  return picked.length >= count ? picked : shuffled.slice(0, count);
}

function buildCallNumber(card: CultureCard): string {
  const prefix =
    card.kind === "book"
      ? "LIT"
      : card.kind === "art"
      ? "ART"
      : card.kind === "music"
      ? "MUS"
      : card.kind === "stage"
      ? "STG"
      : "FLM";
  const num = String(Math.abs(card.year)).padStart(4, "0");
  const code = card.id.slice(0, 3).toUpperCase();
  return `${prefix}-${num}-${code}`;
}

function computeRarity(fame: number, clean: boolean): 1 | 2 | 3 | 4 {
  if (fame >= 5 && clean) return 4;
  if (fame >= 4 && clean) return 3;
  if (clean) return 2;
  return 1;
}

/* --------------------------------------------------------------------------- Main Component */
export function Archivist({ cards = DEFAULT_CARDS }: { cards?: CultureCard[] }) {
  const books = STUDY_BOOKS;

  const [view, setView] = useState<ViewName>("study");
  const [gameMode, setGameMode] = useState<GameMode>("classic");
  const [modePickerOpen, setModePickerOpen] = useState<boolean>(true);

  const guideDialogRef = useRef<HTMLDialogElement | null>(null);
  const drawerDialogRef = useRef<HTMLDialogElement | null>(null);

  const [classicsOnly, setClassicsOnly] = useState<boolean>(true);
  const [showLinkHints, setShowLinkHints] = useState<boolean>(true);
  const [kindFilter, setKindFilter] = useState<CardKind | "all">("all");
  const [drawerFilter, setDrawerFilter] = useState<CardKind | "all">("all");

  const [wrenGesture, setWrenGesture] = useState<boolean>(false);
  const [wrenOpen, setWrenOpen] = useState<boolean>(false);
  const [wrenQuoteIdx, setWrenQuoteIdx] = useState<number>(0);

  const [score, setScore] = useState<number>(0);
  const [seals, setSeals] = useState<number>(3);
  const [records, setRecords] = useState<Record<string, CatalogueRecord>>({});

  /* Mode I: Classical Timeline */
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [activeCard, setActiveCard] = useState<CultureCard | null>(null);
  const [deckQueue, setDeckQueue] = useState<CultureCard[]>([]);
  const [centuryHintActive, setCenturyHintActive] = useState<boolean>(false);
  const [lastFeedback, setLastFeedback] = useState<FeedbackMessage | null>(null);

  /* Mode II: Scrambled Archive */
  const [scrambledCards, setScrambledCards] = useState<CultureCard[]>([]);
  const [selectedSwapIdx, setSelectedSwapIdx] = useState<number | null>(null);
  const [scrambledVerified, setScrambledVerified] = useState<boolean>(false);

  /* Mode III: Curatorial Interpretation */
  const [interpChallenge, setInterpChallenge] = useState<InterpretationChallenge | null>(null);
  const [selectedInterpIds, setSelectedInterpIds] = useState<string[]>([]);
  const [selectedThesisId, setSelectedThesisId] = useState<string | null>(null);
  const [interpSubmitted, setInterpSubmitted] = useState<boolean>(false);
  const [curatorMarginalia, setCuratorMarginalia] = useState<string>("");

  /* Rewards */
  const [reward, setReward] = useState<RewardSummary | null>(null);

  /* Restore catalogue from localStorage */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          records?: Record<string, CatalogueRecord>;
          score?: number;
        };
        if (parsed.records) setRecords(parsed.records);
        if (typeof parsed.score === "number") setScore(parsed.score);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ records, score }));
    } catch {
      // Ignore storage errors
    }
  }, [records, score]);

  const activePool = useMemo(() => {
    const filtered = cards.filter(
      (c) =>
        (!classicsOnly || c.fame >= CLASSIC_FAME) &&
        (kindFilter === "all" || c.kind === kindFilter)
    );
    return filtered.length >= 5 ? filtered : cards;
  }, [cards, classicsOnly, kindFilter]);

  const accessionCard = useCallback((card: CultureCard, clean: boolean) => {
    setRecords((prev) => {
      const existing = prev[card.id];
      const nextRarity = computeRarity(card.fame, clean);
      if (existing) {
        return {
          ...prev,
          [card.id]: {
            ...existing,
            count: existing.count + 1,
            rarity: (Math.max(existing.rarity, nextRarity) as 1 | 2 | 3 | 4),
            misdated: existing.misdated || !clean,
          },
        };
      }
      return {
        ...prev,
        [card.id]: {
          cardId: card.id,
          catNo: buildCallNumber(card),
          rarity: nextRarity,
          count: 1,
          misdated: !clean,
        },
      };
    });
  }, []);

  const startClassicRound = useCallback(
    (poolOverride?: CultureCard[]) => {
      const source = poolOverride && poolOverride.length >= 5 ? poolOverride : activePool;
      const chosen = pickUniqueYears(source, ROUND_TARGET);
      const [anchor, firstActive, ...rest] = chosen;
      setTimeline(anchor ? [{ card: anchor, correct: true }] : []);
      setActiveCard(firstActive ?? null);
      setDeckQueue(rest);
      setSeals(3);
      setCenturyHintActive(false);
      setLastFeedback(null);
      setReward(null);
    },
    [activePool]
  );

  const startScrambledRound = useCallback(
    (poolOverride?: CultureCard[]) => {
      const source = poolOverride && poolOverride.length >= 5 ? poolOverride : activePool;
      const chosen = pickUniqueYears(source, 5);
      let disordered = shuffle(chosen);
      const isSorted = disordered.every((c, i) => i === 0 || disordered[i - 1].year <= c.year);
      if (isSorted && disordered.length > 1) {
        disordered = [...disordered.slice(1), disordered[0]];
      }
      setScrambledCards(disordered);
      setSelectedSwapIdx(null);
      setScrambledVerified(false);
      setSeals(3);
      setLastFeedback(null);
      setReward(null);
    },
    [activePool]
  );

  const startInterpretationRound = useCallback(
    (poolOverride?: CultureCard[]) => {
      const source = poolOverride && poolOverride.length >= 5 ? poolOverride : cards;
      const shuffledBriefs = shuffle(CURATORIAL_BRIEFS);
      let chosenBrief = shuffledBriefs[0];
      let matching = source.filter((c) => c.tags.includes(chosenBrief.tag));
      let distractors = source.filter((c) => !c.tags.includes(chosenBrief.tag));

      for (const b of shuffledBriefs) {
        const m = cards.filter((c) => c.tags.includes(b.tag));
        const d = cards.filter((c) => !c.tags.includes(b.tag));
        if (m.length >= 3 && d.length >= 2) {
          chosenBrief = b;
          matching = m;
          distractors = d;
          break;
        }
      }

      const pickedMatches = shuffle(matching).slice(0, 3);
      const pickedDistractors = shuffle(distractors).slice(0, 2);
      const candidates = shuffle([...pickedMatches, ...pickedDistractors]);

      setInterpChallenge({
        id: chosenBrief.id,
        title: chosenBrief.title,
        brief: chosenBrief.brief,
        candidates,
        matchingIds: new Set(pickedMatches.map((m) => m.id)),
        theses: shuffle(chosenBrief.theses),
      });
      setSelectedInterpIds([]);
      setSelectedThesisId(null);
      setInterpSubmitted(false);
      setCuratorMarginalia("");
      setSeals(3);
      setLastFeedback(null);
      setReward(null);
    },
    [cards]
  );

  /* Initialize a default round on first mount */
  useEffect(() => {
    startClassicRound(cards);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const launchMode = (mode: GameMode) => {
    setGameMode(mode);
    setModePickerOpen(false);
    if (mode === "classic") startClassicRound();
    else if (mode === "scrambled") startScrambledRound();
    else startInterpretationRound();
  };

  const handleWrenClick = () => {
    setWrenGesture(true);
    setWrenOpen(true);
    setWrenQuoteIdx((prev) => (prev + 1) % WREN_QUOTES.length);
  };

  const duplicatesAvailable = useMemo(() => {
    return Object.values(records).reduce((sum, r) => sum + Math.max(0, r.count - 1), 0);
  }, [records]);

  const redeemDuplicatesForHint = () => {
    if (duplicatesAvailable < 2 || centuryHintActive) return;
    setRecords((prev) => {
      let remaining = 2;
      const next: Record<string, CatalogueRecord> = {};
      for (const [id, rec] of Object.entries(prev)) {
        if (remaining > 0 && rec.count > 1) {
          const take = Math.min(remaining, rec.count - 1);
          remaining -= take;
          next[id] = { ...rec, count: rec.count - take };
        } else {
          next[id] = rec;
        }
      }
      return next;
    });
    setCenturyHintActive(true);
    setLastFeedback({
      ok: true,
      text: "Two duplicate index cards traded for a century dating clue.",
    });
  };

  /* Mode I Placement Handler */
  const handlePlaceAtSlot = (slotIdx: number) => {
    if (!activeCard) return;

    const prevCard = slotIdx > 0 ? timeline[slotIdx - 1]?.card : undefined;
    const nextCard = slotIdx < timeline.length ? timeline[slotIdx]?.card : undefined;

    const fitsAfterPrev = !prevCard || prevCard.year <= activeCard.year;
    const fitsBeforeNext = !nextCard || activeCard.year <= nextCard.year;
    const isCorrect = fitsAfterPrev && fitsBeforeNext;

    let trueIndex = timeline.findIndex((entry) => activeCard.year < entry.card.year);
    if (trueIndex === -1) trueIndex = timeline.length;

    const updatedTimeline = [...timeline];
    updatedTimeline.splice(trueIndex, 0, { card: activeCard, correct: isCorrect });
    setTimeline(updatedTimeline);
    accessionCard(activeCard, isCorrect);

    const nextSeals = isCorrect ? seals : Math.max(0, seals - 1);
    if (!isCorrect) setSeals(nextSeals);

    const gained = isCorrect ? (centuryHintActive ? 80 : 120) : 25;
    setScore((s) => s + gained);

    setLastFeedback({
      ok: isCorrect,
      text: isCorrect
        ? `Verified: “${activeCard.title}” belongs in ${formatYear(activeCard.year)} (+${gained} pts).`
        : `Misplaced: “${activeCard.title}” dates to ${formatYear(
            activeCard.year
          )} and has been filed in its rightful place.`,
    });

    setCenturyHintActive(false);

    if (nextSeals === 0 || deckQueue.length === 0) {
      setActiveCard(null);
      setDeckQueue([]);
      const correctCount = updatedTimeline.filter((x) => x.correct).length;
      const totalPts = correctCount * 110 + nextSeals * 40;
      setReward({
        points: totalPts,
        tierLabel:
          correctCount >= ROUND_TARGET
            ? "FIRST FOLIO HONOURS"
            : correctCount >= 3
            ? "SENIOR ARCHIVIST"
            : "APPRENTICE KEEPER",
        relicName:
          correctCount >= ROUND_TARGET
            ? "The Keeper’s Brass Astrolabe"
            : "Wax-Sealed Folio Ledger",
        summary: `You verified ${correctCount} of ${updatedTimeline.length} specimens along the chronological shelf.`,
      });
    } else {
      const [nextUp, ...rest] = deckQueue;
      setActiveCard(nextUp);
      setDeckQueue(rest);
    }
  };

  /* Mode II Scrambled Handlers */
  const handleScrambledCardClick = (idx: number) => {
    if (scrambledVerified) return;
    if (selectedSwapIdx === null) {
      setSelectedSwapIdx(idx);
      return;
    }
    if (selectedSwapIdx === idx) {
      setSelectedSwapIdx(null);
      return;
    }
    setScrambledCards((prev) => {
      const copy = [...prev];
      [copy[selectedSwapIdx], copy[idx]] = [copy[idx], copy[selectedSwapIdx]];
      return copy;
    });
    setSelectedSwapIdx(null);
  };

  const nudgeScrambledCard = (idx: number, delta: -1 | 1) => {
    if (scrambledVerified) return;
    const target = idx + delta;
    if (target < 0 || target >= scrambledCards.length) return;
    setScrambledCards((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
    setSelectedSwapIdx(null);
  };

  const verifyScrambledOrder = () => {
    const sortedRef = [...scrambledCards].sort((a, b) => a.year - b.year);
    let exactMatches = 0;
    scrambledCards.forEach((card, idx) => {
      const ok = sortedRef[idx]?.year === card.year;
      if (ok) exactMatches += 1;
      accessionCard(card, ok);
    });

    setScrambledVerified(true);
    setSelectedSwapIdx(null);
    const earned = exactMatches * 100;
    setScore((s) => s + earned);

    setLastFeedback({
      ok: exactMatches === scrambledCards.length,
      text:
        exactMatches === scrambledCards.length
          ? `Flawless restoration! All ${scrambledCards.length} manuscripts stand in true chronological order (+${earned} pts).`
          : `${exactMatches} of ${scrambledCards.length} specimens stood in their exact chronological positions (+${earned} pts).`,
    });

    setReward({
      points: earned,
      tierLabel:
        exactMatches === scrambledCards.length ? "MASTER RESTORER" : "ARCHIVE RESTORER",
      relicName: "Gilt-Edged Chronology Roll",
      summary: `You restored ${exactMatches} of ${scrambledCards.length} disordered works to their rightful dates.`,
    });
  };

  /* Mode III Interpretation Handlers */
  const toggleInterpCandidate = (id: string) => {
    if (interpSubmitted) return;
    setSelectedInterpIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const submitInterpretation = () => {
    if (!interpChallenge || selectedInterpIds.length < 3 || !selectedThesisId) return;

    const matchedCount = selectedInterpIds.filter((id) =>
      interpChallenge.matchingIds.has(id)
    ).length;
    const chosenThesis = interpChallenge.theses.find((t) => t.id === selectedThesisId);
    const thesisOk = Boolean(chosenThesis?.correct);

    for (const id of selectedInterpIds) {
      const card = interpChallenge.candidates.find((c) => c.id === id);
      if (card) {
        accessionCard(card, interpChallenge.matchingIds.has(id));
      }
    }

    setInterpSubmitted(true);
    const earned = matchedCount * 110 + (thesisOk ? 170 : 0);
    setScore((s) => s + earned);

    setLastFeedback({
      ok: matchedCount === 3 && thesisOk,
      text: `Exhibition published: ${matchedCount}/3 specimens matched the brief and your thesis was ${
        thesisOk ? "sound" : "contested"
      } (+${earned} pts).`,
    });

    setReward({
      points: earned,
      tierLabel: matchedCount === 3 && thesisOk ? "KEEPER OF EXHIBITIONS" : "VISITING CURATOR",
      relicName: "Crimson Gallery Seal",
      summary: `Curated “${interpChallenge.title}” with ${matchedCount} of 3 fitting specimens.`,
    });
  };

  /* Department Counts */
  const literatureCount = timeline.filter(
    (t) => t.card.kind === "book" || t.card.kind === "stage"
  ).length;
  const visualArtCount = timeline.filter((t) => t.card.kind === "art").length;
  const musicFilmCount = timeline.filter(
    (t) => t.card.kind === "music" || t.card.kind === "film"
  ).length;

  const unlockedEntries = useMemo(() => {
    return Object.values(records)
      .map((rec) => {
        const card = cards.find((c) => c.id === rec.cardId);
        return card ? { rec, card } : null;
      })
      .filter((x): x is { rec: CatalogueRecord; card: CultureCard } => Boolean(x))
      .filter((x) => drawerFilter === "all" || x.card.kind === drawerFilter);
  }, [records, cards, drawerFilter]);

  const lockedSampleCards = useMemo(() => {
    return cards
      .filter((c) => !records[c.id])
      .filter((c) => drawerFilter === "all" || c.kind === drawerFilter)
      .slice(0, Math.max(0, 6 - unlockedEntries.length));
  }, [records, cards, drawerFilter, unlockedEntries.length]);

  const totalUnlocked = Object.keys(records).length;

  const modeTitle =
    gameMode === "classic"
      ? "I · CLASSICAL TIMELINE"
      : gameMode === "scrambled"
      ? "II · SCRAMBLED ARCHIVE"
      : "III · CURATORIAL INTERPRETATION";

  return (
    <div
      className={`btm-root ${baskerville.variable} ${cormorant.variable} ${fell.variable} ${mono.variable} ${caveat.variable}`}
    >
      <style>{STYLES}</style>

      {/* Top Navigation */}
      <nav className="btm-tabs" aria-label="Archive navigation">
        <button
          type="button"
          className={view === "study" ? "is-active" : ""}
          onClick={() => setView("study")}
        >
          1 · The Study
        </button>
        <button
          type="button"
          className={view === "desk" ? "is-active" : ""}
          onClick={() => setView("desk")}
        >
          2 · The Desk
        </button>
        <button
          type="button"
          className={view === "rewards" ? "is-active" : ""}
          onClick={() => setView("rewards")}
        >
          3 · Rewards
        </button>
        <button
          type="button"
          className={view === "catalogue" ? "is-active" : ""}
          onClick={() => setView("catalogue")}
        >
          4 · Card Catalogue ({totalUnlocked} / {cards.length})
        </button>
      </nav>

      {/* Dialog: Curator's Guide */}
      <dialog ref={guideDialogRef} className="btm-dialog" aria-labelledby="btm-guide-title">
        <h3 id="btm-guide-title">Curator’s Guide</h3>
        <ol>
          <li>
            <strong>Classical Timeline:</strong> Examine each archival sheet and place it into its
            rightful chronological slot before, between, or after verified works.
          </li>
          <li>
            <strong>Scrambled Archive:</strong> Five works lie disordered upon the desk. Swap
            their positions until they run cleanly from earliest to latest.
          </li>
          <li>
            <strong>Curatorial Interpretation:</strong> Select three specimens matching the
            exhibition brief and pair them with a sound historical thesis.
          </li>
          <li>
            <strong>Card Catalogue:</strong> Verified specimens receive an archival call number.
            Two duplicates may be traded for a century clue.
          </li>
        </ol>
        <form method="dialog" className="btm-dialog-foot">
          <button className="btm-btn">Return to Study</button>
        </form>
      </dialog>

      {/* Dialog: Archive Drawer / Settings */}
      <dialog ref={drawerDialogRef} className="btm-dialog" aria-labelledby="btm-drawer-title">
        <h3 id="btm-drawer-title">Archive Drawer &amp; Filters</h3>
        <label className="btm-check">
          <input
            type="checkbox"
            checked={classicsOnly}
            onChange={(e) => {
              const val = e.target.checked;
              setClassicsOnly(val);
              const nextPool = cards.filter(
                (c) =>
                  (!val || c.fame >= CLASSIC_FAME) &&
                  (kindFilter === "all" || c.kind === kindFilter)
              );
              if (gameMode === "classic") startClassicRound(nextPool);
              else if (gameMode === "scrambled") startScrambledRound(nextPool);
              else startInterpretationRound(nextPool);
            }}
          />
          <span>Canonical works only (recommended)</span>
        </label>
        <label className="btm-check">
          <input
            type="checkbox"
            checked={showLinkHints}
            onChange={(e) => setShowLinkHints(e.target.checked)}
          />
          <span>Show year intervals between timeline cards</span>
        </label>
        <div className="btm-set-row">
          <span>Archive department:</span>
          <div className="btm-pill-group">
            {(["all", "book", "art", "music", "stage", "film"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={kindFilter === k ? "is-active" : ""}
                onClick={() => {
                  setKindFilter(k);
                  const nextPool = cards.filter(
                    (c) =>
                      (!classicsOnly || c.fame >= CLASSIC_FAME) &&
                      (k === "all" || c.kind === k)
                  );
                  if (gameMode === "classic") startClassicRound(nextPool);
                  else if (gameMode === "scrambled") startScrambledRound(nextPool);
                  else startInterpretationRound(nextPool);
                }}
              >
                {k === "all" ? "All Departments" : KIND_LABELS[k]}
              </button>
            ))}
          </div>
        </div>
        <form method="dialog" className="btm-dialog-foot">
          <button className="btm-btn">Done</button>
        </form>
      </dialog>

      {/* =====================================================================
          1. THE STUDY
         ===================================================================== */}
      {view === "study" && (
        <section className="btm-view" aria-label="The Study">
          <div className="btm-room">
            <svg
              className="btm-scene"
              viewBox="0 0 1000 620"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <pattern id="damask" width="56" height="64" patternUnits="userSpaceOnUse">
                  <rect width="56" height="64" fill="#1a2f25" />
                  <path
                    d="M28,6 L40,22 L28,38 L16,22 Z"
                    fill="none"
                    stroke="#2f4f41"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M28,22 C34,30 34,40 28,50 C22,40 22,30 28,22 Z"
                    fill="#23402f"
                    opacity=".9"
                  />
                  <circle cx="0" cy="32" r="5" fill="#2f4f41" />
                  <circle cx="56" cy="32" r="5" fill="#2f4f41" />
                  <circle cx="28" cy="60" r="2" fill="#c89d54" opacity=".35" />
                </pattern>
                <pattern
                  id="hatchInk"
                  width="4"
                  height="4"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(40)"
                >
                  <line x1="0" y1="0" x2="0" y2="4" stroke="#140d07" strokeWidth="0.9" />
                </pattern>
                <pattern
                  id="hatchBrass"
                  width="5"
                  height="5"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(40)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="5"
                    stroke="#c89d54"
                    strokeWidth="0.7"
                    opacity=".35"
                  />
                </pattern>
                <pattern id="brocade" width="12" height="12" patternUnits="userSpaceOnUse">
                  <path
                    d="M6,1 L11,6 L6,11 L1,6 Z"
                    fill="none"
                    stroke="#c89d54"
                    strokeWidth=".6"
                    opacity=".55"
                  />
                  <circle cx="6" cy="6" r=".9" fill="#c89d54" opacity=".6" />
                </pattern>
                <pattern id="chainLinks" width="10" height="12" patternUnits="userSpaceOnUse">
                  <ellipse
                    cx="5"
                    cy="3"
                    rx="2.4"
                    ry="3.2"
                    fill="none"
                    stroke="#c89d54"
                    strokeWidth="1.1"
                  />
                  <ellipse
                    cx="5"
                    cy="9"
                    rx="2.4"
                    ry="3.2"
                    fill="none"
                    stroke="#8f6d34"
                    strokeWidth="1.1"
                  />
                </pattern>
                <linearGradient id="woodDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#3a2214" />
                  <stop offset="1" stopColor="#1a0f08" />
                </linearGradient>
                <linearGradient id="deskTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#16372d" />
                  <stop offset="1" stopColor="#0b1f19" />
                </linearGradient>
                <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2a4c52" />
                  <stop offset="1" stopColor="#0f2226" />
                </linearGradient>
                <linearGradient id="velvet" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#2e0c10" />
                  <stop offset=".45" stopColor="#6b1d24" />
                  <stop offset="1" stopColor="#2e0c10" />
                </linearGradient>
                <linearGradient id="brassG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f6e3b4" />
                  <stop offset=".5" stopColor="#c89d54" />
                  <stop offset="1" stopColor="#6e4d1b" />
                </linearGradient>
                <linearGradient id="jacket" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#3f2a1e" />
                  <stop offset="1" stopColor="#24160f" />
                </linearGradient>
                <linearGradient id="glassLamp" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fef3c7" stopOpacity=".55" />
                  <stop offset=".6" stopColor="#fde68a" stopOpacity=".18" />
                  <stop offset="1" stopColor="#78350f" stopOpacity=".35" />
                </linearGradient>
                <linearGradient id="paintingGlass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity=".12" />
                  <stop offset=".5" stopColor="#fff" stopOpacity="0" />
                  <stop offset="1" stopColor="#fff" stopOpacity=".05" />
                </linearGradient>
                <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#fde68a" stopOpacity=".5" />
                  <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="flame" cx="50%" cy="60%" r="55%">
                  <stop offset="0" stopColor="#fffbeb" />
                  <stop offset=".4" stopColor="#fde68a" />
                  <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="vignette" cx="50%" cy="42%" r="72%">
                  <stop offset=".5" stopColor="#000" stopOpacity="0" />
                  <stop offset="1" stopColor="#000" stopOpacity=".8" />
                </radialGradient>
                <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f3d2b8" />
                  <stop offset="1" stopColor="#e2b898" />
                </linearGradient>
              </defs>

              <rect width="1000" height="620" fill="url(#damask)" />
              <rect width="1000" height="400" fill="#000" opacity=".15" />

              <rect x="0" y="398" width="1000" height="222" fill="url(#woodDark)" />
              <g fill="none" stroke="#4d311c" strokeWidth="3">
                <rect x="24" y="420" width="200" height="170" />
                <rect x="256" y="420" width="200" height="170" />
                <rect x="488" y="420" width="200" height="170" />
              </g>
              <rect x="0" y="396" width="1000" height="5" fill="#6e501e" />

              <rect
                x="66"
                y="64"
                width="232"
                height="300"
                fill="url(#glass)"
                stroke="#2c190e"
                strokeWidth="12"
              />
              <g stroke="#bae6fd" strokeOpacity=".18" strokeWidth="1.2" strokeLinecap="round">
                <line x1="96" y1="90" x2="88" y2="130" />
                <line x1="140" y1="110" x2="132" y2="158" />
                <line x1="210" y1="84" x2="202" y2="124" />
                <line x1="120" y1="200" x2="112" y2="240" />
                <line x1="236" y1="190" x2="226" y2="236" />
                <line x1="170" y1="260" x2="162" y2="300" />
              </g>
              <path d="M70,300 Q120,270 160,300 T 294,290 L294,364 L70,364 Z" fill="#0c1c1f" />
              <line x1="179" y1="64" x2="179" y2="364" stroke="#2c190e" strokeWidth="6" />
              <line x1="66" y1="186" x2="298" y2="186" stroke="#2c190e" strokeWidth="5" />
              <line
                x1="30"
                y1="40"
                x2="334"
                y2="40"
                stroke="#c89d54"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path d="M36,44 C58,130 46,260 70,372 L34,372 Z" fill="url(#velvet)" />
              <path d="M328,44 C306,130 318,260 292,372 L330,372 Z" fill="url(#velvet)" />
              <g stroke="#1a0608" strokeOpacity=".5" strokeWidth="2" fill="none">
                <path d="M50,60 C66,150 58,250 66,360" />
                <path d="M314,60 C298,150 306,250 300,360" />
              </g>

              <rect
                x="322"
                y="88"
                width="112"
                height="150"
                fill="#0d0805"
                stroke="#5a4426"
                strokeWidth="3"
              />
              <rect x="331" y="97" width="94" height="132" fill="#3b2f20" />
              <rect x="331" y="97" width="94" height="132" fill="url(#hatchInk)" opacity=".75" />
              <circle cx="378" cy="150" r="36" fill="none" stroke="#120b06" strokeWidth="1.6" />
              <circle cx="378" cy="150" r="22" fill="none" stroke="#120b06" strokeWidth="1.2" />
              <line x1="378" y1="150" x2="378" y2="114" stroke="#120b06" strokeWidth="1.6" />
              <line x1="378" y1="150" x2="402" y2="164" stroke="#120b06" strokeWidth="2" />
              <g fill="#120b06">
                <circle cx="378" cy="150" r="2" />
                <circle cx="352" cy="120" r="1.3" />
                <circle cx="404" cy="122" r="1.3" />
                <circle cx="352" cy="180" r="1.3" />
                <circle cx="404" cy="180" r="1.3" />
              </g>
              <rect x="331" y="97" width="94" height="132" fill="url(#paintingGlass)" />
              <rect x="331" y="97" width="94" height="132" fill="#000" opacity=".3" />
              <text
                x="378"
                y="222"
                textAnchor="middle"
                fontFamily="IM Fell English,Georgia,serif"
                fontStyle="italic"
                fontSize="10"
                fill="#8a7656"
              >
                An Orrery, engraved 1868
              </text>

              <rect
                x="628"
                y="26"
                width="344"
                height="18"
                fill="#3a2214"
                stroke="#6e501e"
                strokeWidth="2"
              />
              <rect x="640" y="44" width="320" height="356" fill="#120a05" />
              <rect x="640" y="44" width="320" height="356" fill="url(#hatchBrass)" opacity=".3" />
              <g fill="#4d311c">
                <rect x="652" y="128" width="296" height="8" />
                <rect x="652" y="208" width="296" height="8" />
                <rect x="652" y="288" width="296" height="8" />
                <rect x="652" y="368" width="296" height="8" />
                <rect x="640" y="392" width="320" height="8" />
              </g>
              <g id="books">
                {books.map((b, i) => (
                  <g key={i}>
                    <rect
                      x={b.x.toFixed(1)}
                      y={b.y.toFixed(1)}
                      width={b.w.toFixed(1)}
                      height={b.h.toFixed(1)}
                      fill={b.c}
                      stroke="#0f0804"
                      strokeWidth="0.8"
                    />
                    {b.mark && (
                      <rect
                        x={(b.x + b.w / 2 - 0.5).toFixed(1)}
                        y={(b.y + 6).toFixed(1)}
                        width="1"
                        height="3"
                        fill="#c89d54"
                      />
                    )}
                  </g>
                ))}
              </g>

              <circle cx="500" cy="176" r="210" fill="url(#lampGlow)" pointerEvents="none" />
              <g>
                <circle
                  cx="500"
                  cy="4"
                  r="13"
                  fill="url(#brassG)"
                  stroke="#3b2608"
                  strokeWidth="1"
                />
                <circle cx="500" cy="4" r="7" fill="none" stroke="#3b2608" strokeWidth=".8" />
                <g fill="#c89d54">
                  <circle cx="513" cy="4" r="2.2" />
                  <circle cx="509" cy="13" r="2.2" />
                  <circle cx="491" cy="13" r="2.2" />
                  <circle cx="487" cy="4" r="2.2" />
                  <circle cx="500" cy="-6" r="2.2" />
                </g>
                <rect x="495" y="16" width="10" height="96" fill="url(#chainLinks)" />
                <path
                  d="M478,112 Q500,104 522,112 L528,122 L472,122 Z"
                  fill="url(#brassG)"
                  stroke="#3b2608"
                  strokeWidth="1"
                />
                <path
                  d="M480,116 Q500,110 520,116"
                  fill="none"
                  stroke="#fff3c4"
                  strokeWidth=".8"
                  opacity=".6"
                />
                <path
                  d="M472,118 C452,116 444,104 448,94 C452,86 462,88 460,96 C458,102 452,100 452,96"
                  fill="none"
                  stroke="url(#brassG)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <path
                  d="M528,118 C548,116 556,104 552,94 C548,86 538,88 540,96 C542,102 548,100 548,96"
                  fill="none"
                  stroke="url(#brassG)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <polygon
                  points="462,122 538,122 552,200 448,200"
                  fill="url(#glassLamp)"
                  stroke="#c89d54"
                  strokeWidth="1.4"
                />
                <g stroke="#c89d54" strokeLinecap="round">
                  <line x1="462" y1="122" x2="448" y2="200" strokeWidth="2.2" />
                  <line x1="538" y1="122" x2="552" y2="200" strokeWidth="2.2" />
                  <line x1="500" y1="122" x2="500" y2="200" strokeWidth="1.4" />
                  <line x1="481" y1="122" x2="474" y2="200" strokeWidth="1" />
                  <line x1="519" y1="122" x2="526" y2="200" strokeWidth="1" />
                </g>
                <ellipse className="flame" cx="500" cy="164" rx="16" ry="20" fill="url(#flame)" />
                <path d="M500,150 Q504,160 500,172 Q496,160 500,150 Z" fill="#fffbeb" />
                <path
                  d="M440,200 Q500,216 560,200 L556,206 Q500,222 444,206 Z"
                  fill="url(#brassG)"
                  stroke="#3b2608"
                  strokeWidth=".8"
                />
                <path d="M478,206 Q500,218 522,206 L520,214 Q500,224 480,214 Z" fill="#6e4d1b" />
                <ellipse cx="500" cy="224" rx="10" ry="4" fill="url(#brassG)" />
                <circle cx="500" cy="232" r="4" fill="#c89d54" stroke="#3b2608" strokeWidth=".8" />
                <g fill="#ebd09b">
                  <circle cx="458" cy="204" r="2" />
                  <circle cx="542" cy="204" r="2" />
                </g>
              </g>

              {/* Evelyn Wren */}
              <g
                id="wren"
                className={wrenGesture ? "is-gesture" : ""}
                role="button"
                tabIndex={0}
                aria-label="Evelyn Wren — click to hear the Keeper’s counsel"
                onClick={handleWrenClick}
                onKeyDown={(e: ReactKeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleWrenClick();
                  }
                }}
                onAnimationEnd={() => setWrenGesture(false)}
              >
                <rect className="wren-hit" x="390" y="180" width="220" height="270" />

                <g className="armL">
                  <line
                    x1="438"
                    y1="338"
                    x2="422"
                    y2="400"
                    stroke="#2b1c14"
                    strokeWidth="24"
                    strokeLinecap="round"
                  />
                  <line
                    x1="436"
                    y1="344"
                    x2="426"
                    y2="390"
                    stroke="#3f2a1e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity=".6"
                  />
                </g>
                <g className="forearmL">
                  <line
                    x1="422"
                    y1="400"
                    x2="414"
                    y2="434"
                    stroke="#2b1c14"
                    strokeWidth="20"
                    strokeLinecap="round"
                  />
                  <line x1="418" y1="422" x2="410" y2="428" stroke="#f4ebd9" strokeWidth="7" />
                  <ellipse
                    cx="412"
                    cy="442"
                    rx="7"
                    ry="9"
                    fill="url(#skin)"
                    stroke="#b38466"
                    strokeWidth=".6"
                  />
                  <path
                    d="M408,446 Q412,450 417,446"
                    fill="none"
                    stroke="#b38466"
                    strokeWidth=".7"
                  />
                  <line
                    x1="412"
                    y1="440"
                    x2="386"
                    y2="404"
                    stroke="#22190f"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M386,404 C380,398 376,390 382,384 C390,392 392,398 386,404 Z"
                    fill="#f1e6cc"
                    stroke="#8a7456"
                    strokeWidth=".6"
                  />
                </g>

                <g className="torso">
                  <path
                    d="M426,340 C434,302 466,290 500,290 C534,290 566,302 574,340 L590,440 L410,440 Z"
                    fill="url(#jacket)"
                    stroke="#140b06"
                    strokeWidth="2"
                  />
                  <path
                    d="M458,296 L474,334 L452,420 L440,380 Z"
                    fill="#241610"
                    stroke="#0c0604"
                    strokeWidth="1"
                  />
                  <path
                    d="M542,296 L526,334 L548,420 L560,380 Z"
                    fill="#241610"
                    stroke="#0c0604"
                    strokeWidth="1"
                  />
                  <path
                    d="M464,298 L536,298 L532,440 L468,440 Z"
                    fill="#163c31"
                    stroke="#c89d54"
                    strokeWidth="1.2"
                  />
                  <path d="M464,298 L536,298 L532,440 L468,440 Z" fill="url(#brocade)" />
                  <path
                    d="M470,302 L530,302 L527,436 L473,436 Z"
                    fill="none"
                    stroke="#c89d54"
                    strokeWidth=".6"
                    opacity=".6"
                  />
                  <g fill="#ebd09b" stroke="#6e4d1b" strokeWidth=".6">
                    <circle cx="500" cy="336" r="2.8" />
                    <circle cx="500" cy="366" r="2.8" />
                    <circle cx="500" cy="396" r="2.8" />
                    <circle cx="500" cy="426" r="2.8" />
                  </g>
                  <rect
                    x="516"
                    y="372"
                    width="16"
                    height="12"
                    rx="1"
                    fill="#0c1f19"
                    stroke="#c89d54"
                    strokeWidth=".8"
                  />
                  <path
                    d="M464,350 Q500,392 536,350"
                    fill="none"
                    stroke="#ebd09b"
                    strokeWidth="1.2"
                    strokeDasharray="2.5 1.5"
                  />
                  <rect
                    x="528"
                    y="354"
                    width="10"
                    height="14"
                    rx="1.5"
                    fill="#7c2424"
                    stroke="#ebd09b"
                    strokeWidth=".9"
                  />
                  <path
                    d="M472,296 C480,286 520,286 528,296 L532,304 L500,334 L468,304 Z"
                    fill="#f4ebd9"
                    stroke="#8a7456"
                    strokeWidth=".8"
                  />
                  <g fill="#f4ebd9" stroke="#b9a27a" strokeWidth=".4">
                    <circle cx="476" cy="300" r="2" />
                    <circle cx="484" cy="296" r="2" />
                    <circle cx="492" cy="294" r="2" />
                    <circle cx="500" cy="293" r="2" />
                    <circle cx="508" cy="294" r="2" />
                    <circle cx="516" cy="296" r="2" />
                    <circle cx="524" cy="300" r="2" />
                  </g>
                  <path
                    d="M500,326 L490,320 L494,332 Z M500,326 L510,320 L506,332 Z"
                    fill="#1d3a2f"
                    stroke="#0c1612"
                    strokeWidth=".6"
                  />
                  <ellipse
                    cx="500"
                    cy="344"
                    rx="6"
                    ry="7"
                    fill="#7c2424"
                    stroke="#ebd09b"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M497,341 Q500,338 503,342 L502,347 Q499,349 497,347 Z"
                    fill="#f4ebd9"
                  />
                  <path d="M490,258 L510,258 L512,298 L488,298 Z" fill="url(#skin)" />
                </g>

                <g className="armR">
                  <line
                    x1="562"
                    y1="338"
                    x2="578"
                    y2="400"
                    stroke="#2b1c14"
                    strokeWidth="24"
                    strokeLinecap="round"
                  />
                  <line
                    x1="566"
                    y1="344"
                    x2="574"
                    y2="390"
                    stroke="#3f2a1e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity=".6"
                  />
                </g>
                <g className="forearmR">
                  <line
                    x1="578"
                    y1="400"
                    x2="588"
                    y2="434"
                    stroke="#2b1c14"
                    strokeWidth="20"
                    strokeLinecap="round"
                  />
                  <line x1="582" y1="422" x2="592" y2="428" stroke="#f4ebd9" strokeWidth="7" />
                  <ellipse
                    cx="592"
                    cy="442"
                    rx="7"
                    ry="9"
                    fill="url(#skin)"
                    stroke="#b38466"
                    strokeWidth=".6"
                    transform="rotate(20 592 442)"
                  />
                  <path
                    d="M588,448 Q594,452 599,446"
                    fill="none"
                    stroke="#b38466"
                    strokeWidth=".7"
                  />
                  <line
                    x1="596"
                    y1="436"
                    x2="614"
                    y2="418"
                    stroke="#4a2314"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="620"
                    cy="410"
                    r="14"
                    fill="#bae6fd"
                    fillOpacity=".22"
                    stroke="#c89d54"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="620"
                    cy="410"
                    r="11"
                    fill="none"
                    stroke="#ebd09b"
                    strokeWidth=".8"
                  />
                  <path
                    d="M612,402 Q616,398 622,400"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity=".7"
                  />
                </g>

                <g className="head">
                  <circle
                    cx="500"
                    cy="186"
                    r="17"
                    fill="#462014"
                    stroke="#260f08"
                    strokeWidth="1"
                  />
                  <path
                    d="M490,172 Q500,166 510,172"
                    fill="none"
                    stroke="#6b3423"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M487,181 Q500,176 513,181"
                    fill="none"
                    stroke="#6b3423"
                    strokeWidth="1"
                    opacity=".7"
                  />
                  <path
                    d="M478,192 L522,180"
                    stroke="#c89d54"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="522" cy="180" r="2.2" fill="#ebd09b" />
                  <path
                    d="M466,236 C464,212 478,194 500,194 C522,194 536,212 534,236 C534,262 520,276 500,276 C480,276 466,262 466,236 Z"
                    fill="url(#skin)"
                    stroke="#b38466"
                    strokeWidth="1.1"
                  />
                  <ellipse cx="478" cy="252" rx="7" ry="4" fill="#e8a090" opacity=".35" />
                  <ellipse cx="522" cy="252" rx="7" ry="4" fill="#e8a090" opacity=".35" />
                  <path
                    d="M464,232 C462,204 478,192 500,192 C522,192 538,204 536,232 C530,218 516,208 500,208 C486,208 472,218 464,232 Z"
                    fill="#462014"
                  />
                  <path
                    d="M478,206 Q492,200 500,212"
                    fill="none"
                    stroke="#6b3423"
                    strokeWidth="1"
                    opacity=".7"
                  />
                  <path
                    d="M522,206 Q508,200 500,212"
                    fill="none"
                    stroke="#6b3423"
                    strokeWidth="1"
                    opacity=".7"
                  />
                  <ellipse
                    cx="535"
                    cy="240"
                    rx="4"
                    ry="6"
                    fill="#ecc4a6"
                    stroke="#b38466"
                    strokeWidth=".8"
                  />
                  <circle cx="535" cy="249" r="2.2" fill="#ebd09b" />
                  <path
                    d="M472,222 Q482,215 492,221"
                    fill="none"
                    stroke="#462014"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M508,221 Q518,215 528,222"
                    fill="none"
                    stroke="#462014"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="484"
                    cy="234"
                    rx="5"
                    ry="3.2"
                    fill="#f8f4ec"
                    stroke="#8a7456"
                    strokeWidth=".6"
                  />
                  <ellipse
                    cx="516"
                    cy="234"
                    rx="5"
                    ry="3.2"
                    fill="#f8f4ec"
                    stroke="#8a7456"
                    strokeWidth=".6"
                  />
                  <circle cx="484" cy="234" r="2.2" fill="#5a3a22" />
                  <circle cx="516" cy="234" r="2.2" fill="#5a3a22" />
                  <circle cx="484" cy="234" r="1.1" fill="#1e293b" />
                  <circle cx="516" cy="234" r="1.1" fill="#1e293b" />
                  <circle cx="484.8" cy="233.2" r=".6" fill="#ffffff" />
                  <circle cx="516.8" cy="233.2" r=".6" fill="#ffffff" />
                  <path
                    d="M478,231 Q484,228 490,231"
                    fill="none"
                    stroke="#3a2212"
                    strokeWidth="1"
                  />
                  <path
                    d="M510,231 Q516,228 522,231"
                    fill="none"
                    stroke="#3a2212"
                    strokeWidth="1"
                  />
                  <path
                    d="M500,238 Q503,250 499,256 Q503,258 507,256"
                    fill="none"
                    stroke="#b38466"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M492,266 Q496,263 500,264 Q504,263 508,266 Q500,270 492,266 Z"
                    fill="#9b3a3a"
                  />
                  <path
                    d="M492,266 Q500,272 508,266"
                    fill="none"
                    stroke="#6a2020"
                    strokeWidth=".8"
                  />
                  <circle
                    cx="484"
                    cy="234"
                    r="9.5"
                    fill="none"
                    stroke="#ebd09b"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="516"
                    cy="234"
                    r="9.5"
                    fill="none"
                    stroke="#ebd09b"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M493.5,232 Q500,228 506.5,232"
                    fill="none"
                    stroke="#ebd09b"
                    strokeWidth="1.4"
                  />
                  <line
                    x1="474.5"
                    y1="232"
                    x2="466"
                    y2="230"
                    stroke="#ebd09b"
                    strokeWidth="1.1"
                  />
                  <line
                    x1="525.5"
                    y1="232"
                    x2="534"
                    y2="230"
                    stroke="#ebd09b"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M480,262 Q500,284 520,262"
                    fill="none"
                    stroke="#b38466"
                    strokeWidth=".8"
                    opacity=".5"
                  />
                </g>
              </g>

              <rect x="0" y="440" width="1000" height="60" fill="url(#deskTop)" />
              <rect x="0" y="440" width="1000" height="3" fill="#c89d54" />
              <rect x="0" y="497" width="1000" height="3" fill="#6e501e" />
              <rect x="0" y="500" width="1000" height="120" fill="#1a0f08" />
              <g fill="none" stroke="#4d311c" strokeWidth="2.5">
                <rect x="40" y="520" width="170" height="80" />
                <rect x="230" y="520" width="170" height="80" />
                <rect x="600" y="520" width="170" height="80" />
                <rect x="790" y="520" width="170" height="80" />
              </g>
              <g fill="#c89d54">
                <circle cx="125" cy="560" r="3" />
                <circle cx="315" cy="560" r="3" />
                <circle cx="685" cy="560" r="3" />
                <circle cx="875" cy="560" r="3" />
              </g>

              <rect width="1000" height="620" fill="url(#vignette)" pointerEvents="none" />
            </svg>

            {/* Title Card / Plaque: ARCHIVIST */}
            <header className="btm-title-plaque">
              <div className="btm-plaque-kicker">BRITISH CULTURAL ARCHIVE · EST. 1868</div>
              <h1>Archivist</h1>
              <p>Chronicles of British Letters, Art, Stage &amp; Screen</p>
            </header>

            {/* Evelyn Wren Counsel */}
            {wrenOpen && (
              <div className="btm-wren-note" role="status">
                <div className="btm-wren-note-head">
                  <span>KEEPER EVELYN WREN</span>
                  <button
                    type="button"
                    className="btm-wren-close"
                    aria-label="Close counsel note"
                    onClick={() => setWrenOpen(false)}
                  >
                    ×
                  </button>
                </div>
                <p>{WREN_QUOTES[wrenQuoteIdx]}</p>
              </div>
            )}

            {/* 4 Docked Action Cards Below the Counter */}
            <div className="btm-counter-dock">
              <button
                type="button"
                className="btm-dock-card"
                onClick={() => {
                  setModePickerOpen(true);
                  setView("desk");
                }}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <path
                      d="M12,56 L12,18 Q34,12 55,22 Q76,12 98,18 L98,56 Q76,49 55,60 Q34,49 12,56 Z"
                      fill="#f1e6cc"
                      stroke="#c89d54"
                      strokeWidth="2.4"
                    />
                    <line x1="55" y1="22" x2="55" y2="60" stroke="#8f6d34" strokeWidth="2" />
                    <polygon points="52,60 58,60 58,70 55,66 52,70" fill="#991b1b" />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Enter the Archive</strong>
                  <em>Select Expedition Mode</em>
                </span>
              </button>

              <button
                type="button"
                className="btm-dock-card"
                onClick={() => guideDialogRef.current?.showModal()}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <rect
                      x="24"
                      y="12"
                      width="62"
                      height="48"
                      rx="2"
                      fill="#e4d3ae"
                      stroke="#c89d54"
                      strokeWidth="2.4"
                    />
                    <line x1="34" y1="24" x2="76" y2="24" stroke="#5a4a36" strokeWidth="2" />
                    <line x1="34" y1="33" x2="68" y2="33" stroke="#5a4a36" strokeWidth="1.6" />
                    <circle cx="72" cy="46" r="9" fill="#8c2323" stroke="#ebd09b" />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Curator’s Guide</strong>
                  <em>Rules of the Archive</em>
                </span>
              </button>

              <button
                type="button"
                className="btm-dock-card"
                onClick={() => setView("catalogue")}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <rect
                      x="18"
                      y="10"
                      width="74"
                      height="54"
                      rx="2"
                      fill="#3a2112"
                      stroke="#c89d54"
                      strokeWidth="2.4"
                    />
                    <rect
                      x="24"
                      y="16"
                      width="29"
                      height="19"
                      fill="#26150b"
                      stroke="#8f6d34"
                    />
                    <rect
                      x="57"
                      y="16"
                      width="29"
                      height="19"
                      fill="#26150b"
                      stroke="#8f6d34"
                    />
                    <rect
                      x="24"
                      y="39"
                      width="29"
                      height="19"
                      fill="#26150b"
                      stroke="#8f6d34"
                    />
                    <rect
                      x="57"
                      y="39"
                      width="29"
                      height="19"
                      fill="#26150b"
                      stroke="#8f6d34"
                    />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Card Catalogue</strong>
                  <em>
                    Collection · {totalUnlocked} / {cards.length}
                  </em>
                </span>
              </button>

              <button
                type="button"
                className="btm-dock-card"
                onClick={() => drawerDialogRef.current?.showModal()}
              >
                <span className="btm-dock-art">
                  <svg width="76" height="50" viewBox="0 0 110 72" aria-hidden="true">
                    <rect
                      x="14"
                      y="18"
                      width="82"
                      height="38"
                      rx="2"
                      fill="#2e1a0e"
                      stroke="#c89d54"
                      strokeWidth="2.4"
                    />
                    <path
                      d="M44,37 Q55,44 66,37"
                      fill="none"
                      stroke="#ebd09b"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className="btm-dock-text">
                  <strong>Archive Drawer</strong>
                  <em>Settings &amp; Filters</em>
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          2. THE DESK
         ===================================================================== */}
      {view === "desk" && (
        <section className="btm-view" aria-label="The Desk">
          <div className="btm-desk">
            <svg
              className={`btm-desk-bg ${
                modePickerOpen ? "is-dimmed-picker" : "is-dimmed-play"
              }`}
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 1000 620"
              preserveAspectRatio="xMidYMid slice"
              role="img"
              aria-label="A dim Victorian study: a wall of archive shelving, a framed picture, a green fabric lamp, an ink bottle and quill, a leather-topped walnut desk with a teapot and a glass set aside."
            >
              <defs>
                <pattern id="desk-damask" width="44" height="44" patternUnits="userSpaceOnUse">
                  <path
                    d="M22 4 L40 22 L22 40 L4 22 Z"
                    fill="none"
                    stroke="#4a3520"
                    strokeWidth="1.2"
                    opacity="0.55"
                  />
                  <circle cx="22" cy="22" r="2" fill="#4a3520" opacity="0.5" />
                </pattern>
                <radialGradient
                  id="desk-wallGlow"
                  gradientUnits="userSpaceOnUse"
                  cx="200"
                  cy="380"
                  r="460"
                >
                  <stop offset="0%" stopColor="#f2b544" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#f2b544" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="desk-lampGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f2b544" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#f2b544" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="desk-deskTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5e3d22" />
                  <stop offset="100%" stopColor="#8a5e36" />
                </linearGradient>
                <linearGradient id="desk-leather" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2a4f3a" />
                  <stop offset="100%" stopColor="#1a3324" />
                </linearGradient>
                <linearGradient id="desk-shade" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#22503a" />
                  <stop offset="50%" stopColor="#3a7a56" />
                  <stop offset="100%" stopColor="#22503a" />
                </linearGradient>
              </defs>

              <rect width="1000" height="470" fill="#2a1d12" />
              <rect width="1000" height="470" fill="url(#desk-damask)" opacity="0.6" />
              <rect x="24" y="40" width="302" height="402" fill="#3b2614" />
              <rect x="36" y="52" width="278" height="378" fill="#241409" />
              <rect x="30" y="130" width="290" height="6" fill="#5a3a20" />
              <rect x="30" y="210" width="290" height="6" fill="#5a3a20" />
              <rect x="30" y="290" width="290" height="6" fill="#5a3a20" />
              <rect x="30" y="370" width="290" height="6" fill="#5a3a20" />
              <rect x="30" y="430" width="290" height="6" fill="#5a3a20" />

              <rect x="674" y="40" width="302" height="402" fill="#3b2614" />
              <rect x="686" y="52" width="278" height="378" fill="#241409" />
              <rect x="680" y="130" width="290" height="6" fill="#5a3a20" />
              <rect x="680" y="210" width="290" height="6" fill="#5a3a20" />
              <rect x="680" y="290" width="290" height="6" fill="#5a3a20" />
              <rect x="680" y="370" width="290" height="6" fill="#5a3a20" />
              <rect x="680" y="430" width="290" height="6" fill="#5a3a20" />

              <rect x="328" y="294" width="344" height="148" fill="#3b2614" />
              <rect x="340" y="306" width="320" height="124" fill="#241409" />
              <rect x="334" y="350" width="332" height="6" fill="#5a3a20" />
              <rect x="334" y="430" width="332" height="6" fill="#5a3a20" />
              <rect width="1000" height="470" fill="url(#desk-wallGlow)" />

              <rect x="380" y="90" width="240" height="180" fill="#6b4f22" />
              <rect x="394" y="104" width="212" height="152" fill="#2a2016" />
              <path
                d="M394 230 Q460 170 520 210 T606 200 L606 256 L394 256 Z"
                fill="#3d2f1c"
                opacity="0.9"
              />
              <circle cx="540" cy="150" r="14" fill="#8a6a3a" opacity="0.7" />
              <rect x="440" y="276" width="120" height="22" fill="#6b4f22" />
              <text
                x="500"
                y="292"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontSize="13"
                fontStyle="italic"
                fill="#f1e6c9"
              >
                Mill Lane, 1868
              </text>

              <rect y="470" width="1000" height="14" fill="#140d07" />
              <rect y="484" width="1000" height="136" fill="#1e140b" />
              <ellipse cx="500" cy="616" rx="430" ry="8" fill="#000" opacity="0.5" />

              <polygon points="84,560 118,560 112,612 88,612" fill="#2a170a" />
              <polygon points="882,560 916,560 912,612 888,612" fill="#2a170a" />
              <rect
                x="80"
                y="528"
                width="840"
                height="34"
                fill="#3a2412"
                stroke="#2a170a"
                strokeWidth="1"
              />
              <rect
                x="110"
                y="534"
                width="220"
                height="22"
                rx="2"
                fill="#2e1b0d"
                stroke="#5a3a20"
              />
              <rect
                x="350"
                y="534"
                width="300"
                height="22"
                rx="2"
                fill="#2e1b0d"
                stroke="#5a3a20"
              />
              <rect
                x="670"
                y="534"
                width="220"
                height="22"
                rx="2"
                fill="#2e1b0d"
                stroke="#5a3a20"
              />
              <circle cx="220" cy="545" r="4" fill="#c9a050" />
              <circle cx="500" cy="545" r="4" fill="#c9a050" />
              <circle cx="780" cy="545" r="4" fill="#c9a050" />

              <rect x="190" y="424" width="620" height="6" fill="#000" opacity="0.45" />
              <polygon
                points="190.0,430.0 810.0,430.0 920.0,528.0 80.0,528.0"
                fill="url(#desk-deskTop)"
                stroke="#6a4a28"
                strokeWidth="1.5"
              />
              <line
                x1="80"
                y1="528"
                x2="920"
                y2="528"
                stroke="#9a7444"
                strokeWidth="3"
                opacity="0.7"
              />

              <polygon
                points="252.7,443.7 747.3,443.7 805.8,512.3 194.2,512.3"
                fill="url(#desk-leather)"
                stroke="#c9a050"
                strokeWidth="1.5"
              />
              <polygon
                points="275.7,447.6 724.3,447.6 770.6,508.4 229.4,508.4"
                fill="none"
                stroke="#c9a050"
                strokeWidth="0.8"
                opacity="0.6"
              />

              <polygon points="500.0,453.5 661.5,453.5 679.4,486.8 500.0,486.8" fill="#e0d3ad" />
              <polygon
                points="527.4,459.4 692.1,459.4 713.0,492.7 530.4,492.7"
                fill="#efe4c4"
                stroke="#b9ab88"
                strokeWidth="0.6"
              />
              <ellipse cx="650.4" cy="488.8" rx="9" ry="6" fill="#8a1f1f" />

              <rect
                x="310"
                y="465"
                width="40"
                height="40"
                rx="6"
                fill="#17402e"
                stroke="#3b6a50"
                strokeWidth="1.5"
              />
              <rect x="317" y="482" width="26" height="12" fill="#e6d7b0" opacity="0.8" />
              <text
                x="330"
                y="491"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontSize="7"
                fill="#2a1a0c"
              >
                INK
              </text>
              <rect
                x="322"
                y="450"
                width="16"
                height="16"
                fill="#17402e"
                stroke="#3b6a50"
                strokeWidth="1.5"
              />
              <rect x="318" y="442" width="24" height="9" rx="2" fill="#b08a3e" />
              <line
                x1="328"
                y1="444"
                x2="392"
                y2="296"
                stroke="#d8cdb0"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M328 444 Q350 378 392 296 Q378 338 370 386 Q356 430 328 444 Z"
                fill="#efe6cf"
                stroke="#b9ab88"
                strokeWidth="0.8"
              />

              <ellipse cx="200" cy="452" rx="120" ry="30" fill="url(#desk-lampGlow)" />
              <ellipse cx="200" cy="462" rx="24" ry="6" fill="#8a6a2e" />
              <rect x="196" y="400" width="8" height="62" fill="#b08a3e" />
              <path
                d="M166 342 L140 398 Q200 412 260 398 L234 342 Z"
                fill="url(#desk-shade)"
              />
              <ellipse
                cx="200"
                cy="342"
                rx="34"
                ry="7"
                fill="#2a5a40"
                stroke="#1a3a28"
              />
              <ellipse
                cx="200"
                cy="398"
                rx="60"
                ry="10"
                fill="none"
                stroke="#b08a3e"
                strokeWidth="3"
              />
              <rect x="198" y="326" width="4" height="12" fill="#b08a3e" />
              <circle cx="200" cy="324" r="5" fill="#c9a050" />

              <ellipse cx="770" cy="452" rx="40" ry="6" fill="#8a6a2e" />
              <path
                d="M744 452 Q740 404 770 398 Q800 404 796 452 Z"
                fill="#3d2418"
                stroke="#2a1a0c"
              />
              <ellipse cx="770" cy="398" rx="13" ry="3.5" fill="#4a2e1c" />
              <circle cx="770" cy="391" r="4" fill="#b08a3e" />
              <g
                className="steam"
                fill="none"
                stroke="#d9d2c0"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M766 384 Q760 372 766 360 Q772 348 766 336" />
                <path d="M776 380 Q782 368 776 356 Q770 344 776 332" />
              </g>
            </svg>

            {/* HUD */}
            <div className="btm-hud">
              <div className="btm-hud-left">
                <span className="btm-pill">{modeTitle}</span>
                <button
                  type="button"
                  className="btm-btn-outline-light"
                  onClick={() => setModePickerOpen((v) => !v)}
                >
                  {modePickerOpen ? "Resume Desk" : "Switch Mode"}
                </button>
              </div>
              <div className="btm-hud-right">
                <span className="btm-pill">
                  SCORE {score} · {"◈".repeat(seals) + "◇".repeat(3 - seals)}
                </span>
                <button
                  type="button"
                  className="btm-btn-sm"
                  onClick={() => launchMode(gameMode)}
                >
                  New Case ↻
                </button>
              </div>
            </div>

            {/* FOREGROUND: 3 GAME MODE SELECTION CARDS */}
            {modePickerOpen ? (
              <div
                className="btm-mode-overlay"
                role="region"
                aria-label="Choose an expedition mode"
              >
                <div className="btm-mode-heading">
                  <small>SELECT ARCHIVAL EXPEDITION</small>
                  <h2>Choose Your Mode of Inquiry</h2>
                </div>

                <div className="btm-mode-grid">
                  <button
                    type="button"
                    className={`btm-mode-card ${gameMode === "classic" ? "is-current" : ""}`}
                    onClick={() => launchMode("classic")}
                  >
                    <span className="btm-pin" aria-hidden="true" />
                    <div className="btm-mode-num">EXPEDITION I · CHRONOLOGY</div>
                    <h3>Classical Timeline</h3>
                    <p>
                      Draw undated British works one by one from the archive folio and place each
                      specimen into its rightful slot along a growing chronological line.
                    </p>
                    <span className="btm-mode-cta">Begin Classical Timeline →</span>
                  </button>

                  <button
                    type="button"
                    className={`btm-mode-card ${gameMode === "scrambled" ? "is-current" : ""}`}
                    onClick={() => launchMode("scrambled")}
                  >
                    <span className="btm-pin" aria-hidden="true" />
                    <div className="btm-mode-num">EXPEDITION II · RESTORATION</div>
                    <h3>Scrambled Archive</h3>
                    <p>
                      Five displaced works lie disordered across the desk. Swap and reorder the
                      manuscripts until the entire sequence runs cleanly from earliest to latest.
                    </p>
                    <span className="btm-mode-cta">Restore Scrambled Order →</span>
                  </button>

                  <button
                    type="button"
                    className={`btm-mode-card ${
                      gameMode === "interpretation" ? "is-current" : ""
                    }`}
                    onClick={() => launchMode("interpretation")}
                  >
                    <span className="btm-pin" aria-hidden="true" />
                    <div className="btm-mode-num">EXPEDITION III · SYNTHESIS</div>
                    <h3>Curatorial Interpretation</h3>
                    <p>
                      Examine five candidate works against a scholarly exhibition brief, select the
                      three matching specimens, and defend a historical thesis.
                    </p>
                    <span className="btm-mode-cta">Curate Interpretation →</span>
                  </button>
                </div>
              </div>
            ) : (
              /* ACTIVE DESK WORKSPACE */
              <div className="btm-desk-stage">
                {/* MODE I: CLASSICAL TIMELINE */}
                {gameMode === "classic" && (
                  <>
                    {activeCard ? (
                      <article className="btm-paper btm-active-doc is-worn">
                        <span className="btm-pin" aria-hidden="true" />
                        <div className="btm-active-head">
                          <small>
                            Unfiled Specimen · {KIND_LABELS[activeCard.kind]} ({timeline.length}/
                            {ROUND_TARGET})
                          </small>
                          <span className="btm-year-mystery">
                            {centuryHintActive ? formatCentury(activeCard.year) : "YEAR: ????"}
                          </span>
                        </div>
                        <h4>{activeCard.title}</h4>
                        <p className="btm-doc-author">{getCardSubtitle(activeCard)}</p>
                        <p>{getCardNote(activeCard)}</p>

                        <div className="btm-active-actions">
                          <span className="btm-scrawl-inline">
                            Where on the timeline does it belong?
                          </span>
                          {duplicatesAvailable >= 2 && !centuryHintActive && (
                            <button
                              type="button"
                              className="btm-hint-btn"
                              onClick={redeemDuplicatesForHint}
                            >
                              Trade 2 duplicates for century
                            </button>
                          )}
                        </div>
                      </article>
                    ) : (
                      <div className="btm-round-done-banner">
                        <div>
                          <small>TIMELINE COMPLETE</small>
                          <h3>All specimens in this expedition have been filed</h3>
                        </div>
                        <button
                          type="button"
                          className="btm-btn"
                          onClick={() => setView("rewards")}
                        >
                          Inspect Rewards →
                        </button>
                      </div>
                    )}

                    {lastFeedback && (
                      <div
                        className={`btm-feedback ${lastFeedback.ok ? "is-ok" : "is-err"}`}
                        role="status"
                      >
                        {lastFeedback.text}
                      </div>
                    )}

                    <div className="btm-timeline-wrap" aria-label="Chronological timeline">
                      <div className="btm-timeline-track">
                        {activeCard && timeline.length > 0 && (
                          <button
                            type="button"
                            className="btm-tl-slot"
                            onClick={() => handlePlaceAtSlot(0)}
                            title={`Place before ${formatYear(timeline[0].card.year)}`}
                          >
                            <span>+</span>
                            <em>Before {formatYear(timeline[0].card.year)}</em>
                          </button>
                        )}

                        {timeline.map((item, idx) => {
                          const nextItem = timeline[idx + 1];
                          const spanYears = nextItem
                            ? nextItem.card.year - item.card.year
                            : null;

                          return (
                            <div key={item.card.id} className="btm-tl-node">
                              <article
                                className="btm-paper btm-tl-card"
                                style={{
                                  transform: `rotate(${idx % 2 === 0 ? -1.1 : 1.1}deg)`,
                                }}
                              >
                                <span className="btm-pin" aria-hidden="true" />
                                <div className="btm-tl-year">{formatYear(item.card.year)}</div>
                                <small>{KIND_LABELS[item.card.kind]}</small>
                                <h4>{item.card.title}</h4>
                                <p>{getCardSubtitle(item.card)}</p>
                                <span
                                  className={
                                    item.correct ? "btm-stamp-ok-sm" : "btm-stamp-err-sm"
                                  }
                                >
                                  {item.correct ? "VERIFIED" : "CORRECTED"}
                                </span>
                              </article>

                              {nextItem && (
                                <div className="btm-tl-bridge">
                                  {showLinkHints && spanYears !== null && (
                                    <span className="btm-span-tag">+{spanYears} yrs</span>
                                  )}
                                  {activeCard ? (
                                    <button
                                      type="button"
                                      className="btm-tl-slot"
                                      onClick={() => handlePlaceAtSlot(idx + 1)}
                                      title={`Place between ${formatYear(
                                        item.card.year
                                      )} and ${formatYear(nextItem.card.year)}`}
                                    >
                                      <span>+</span>
                                      <em>
                                        {formatYear(item.card.year)}–
                                        {formatYear(nextItem.card.year)}
                                      </em>
                                    </button>
                                  ) : (
                                    <span className="btm-tl-dash" aria-hidden="true" />
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {activeCard && timeline.length > 0 && (
                          <button
                            type="button"
                            className="btm-tl-slot"
                            onClick={() => handlePlaceAtSlot(timeline.length)}
                            title={`Place after ${formatYear(
                              timeline[timeline.length - 1].card.year
                            )}`}
                          >
                            <span>+</span>
                            <em>After {formatYear(timeline[timeline.length - 1].card.year)}</em>
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* MODE II: SCRAMBLED ARCHIVE */}
                {gameMode === "scrambled" && (
                  <>
                    <div className="btm-mode-banner">
                      <div>
                        <small>DISORDERED ARCHIVE DRAWER · EARLIEST (LEFT) → LATEST (RIGHT)</small>
                        <h3>
                          {scrambledVerified
                            ? "Chronology Verified"
                            : selectedSwapIdx !== null
                            ? `Selected “${scrambledCards[selectedSwapIdx]?.title}” — click another card to swap`
                            : "Click two cards to swap them, or use arrows to order from earliest to latest"}
                        </h3>
                      </div>
                      {!scrambledVerified ? (
                        <button
                          type="button"
                          className="btm-btn"
                          onClick={verifyScrambledOrder}
                        >
                          Verify Chronology ✓
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btm-btn"
                          onClick={() => setView("rewards")}
                        >
                          Inspect Rewards →
                        </button>
                      )}
                    </div>

                    {lastFeedback && (
                      <div
                        className={`btm-feedback ${lastFeedback.ok ? "is-ok" : "is-err"}`}
                        role="status"
                      >
                        {lastFeedback.text}
                      </div>
                    )}

                    <div className="btm-timeline-wrap" aria-label="Scrambled works row">
                      <div className="btm-timeline-track">
                        {scrambledCards.map((card, idx) => {
                          const sortedRef = [...scrambledCards].sort((a, b) => a.year - b.year);
                          const isExact = scrambledVerified && sortedRef[idx]?.year === card.year;
                          const isSelected = selectedSwapIdx === idx;

                          return (
                            <div
                              key={card.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => handleScrambledCardClick(idx)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleScrambledCardClick(idx);
                                }
                              }}
                              className={`btm-paper btm-tl-card btm-swap-card ${
                                isSelected ? "is-selected" : ""
                              }`}
                              style={{
                                transform: `rotate(${idx % 2 === 0 ? -1 : 1}deg)`,
                              }}
                            >
                              <span className="btm-pin" aria-hidden="true" />
                              <div className="btm-tl-year">
                                {scrambledVerified ? formatYear(card.year) : `#${idx + 1} · ????`}
                              </div>
                              <small>{KIND_LABELS[card.kind]}</small>
                              <h4>{card.title}</h4>
                              <p>{getCardSubtitle(card)}</p>

                              {!scrambledVerified ? (
                                <div
                                  className="btm-nudge-row"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    aria-label="Move earlier"
                                    onClick={() => nudgeScrambledCard(idx, -1)}
                                  >
                                    ←
                                  </button>
                                  <span>{isSelected ? "Selected" : "Swap"}</span>
                                  <button
                                    type="button"
                                    disabled={idx === scrambledCards.length - 1}
                                    aria-label="Move later"
                                    onClick={() => nudgeScrambledCard(idx, 1)}
                                  >
                                    →
                                  </button>
                                </div>
                              ) : (
                                <span
                                  className={isExact ? "btm-stamp-ok-sm" : "btm-stamp-err-sm"}
                                >
                                  {isExact
                                    ? "IN ORDER"
                                    : `POS #${
                                        sortedRef.findIndex((x) => x.id === card.id) + 1
                                      }`}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* MODE III: CURATORIAL INTERPRETATION */}
                {gameMode === "interpretation" && interpChallenge && (
                  <div className="btm-interp-wrap">
                    <div className="btm-mode-banner">
                      <div>
                        <small>CURATORIAL BRIEF · SELECT 3 SPECIMENS &amp; 1 THESIS</small>
                        <h3>{interpChallenge.title}</h3>
                        <p className="btm-brief-sub">{interpChallenge.brief}</p>
                      </div>
                      {!interpSubmitted ? (
                        <button
                          type="button"
                          className="btm-btn"
                          disabled={selectedInterpIds.length < 3 || !selectedThesisId}
                          onClick={submitInterpretation}
                        >
                          Publish Exhibition ({selectedInterpIds.length}/3)
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btm-btn"
                          onClick={() => setView("rewards")}
                        >
                          Inspect Rewards →
                        </button>
                      )}
                    </div>

                    {lastFeedback && (
                      <div
                        className={`btm-feedback ${lastFeedback.ok ? "is-ok" : "is-err"}`}
                        role="status"
                      >
                        {lastFeedback.text}
                      </div>
                    )}

                    <div className="btm-interp-grid">
                      {interpChallenge.candidates.map((card, idx) => {
                        const chosen = selectedInterpIds.includes(card.id);
                        const fitsBrief = interpChallenge.matchingIds.has(card.id);
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => toggleInterpCandidate(card.id)}
                            className={`btm-paper btm-interp-card ${chosen ? "is-chosen" : ""}`}
                            style={{
                              transform: `rotate(${idx % 2 === 0 ? -0.9 : 0.9}deg)`,
                            }}
                          >
                            <span className="btm-pin" aria-hidden="true" />
                            <div className="btm-active-head">
                              <small>{KIND_LABELS[card.kind]}</small>
                              <span className="btm-year-mystery">
                                {interpSubmitted
                                  ? formatYear(card.year)
                                  : formatCentury(card.year)}
                              </span>
                            </div>
                            <h4>{card.title}</h4>
                            <p className="btm-doc-author">{getCardSubtitle(card)}</p>
                            <p>{getCardNote(card)}</p>
                            {interpSubmitted ? (
                              <span
                                className={fitsBrief ? "btm-stamp-ok-sm" : "btm-stamp-err-sm"}
                              >
                                {fitsBrief ? "FITS BRIEF" : "OUTSIDE BRIEF"}
                              </span>
                            ) : (
                              <span className="btm-select-pill">
                                {chosen ? "✓ Selected for Plinth" : "+ Select Specimen"}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="btm-thesis-box">
                      <div className="btm-thesis-col">
                        <small>CURATORIAL THESIS STATEMENT</small>
                        <div className="btm-thesis-list">
                          {interpChallenge.theses.map((th) => {
                            const active = selectedThesisId === th.id;
                            return (
                              <button
                                key={th.id}
                                type="button"
                                disabled={interpSubmitted}
                                onClick={() => setSelectedThesisId(th.id)}
                                className={`btm-thesis-opt ${active ? "is-active" : ""} ${
                                  interpSubmitted && th.correct ? "is-right" : ""
                                }`}
                              >
                                <span>{active ? "◉" : "○"}</span>
                                <p>{th.text}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="btm-marginalia-col">
                        <label htmlFor="btm-marginalia">
                          CURATOR’S MARGINALIA (OPTIONAL GALLERY NOTE)
                        </label>
                        <textarea
                          id="btm-marginalia"
                          rows={3}
                          value={curatorMarginalia}
                          onChange={(e) => setCuratorMarginalia(e.target.value)}
                          placeholder="Inscribe a brief curatorial observation linking your chosen specimens..."
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Department Counters */}
            <div className="btm-cat-band">
              <div className="btm-drawer">
                <span>Literature &amp; Stage</span>
                <b>{literatureCount}</b>
              </div>
              <div className="btm-drawer">
                <span>Fine Art</span>
                <b>{visualArtCount}</b>
              </div>
              <div className="btm-drawer">
                <span>Music &amp; Cinema</span>
                <b>{musicFilmCount}</b>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          3. REWARDS
         ===================================================================== */}
      {view === "rewards" && (
        <section className="btm-view" aria-label="Rewards">
          <div className="btm-exhibit">
            {reward ? (
              <div className="btm-reward" role="status" aria-label="Expedition Reward">
                <div className="btm-art">
                  <svg viewBox="0 0 120 120" width="96" height="96" aria-hidden="true">
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="#7c2424"
                      stroke="#ebd09b"
                      strokeWidth="3"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="36"
                      fill="none"
                      stroke="#ebd09b"
                      strokeWidth="1.5"
                      strokeDasharray="5 3"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="24"
                      fill="#991b1b"
                      stroke="#f6e3b4"
                      strokeWidth="2"
                    />
                    <circle cx="60" cy="60" r="10" fill="#ebd09b" />
                  </svg>
                </div>
                <div className="btm-num">+{reward.points}</div>
                <div className="btm-tier">{reward.tierLabel}</div>
                <div className="btm-relic">{reward.relicName}</div>
                <p>{reward.summary}</p>
                {curatorMarginalia.trim() && gameMode === "interpretation" && (
                  <blockquote className="btm-reward-quote">“{curatorMarginalia.trim()}”</blockquote>
                )}
                <span className="btm-stamp-ok">ARCHIVE · ACCESSIONED</span>
                <div className="btm-reward-actions">
                  <button
                    type="button"
                    className="btm-btn"
                    onClick={() => launchMode(gameMode)}
                  >
                    New Expedition →
                  </button>
                  <button
                    type="button"
                    className="btm-btn-outline"
                    onClick={() => setView("catalogue")}
                  >
                    Open Card Catalogue
                  </button>
                </div>
              </div>
            ) : (
              <div className="btm-reward">
                <div className="btm-tier">NO COMPLETED EXPEDITION YET</div>
                <div className="btm-relic">The Keeper’s Seal Awaits</div>
                <p>
                  Complete an expedition at the Desk — Classical Timeline, Scrambled Archive, or
                  Curatorial Interpretation — to claim archival honours and accession rewards.
                </p>
                <div className="btm-reward-actions">
                  <button
                    type="button"
                    className="btm-btn"
                    onClick={() => {
                      setModePickerOpen(true);
                      setView("desk");
                    }}
                  >
                    Proceed to The Desk →
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* =====================================================================
          4. CARD CATALOGUE
         ===================================================================== */}
      {view === "catalogue" && (
        <section className="btm-view" aria-label="Card Catalogue">
          <div className="btm-cat-wrap">
            <header className="btm-cat-head">
              <div>
                <h2>Card Catalogue</h2>
                <p>
                  Every specimen verified at the Desk receives an archival call number and index
                  card. Duplicates may be traded at the Desk for a century clue.
                </p>
              </div>
              <div className="btm-cat-stats">
                <span>
                  Catalogued
                  <b>
                    {totalUnlocked} / {cards.length}
                  </b>
                </span>
                <span>
                  Archive Score<b>{score}</b>
                </span>
                <span>
                  Duplicates<b>{duplicatesAvailable}</b>
                </span>
              </div>
            </header>

            <div className="btm-drawer-tabs" role="group" aria-label="Catalogue drawers">
              {(["all", "book", "art", "music", "stage", "film"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={drawerFilter === tab}
                  onClick={() => setDrawerFilter(tab)}
                >
                  {tab === "all" ? "All Drawers" : KIND_LABELS[tab]}
                </button>
              ))}
            </div>

            <div className="btm-cat-grid">
              {unlockedEntries.map(({ rec, card }) => (
                <article key={card.id} className="btm-icard">
                  <span className={`btm-rarity r-${rec.rarity}`}>
                    {RARITY_LABELS[rec.rarity]}
                  </span>
                  <div className="btm-no">
                    {rec.catNo} · {formatYear(card.year)}
                  </div>
                  <h3>{card.title}</h3>
                  <p>{getCardSubtitle(card)}</p>
                  <div className="btm-foot">
                    <a
                      href={sourceUrl(card)}
                      target="_blank"
                      rel="noreferrer"
                      className="btm-cat-link"
                    >
                      Source ↗
                    </a>
                    {rec.count > 1 ? (
                      <span className="btm-dup">×{rec.count} duplicate</span>
                    ) : (
                      <span>{rec.misdated ? "misdated once" : "verified"}</span>
                    )}
                  </div>
                </article>
              ))}

              {lockedSampleCards.map((card) => (
                <article key={card.id} className="btm-icard is-locked">
                  <div className="btm-no">ARC-????-???</div>
                  <h3>Unfiled Specimen</h3>
                  <p>
                    Department: {KIND_LABELS[card.kind]}. Discoverable during an expedition at the
                    Desk.
                  </p>
                  <span className="btm-lock">?</span>
                </article>
              ))}
            </div>

            <aside className="btm-set-panel">
              <div>
                <h3>Cataloguing Progress</h3>
                <p>
                  Verify specimens accurately across all three modes to unlock higher-tier cards
                  and complete the British cultural archive.
                </p>
                <div className="btm-progress" aria-label="Collection progress">
                  <i
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((totalUnlocked / Math.max(1, cards.length)) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <div className="btm-silhouettes" aria-label="Collection milestones">
                  {[5, 15, 30, 50, 80].map((milestone) => (
                    <span
                      key={milestone}
                      className={`btm-sil${totalUnlocked >= milestone ? " is-on" : ""}`}
                    >
                      {milestone}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h3>Archival Protocols</h3>
                <ul>
                  <li>Index cards are accessioned directly from completed Desk expeditions.</li>
                  <li>Rarity reflects both canonical stature and accuracy of dating.</li>
                  <li>Repeated discoveries yield duplicates exchangeable for century clues.</li>
                  <li>Misdated specimens are recorded as cautionary entries with true dates.</li>
                </ul>
                <div className="btm-trade">
                  DUPLICATES → CLUES · Duplicates on hand: {duplicatesAvailable} (2 required)
                </div>
              </div>
            </aside>
          </div>
        </section>
      )}
    </div>
  );
}

export const TimeTraveller = Archivist;

/* --------------------------------------------------------------------------- Styles */
const STYLES = `
.btm-root {
  --walnut: #1a0f08;
  --walnut-2: #2a180d;
  --leather: #0f2a22;
  --brass: #c89d54;
  --brass-l: #ebd09b;
  --brass-d: #6e501e;
  --paper: #f1e6cc;
  --paper-2: #e4d3ae;
  --ink: #22190f;
  --ink-soft: #5a4a36;
  --crimson: #7c2424;
  --teal: #5ec4b6;

  width: 100%;
  min-height: 100dvh;
  background: #0b0603;
  color: #eee3cf;
  font-family: var(--tt-text), "Libre Baskerville", Georgia, serif;
  display: flex;
  flex-direction: column;

  scrollbar-width: thin;
  scrollbar-color: #c89d54 #160c06;
}
.btm-root *, .btm-root *::before, .btm-root *::after {
  box-sizing: border-box;
  scrollbar-width: thin;
  scrollbar-color: #c89d54 #160c06;
}

.btm-root ::-webkit-scrollbar {
  width: 9px;
  height: 9px;
}
.btm-root ::-webkit-scrollbar-track {
  background: #160c06;
  border-left: 1px solid rgba(110, 80, 30, 0.45);
  border-top: 1px solid rgba(110, 80, 30, 0.45);
}
.btm-root ::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #ebd09b 0%, #c89d54 55%, #7c5820 100%);
  border: 1.5px solid #160c06;
  border-radius: 5px;
}
.btm-root ::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, #f6e3b4 0%, #d8ae63 60%, #8f6828 100%);
}

.btm-tabs {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  gap: 6px;
  padding: 10px 14px;
  background: rgba(10, 6, 3, 0.94);
  border-bottom: 1px solid var(--brass-d);
  flex-wrap: wrap;
}
.btm-tabs button {
  font: 500 11px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--brass-l);
  background: transparent;
  padding: 7px 11px;
  border: 1px solid var(--brass-d);
  cursor: pointer;
}
.btm-tabs button:hover,
.btm-tabs button.is-active {
  border-color: var(--brass-l);
  background: rgba(200, 157, 84, 0.16);
}

.btm-view {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
}

/* ---------- 1. THE STUDY ---------- */
.btm-room {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 590px;
  border: 1px solid var(--brass-d);
  overflow: hidden;
  background: #120a05;
}
.btm-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.btm-title-plaque {
  position: absolute;
  top: 18px;
  left: 22px;
  z-index: 4;
  padding: 11px 18px 12px;
  background: linear-gradient(160deg, rgba(26, 15, 8, 0.94), rgba(14, 8, 4, 0.96));
  border: 1.5px solid var(--brass);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.75), inset 0 0 0 1px rgba(235, 208, 155, 0.22);
}
.btm-plaque-kicker {
  font: 500 9px var(--tt-mono), monospace;
  letter-spacing: 0.14em;
  color: var(--brass);
  text-transform: uppercase;
}
.btm-title-plaque h1 {
  margin: 3px 0 2px;
  font: 700 34px/1 var(--tt-display), "Cormorant Garamond", Georgia, serif;
  letter-spacing: 0.03em;
  color: var(--paper);
}
.btm-title-plaque p {
  margin: 0;
  font: italic 400 13.5px/1.25 var(--tt-note), "IM Fell English", Georgia, serif;
  color: #d6c8ad;
}

.btm-wren-note {
  position: absolute;
  left: 3%;
  bottom: 134px;
  max-width: 325px;
  background: var(--paper);
  color: var(--ink);
  padding: 10px 13px;
  border: 1px solid var(--brass-d);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.72);
  transform: rotate(-1deg);
  z-index: 5;
  animation: btm-noteIn 0.2s ease-out;
}
@keyframes btm-noteIn {
  from { opacity: 0; transform: translateY(6px) rotate(-1deg); }
  to { opacity: 1; transform: translateY(0) rotate(-1deg); }
}
.btm-wren-note-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.btm-wren-note-head span {
  font: 500 9px var(--tt-mono), monospace;
  color: var(--crimson);
  letter-spacing: 0.1em;
}
.btm-wren-close {
  border: 0;
  background: transparent;
  color: var(--ink-soft);
  font: 700 15px/1 var(--tt-mono), monospace;
  cursor: pointer;
  padding: 0 2px;
}
.btm-wren-note p {
  margin: 0;
  font: italic 400 15.5px/1.32 var(--tt-note), "IM Fell English", Georgia, serif;
}

.btm-counter-dock {
  position: absolute;
  left: 2.5%;
  right: 2.5%;
  bottom: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  z-index: 4;
}
.btm-dock-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: rgba(18, 11, 6, 0.93);
  border: 1.5px solid var(--brass-d);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.75);
  color: var(--paper);
  text-align: left;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}
.btm-dock-card:hover,
.btm-dock-card:focus-visible {
  transform: translateY(-4px);
  border-color: var(--brass-l);
  background: rgba(34, 20, 11, 0.98);
  outline: none;
}
.btm-dock-art {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 76px;
  height: 50px;
  background: rgba(10, 6, 3, 0.85);
  border: 1px solid rgba(200, 157, 84, 0.3);
}
.btm-dock-text strong {
  display: block;
  font: 700 17px/1.1 var(--tt-display), "Cormorant Garamond", Georgia, serif;
  color: var(--paper);
}
.btm-dock-text em {
  display: block;
  font: 500 9.5px var(--tt-mono), monospace;
  font-style: normal;
  color: #b9cbc3;
  letter-spacing: 0.05em;
  margin-top: 3px;
}

#wren { cursor: pointer; }
#wren:focus { outline: none; }
#wren:focus-visible .wren-hit { stroke: var(--brass-l); stroke-width: 2; stroke-dasharray: 4 4; }
.wren-hit { fill: transparent; }
.torso { transform-origin: 500px 440px; transform-box: view-box; animation: breathe 5s ease-in-out infinite; }
.head { transform-origin: 500px 262px; transform-box: view-box; }
.armR { transform-origin: 560px 336px; transform-box: view-box; }
.forearmR { transform-origin: 578px 400px; transform-box: view-box; }
.armL { transform-origin: 440px 336px; transform-box: view-box; }
#wren.is-gesture .head { animation: wrenHead 2.4s ease-in-out; }
#wren.is-gesture .forearmR { animation: wrenArm 2.4s ease-in-out; }
@keyframes breathe { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1, 1.008); } }
@keyframes wrenHead { 0%, 100% { transform: rotate(0); } 35%, 70% { transform: rotate(-8deg); } }
@keyframes wrenArm { 0%, 100% { transform: rotate(0); } 35%, 70% { transform: rotate(-30deg); } }
.flame { transform-origin: 500px 164px; transform-box: view-box; animation: flicker 3.2s ease-in-out infinite; }
@keyframes flicker { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.05, 0.96); } 60% { transform: scale(0.97, 1.04); } 80% { transform: scale(1.02, 0.98); } }
.steam { animation: rise 4.5s ease-in infinite; }
@keyframes rise { 0% { opacity: 0; transform: translateY(6px); } 30% { opacity: 0.6; } 100% { opacity: 0; transform: translateY(-26px); } }

/* ---------- 2. THE DESK ---------- */
.btm-desk {
  position: relative;
  flex: 1;
  min-height: 590px;
  border: 1px solid var(--brass-d);
  padding: 20px 24px 86px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  background: #140c06;
}
.btm-desk-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  transition: filter 0.3s ease;
}
.btm-desk-bg.is-dimmed-picker {
  filter: brightness(0.42) contrast(1.08);
}
.btm-desk-bg.is-dimmed-play {
  filter: brightness(0.32) contrast(1.06);
}
.btm-desk::before {
  content: "";
  position: absolute;
  inset: 12px;
  border: 1px solid rgba(200, 157, 84, 0.34);
  pointer-events: none;
  z-index: 2;
}

.btm-hud {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font: 500 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  color: var(--brass-l);
  z-index: 4;
}
.btm-hud-left,
.btm-hud-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.btm-pill { border: 1px solid var(--brass-d); padding: 6px 10px; background: rgba(10, 6, 3, 0.84); }
.btm-btn-sm {
  padding: 6px 11px;
  border: 1px solid var(--brass-l);
  background: linear-gradient(#e5c68b, #c29548);
  color: var(--ink);
  font: 700 10.5px var(--tt-mono), monospace;
  text-transform: uppercase;
  cursor: pointer;
}
.btm-btn-outline-light {
  padding: 6px 10px;
  border: 1px solid var(--brass);
  background: rgba(15, 42, 34, 0.85);
  color: var(--brass-l);
  font: 500 10.5px var(--tt-mono), monospace;
  text-transform: uppercase;
  cursor: pointer;
}
.btm-btn-outline-light:hover {
  border-color: var(--brass-l);
  background: rgba(25, 62, 50, 0.95);
}

.btm-mode-overlay {
  position: relative;
  z-index: 4;
  max-width: 1020px;
  width: 100%;
  margin: auto;
  padding: 10px 0;
}
.btm-mode-heading {
  text-align: center;
  margin-bottom: 18px;
}
.btm-mode-heading small {
  font: 500 10.5px var(--tt-mono), monospace;
  letter-spacing: 0.16em;
  color: var(--brass-l);
  background: rgba(10, 6, 3, 0.72);
  padding: 3px 10px;
  border: 1px solid rgba(200, 157, 84, 0.4);
}
.btm-mode-heading h2 {
  margin: 8px 0 0;
  font: 700 34px/1.05 var(--tt-display), "Cormorant Garamond", Georgia, serif;
  color: var(--paper);
  text-shadow: 0 4px 18px rgba(0, 0, 0, 0.9);
}
.btm-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}
.btm-mode-card {
  position: relative;
  text-align: left;
  padding: 20px 18px 18px;
  background: linear-gradient(165deg, #f4ead2, #e5d4ae);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.85);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.btm-mode-card:nth-child(1) { transform: rotate(-1deg); }
.btm-mode-card:nth-child(2) { transform: rotate(0.6deg); }
.btm-mode-card:nth-child(3) { transform: rotate(-0.7deg); }
.btm-mode-card:hover,
.btm-mode-card:focus-visible {
  transform: translateY(-6px) rotate(0deg);
  border-color: #fff3c4;
  box-shadow: 0 28px 54px rgba(0, 0, 0, 0.95), 0 0 0 2px rgba(235, 208, 155, 0.55);
  outline: none;
}
.btm-mode-card.is-current {
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.85), 0 0 0 2px var(--teal);
}
.btm-mode-num {
  font: 700 10px var(--tt-mono), monospace;
  letter-spacing: 0.1em;
  color: var(--crimson);
}
.btm-mode-card h3 {
  margin: 2px 0 0;
  font: 700 25px/1.05 var(--tt-display), "Cormorant Garamond", Georgia, serif;
  color: var(--walnut);
}
.btm-mode-card p {
  margin: 0;
  font: 400 13px/1.5 var(--tt-text), "Libre Baskerville", Georgia, serif;
  color: var(--ink-soft);
}
.btm-mode-cta {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px dashed rgba(110, 80, 30, 0.45);
  font: 700 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--leather);
}

.btm-desk-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  margin: 12px 0;
  z-index: 4;
}

.btm-paper {
  position: relative;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 14px 26px rgba(0, 0, 0, 0.65);
  border: 1px solid rgba(110, 80, 30, 0.45);
  padding: 12px 14px;
}
.btm-paper.is-worn {
  background:
    radial-gradient(circle at 85% 15%, rgba(110, 80, 30, 0.18) 0 6px, transparent 7px),
    linear-gradient(160deg, var(--paper), var(--paper-2));
}
.btm-paper h4 { margin: 2px 0 4px; font: 700 20px/1.15 var(--tt-display), "Cormorant Garamond", Georgia, serif; }
.btm-paper small {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--ink-soft);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  display: block;
}
.btm-paper p { margin: 4px 0 0; font: 400 12.5px/1.42 var(--tt-text), "Libre Baskerville", Georgia, serif; color: var(--ink-soft); }

.btm-active-doc {
  width: min(520px, 100%);
  transform: rotate(-0.7deg);
  border: 1.5px solid var(--brass);
}
.btm-active-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.btm-year-mystery {
  font: 700 10.5px var(--tt-mono), monospace;
  color: var(--crimson);
  border: 1.5px solid var(--crimson);
  padding: 2px 7px;
  letter-spacing: 0.06em;
}
.btm-doc-author {
  font-weight: 700 !important;
  color: var(--ink) !important;
}
.btm-active-actions {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed rgba(110, 80, 30, 0.35);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.btm-scrawl-inline {
  font: 600 19px/1 var(--tt-hand), cursive;
  color: #1d3e8a;
}
.btm-hint-btn {
  padding: 4px 9px;
  background: var(--leather);
  color: var(--brass-l);
  border: 1px solid var(--brass);
  font: 500 10px var(--tt-mono), monospace;
  cursor: pointer;
}

.btm-mode-banner,
.btm-round-done-banner {
  width: min(860px, 100%);
  padding: 13px 18px;
  background: rgba(15, 42, 34, 0.92);
  border: 1.5px solid var(--brass);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.btm-mode-banner small,
.btm-round-done-banner small {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--teal);
  letter-spacing: 0.1em;
}
.btm-mode-banner h3,
.btm-round-done-banner h3 {
  margin: 2px 0 0;
  font: 700 22px/1.1 var(--tt-display), "Cormorant Garamond", Georgia, serif;
  color: var(--paper);
}
.btm-brief-sub {
  margin: 5px 0 0;
  font: 400 12.5px/1.45 var(--tt-text), Georgia, serif;
  color: #d7cec0;
  max-width: 62ch;
}
.btm-mode-banner .btm-btn,
.btm-round-done-banner .btm-btn { margin-top: 0; }

.btm-feedback {
  padding: 6px 12px;
  font: 500 11px var(--tt-mono), monospace;
  border: 1px solid;
}
.btm-feedback.is-ok {
  background: rgba(15, 42, 34, 0.92);
  border-color: var(--teal);
  color: var(--teal);
}
.btm-feedback.is-err {
  background: rgba(124, 36, 36, 0.35);
  border-color: #e07a7a;
  color: #f6c2c2;
}

.btm-timeline-wrap {
  width: 100%;
  overflow-x: auto;
  padding: 14px 6px 12px;
}
.btm-timeline-track {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: max-content;
  margin: 0 auto;
}
.btm-tl-node {
  display: flex;
  align-items: center;
  gap: 10px;
}
.btm-tl-card {
  width: 192px;
  min-height: 152px;
  padding: 12px 12px 32px;
}
.btm-tl-card h4 { font-size: 17px; }
.btm-tl-year {
  font: 700 19px/1 var(--tt-mono), monospace;
  color: var(--leather);
  margin-bottom: 4px;
}
.btm-stamp-ok-sm,
.btm-stamp-err-sm {
  position: absolute;
  right: 9px;
  bottom: 7px;
  font: 700 9px var(--tt-mono), monospace;
  padding: 2px 5px;
  border: 1.5px solid;
  transform: rotate(-6deg);
}
.btm-stamp-ok-sm { color: var(--leather); border-color: var(--leather); }
.btm-stamp-err-sm { color: var(--crimson); border-color: var(--crimson); }

.btm-tl-bridge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.btm-span-tag {
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--teal);
  background: #0c1612;
  border: 1px solid rgba(94, 196, 182, 0.5);
  padding: 2px 6px;
}
.btm-tl-dash {
  width: 28px;
  border-top: 2px dashed var(--teal);
}
.btm-tl-slot {
  min-width: 92px;
  min-height: 92px;
  padding: 8px;
  background: rgba(15, 42, 34, 0.65);
  border: 1.5px dashed var(--teal);
  color: var(--brass-l);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  cursor: pointer;
  transition: transform 0.14s ease, background 0.14s ease;
}
.btm-tl-slot:hover {
  transform: translateY(-3px);
  background: rgba(94, 196, 182, 0.25);
  border-style: solid;
}
.btm-tl-slot span {
  font: 700 20px/1 var(--tt-mono), monospace;
  color: var(--teal);
}
.btm-tl-slot em {
  font: 500 9.5px var(--tt-mono), monospace;
  font-style: normal;
  text-align: center;
}

.btm-swap-card {
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.btm-swap-card.is-selected {
  box-shadow: 0 0 0 3px var(--teal), 0 18px 32px rgba(0, 0, 0, 0.75);
}
.btm-nudge-row {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 7px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font: 500 9.5px var(--tt-mono), monospace;
  color: var(--ink-soft);
}
.btm-nudge-row button {
  padding: 2px 7px;
  border: 1px solid var(--brass-d);
  background: var(--paper-2);
  color: var(--ink);
  font: 700 11px var(--tt-mono), monospace;
  cursor: pointer;
}
.btm-nudge-row button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.btm-interp-wrap {
  width: min(1020px, 100%);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.btm-interp-wrap .btm-mode-banner {
  width: 100%;
}
.btm-interp-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}
.btm-interp-card {
  text-align: left;
  cursor: pointer;
  padding: 12px 12px 32px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.btm-interp-card h4 { font-size: 17px; }
.btm-interp-card.is-chosen {
  box-shadow: 0 0 0 3px var(--teal), 0 18px 30px rgba(0, 0, 0, 0.75);
}
.btm-select-pill {
  position: absolute;
  left: 12px;
  bottom: 8px;
  font: 700 9.5px var(--tt-mono), monospace;
  color: var(--leather);
}

.btm-thesis-box {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 16px;
  background: rgba(15, 10, 6, 0.9);
  border: 1px solid var(--brass-d);
  padding: 14px 16px;
}
.btm-thesis-col small,
.btm-marginalia-col label {
  display: block;
  font: 500 9.5px var(--tt-mono), monospace;
  letter-spacing: 0.1em;
  color: var(--brass-l);
  margin-bottom: 8px;
}
.btm-thesis-list {
  display: grid;
  gap: 7px;
}
.btm-thesis-opt {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  text-align: left;
  padding: 8px 10px;
  background: rgba(241, 230, 204, 0.08);
  border: 1px solid rgba(200, 157, 84, 0.35);
  color: #e6dac3;
  cursor: pointer;
}
.btm-thesis-opt span {
  color: var(--brass-l);
  font: 700 13px var(--tt-mono), monospace;
  margin-top: 1px;
}
.btm-thesis-opt p {
  margin: 0;
  font: 400 12.5px/1.4 var(--tt-text), Georgia, serif;
}
.btm-thesis-opt.is-active {
  background: rgba(94, 196, 182, 0.16);
  border-color: var(--teal);
  color: #fff;
}
.btm-thesis-opt.is-right {
  border-color: #7ee2a8;
  background: rgba(34, 120, 74, 0.28);
}
.btm-marginalia-col textarea {
  width: 100%;
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--brass);
  padding: 9px 11px;
  font: 600 17px/1.35 var(--tt-hand), cursive;
  resize: vertical;
}

.btm-pin {
  position: absolute;
  top: -7px;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ffb3a6, #8c2323 70%);
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.6);
}

.btm-cat-band {
  position: absolute;
  bottom: 20px;
  left: 24px;
  right: 24px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  z-index: 4;
}
.btm-drawer {
  background: linear-gradient(#3b2214, #28160c);
  border: 1.5px solid var(--brass-d);
  padding: 9px 14px;
  font: 500 10px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass-l);
  text-transform: uppercase;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.btm-drawer b { font: 700 17px var(--tt-display), Georgia, serif; color: var(--paper); }

/* ---------- 3. REWARDS ---------- */
.btm-exhibit {
  flex: 1;
  border: 1px solid var(--brass-d);
  padding: 28px 20px;
  display: grid;
  place-items: center;
  background: linear-gradient(#0f2a22, #0a1a15);
}
.btm-reward {
  max-width: 460px;
  width: 100%;
  background: var(--paper);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 24px 50px rgba(0, 0, 0, 0.82);
  padding: 24px 22px;
  text-align: center;
}
.btm-reward .btm-art {
  width: 104px;
  height: 104px;
  margin: 0 auto 10px;
  border: 2px solid var(--brass-d);
  background: #0d1915;
  display: grid;
  place-items: center;
}
.btm-reward .btm-num { font: 700 46px/1 var(--tt-mono), monospace; color: var(--leather); }
.btm-reward .btm-tier { font: 700 11px var(--tt-mono), monospace; letter-spacing: 0.14em; color: var(--leather); margin-top: 4px; }
.btm-reward .btm-relic { font: 700 26px var(--tt-display), "Cormorant Garamond", Georgia, serif; margin: 6px 0 6px; }
.btm-reward p { margin: 0; font: 400 13.5px/1.5 var(--tt-text), Georgia, serif; color: var(--ink-soft); }
.btm-reward-quote {
  margin: 12px 0 0;
  padding: 8px 12px;
  border-left: 2px solid var(--crimson);
  background: rgba(110, 80, 30, 0.1);
  font: 600 18px/1.3 var(--tt-hand), cursive;
  color: #1d3e8a;
  text-align: left;
}
.btm-stamp-ok {
  display: inline-block;
  margin-top: 12px;
  font: 700 10px var(--tt-mono), monospace;
  color: var(--leather);
  border: 2px solid var(--leather);
  padding: 4px 8px;
  transform: rotate(-2deg);
}
.btm-reward-actions { display: flex; gap: 10px; justify-content: center; margin-top: 16px; flex-wrap: wrap; }

.btm-btn {
  display: inline-block;
  margin-top: 12px;
  padding: 10px 15px;
  border: 1.5px solid var(--brass-l);
  background: linear-gradient(#e5c68b, #c29548);
  color: var(--ink);
  font: 700 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
.btm-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.btm-reward-actions .btm-btn { margin-top: 0; }
.btm-btn-outline {
  padding: 10px 14px;
  border: 1.5px solid var(--brass-d);
  background: transparent;
  color: var(--ink);
  font: 700 11px var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

/* ---------- 4. CARD CATALOGUE ---------- */
.btm-cat-wrap {
  max-width: 1040px;
  width: 100%;
  margin: 0 auto;
  background: #1a0f08;
  border: 1px solid var(--brass-d);
  padding: 22px;
  box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.6);
}
.btm-cat-head {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--brass-d);
  padding-bottom: 14px;
}
.btm-cat-head h2 { font: 700 32px/1 var(--tt-display), "Cormorant Garamond", Georgia, serif; margin: 0 0 8px; color: var(--paper); }
.btm-cat-head p { margin: 0; color: #c9bfae; font: 400 13.5px/1.5 var(--tt-text), Georgia, serif; max-width: 54ch; }
.btm-cat-stats { display: flex; gap: 18px; }
.btm-cat-stats span {
  font: 500 10px var(--tt-mono), monospace;
  color: var(--brass);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-align: right;
}
.btm-cat-stats b {
  display: block;
  font: 700 24px var(--tt-display), "Cormorant Garamond", Georgia, serif;
  color: var(--paper);
  text-transform: none;
  letter-spacing: 0;
}

.btm-drawer-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0; }
.btm-drawer-tabs button {
  font: 500 10px var(--tt-mono), monospace;
  padding: 6px 10px;
  background: #24140c;
  border: 1px solid var(--brass-d);
  color: #d9cdb5;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.btm-drawer-tabs button[aria-pressed="true"] {
  background: var(--paper);
  color: var(--ink);
  border-color: var(--brass-l);
}

.btm-cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.btm-icard {
  position: relative;
  color: var(--ink);
  padding: 16px 14px 32px 36px;
  min-height: 176px;
  border: 1px solid #b9a27a;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.55);
  background-color: #efe4c8;
  background-image:
    linear-gradient(90deg, transparent 26px, #b8463f 26px, #b8463f 27px, transparent 27px),
    repeating-linear-gradient(#efe4c8 0 21px, #cbb995 21px 22px);
  background-position: 0 0, 0 14px;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.btm-icard:hover { transform: translateY(-4px) rotate(-0.4deg); box-shadow: 0 18px 30px rgba(0, 0, 0, 0.7); }
.btm-icard .btm-no { font: 500 9.5px var(--tt-mono), monospace; letter-spacing: 0.08em; color: #6b5a40; }
.btm-icard h3 { font: 700 19px/1.1 var(--tt-display), "Cormorant Garamond", Georgia, serif; margin: 6px 0 4px; padding-right: 64px; }
.btm-icard p { margin: 0; font: 400 12.5px/1.4 var(--tt-text), Georgia, serif; color: #4d3f30; }
.btm-icard .btm-rarity {
  position: absolute;
  top: 10px;
  right: 10px;
  font: 700 9px var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 1.5px solid currentColor;
  padding: 3px 6px;
}
.btm-icard .btm-foot {
  position: absolute;
  left: 36px;
  right: 12px;
  bottom: 9px;
  display: flex;
  justify-content: space-between;
  font: 500 9.5px var(--tt-mono), monospace;
  color: #6b5a40;
}
.btm-cat-link {
  color: var(--leather);
  font-weight: 700;
  text-decoration: none;
}
.btm-icard .btm-dup { color: var(--crimson); font-weight: 700; }
.r-1 { color: #5c4932; }
.r-2 { color: #1d5c4b; }
.r-3 { color: #1e4268; }
.r-4 { color: #7c2424; }

.btm-icard.is-locked {
  background: #241c14;
  color: #9c8b70;
  border: 1px dashed #6e5a3e;
  box-shadow: none;
  background-image: none;
  padding-left: 16px;
}
.btm-icard.is-locked h3 { color: #a89678; }
.btm-icard.is-locked .btm-lock {
  font: 700 38px/1 var(--tt-display), Georgia, serif;
  color: #6e5a3e;
  position: absolute;
  right: 14px;
  top: 44px;
}
.btm-icard.is-locked p { color: #8c7b62; }

.btm-set-panel {
  margin-top: 22px;
  padding: 18px;
  border: 1px solid var(--brass);
  background: rgba(10, 6, 3, 0.6);
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 22px;
}
.btm-set-panel h3 { margin: 0 0 6px; font: 700 22px var(--tt-display), "Cormorant Garamond", Georgia, serif; color: var(--paper); }
.btm-set-panel p, .btm-set-panel li { font: 400 13px/1.5 var(--tt-text), Georgia, serif; color: #cbbf9f; margin: 0; }
.btm-set-panel ul { margin: 8px 0 0; padding-left: 18px; display: grid; gap: 6px; }
.btm-progress { height: 8px; background: #0c1612; border: 1px solid var(--brass-d); margin: 10px 0 12px; }
.btm-progress i { display: block; height: 100%; background: linear-gradient(90deg, #1d5c4b, #5ec4b6); }
.btm-silhouettes { display: flex; gap: 8px; flex-wrap: wrap; }
.btm-sil {
  width: 48px;
  height: 62px;
  border: 1px dashed var(--brass-d);
  display: grid;
  place-items: center;
  color: var(--brass);
  font: 700 15px var(--tt-display), Georgia, serif;
  background: rgba(0, 0, 0, 0.25);
}
.btm-sil.is-on { background: var(--paper); color: var(--ink); border: 1px solid var(--brass-l); }
.btm-trade {
  margin-top: 10px;
  padding: 10px 12px;
  border: 1px solid var(--brass-d);
  font: 500 10.5px/1.5 var(--tt-mono), monospace;
  color: var(--brass-l);
}

.btm-dialog {
  width: min(470px, 92vw);
  padding: 20px;
  border: 2px solid var(--brass);
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.88);
}
.btm-dialog::backdrop { background: rgba(5, 10, 8, 0.82); }
.btm-dialog h3 { margin: 0 0 10px; font: 700 25px var(--tt-display), "Cormorant Garamond", Georgia, serif; color: var(--walnut-2); }
.btm-dialog ol { margin: 0 0 14px; padding-left: 20px; display: grid; gap: 8px; font-size: 13.5px; line-height: 1.45; }
.btm-check { display: flex; align-items: center; gap: 8px; font-size: 13.5px; margin-bottom: 12px; cursor: pointer; }
.btm-set-row { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; font-size: 13px; }
.btm-pill-group { display: flex; flex-wrap: wrap; gap: 6px; }
.btm-pill-group button {
  padding: 5px 9px;
  border: 1px solid var(--brass-d);
  background: var(--paper-2);
  color: var(--ink);
  font: 500 10px var(--tt-mono), monospace;
  cursor: pointer;
}
.btm-pill-group button.is-active { background: var(--walnut-2); color: var(--brass-l); }
.btm-dialog-foot { display: flex; justify-content: flex-end; }

@media (max-width: 960px) {
  .btm-interp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .btm-mode-grid, .btm-thesis-box { grid-template-columns: 1fr; }
}

@media (max-width: 860px) {
  .btm-counter-dock { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .btm-wren-note { bottom: 186px; max-width: 270px; }
  .btm-cat-band, .btm-set-panel { grid-template-columns: 1fr; }
  .btm-cat-band { position: relative; left: auto; right: auto; bottom: auto; margin-top: 16px; }
}
`;