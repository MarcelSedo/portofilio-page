// Clickable forest folk. Positions are percentages of the background image
// (/forest/forest.jpg, 1438 × 2576), so they stay glued to the branches at any width.

export type FolkId = "elf" | "traveller" | "knight" | "fairy" | "wisp";

export type Folk = {
  id: FolkId;
  name: string;
  /** Accessible name of the button */
  label: string;
  /** Fun fact shown in the speech bubble */
  says: string;
  /** Position & size in % of the scene image */
  left: number;
  top: number;
  width: number;
  /** Sprite size in pixels (for the aspect ratio) */
  spriteW: number;
  spriteH: number;
  /** Which way the speech bubble opens */
  bubble: "left" | "right";
  /** Idle animation */
  idle?: "float" | "flutter";
};

export const FOREST_IMAGE = { src: "/forest/forest.jpg", width: 1438, height: 2576 };

export const folk: Folk[] = [
  {
    id: "elf",
    name: "The Elf",
    label: "Ask the elf on the upper branch for a fact about Marcel",
    says: "In one meeting he can talk to designers, developers and the lawyer reading the accessibility act, and leave all three understanding each other.",
    left: 14.6, top: 33.7, width: 6.68, spriteW: 24, spriteH: 34,
    bubble: "right",
  },
  {
    id: "traveller",
    name: "The Traveller",
    label: "Ask the traveller on the lower branch for a fact about Marcel",
    says: "He spends his holidays in Britain and sets his games there. The next logical step is a one-way ticket. Until then, he's very good on a video call.",
    left: 12, top: 60.24, width: 6.68, spriteW: 24, spriteH: 32,
    bubble: "right",
  },
  {
    id: "fairy",
    name: "The Fairy",
    label: "Ask the fairy for a fact about Marcel",
    says: "He used to design levels where nobody reads the instructions. Now he designs forms where nobody reads the instructions. Same craft, fewer dragons.",
    left: 88.75, top: 38.52, width: 5.56, spriteW: 20, spriteH: 20,
    bubble: "left",
    idle: "flutter",
  },
  {
    id: "knight",
    name: "The Knight",
    label: "Ask the knight on the rock for a fact about Marcel",
    says: "Accessibility isn't a checklist for him: he set the WCAG 2.1 AA rules a whole country's public services are built on. Arise, Sir Alt-Text.",
    left: 87.07, top: 58.77, width: 6.68, spriteW: 24, spriteH: 38,
    bubble: "left",
  },
  {
    id: "wisp",
    name: "The Will-o'-the-wisp",
    label: "Ask the will-o'-the-wisp for a fact about Marcel",
    says: "He thinks a progress bar is a small act of kindness. This very site keeps score: see what you can find.",
    left: 89.15, top: 76.63, width: 3.89, spriteW: 14, spriteH: 18,
    bubble: "left",
    idle: "float",
  },
];
