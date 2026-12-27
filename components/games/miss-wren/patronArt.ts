// The patrons of the Home as cut-paper silhouettes, the way their grandparents had their likenesses taken:
// a profile in tinted paper, a coat in another, and a few strokes of gilt and white. As in real silhouettes the
// face has no features drawn on it: moods live in the outline of the mouth and in the tilt of the head.

export type Mood = "pleased" | "cool" | "appalled";

const INK = "#1c1613", GILT = "#d9b25e", WHITE = "#efe4c8", RED = "#a34a35";
const p = (d: string, f: string, x = "") => `<path d="${d}" fill="${f}" ${x}/>`;
const l = (d: string, s: string, w = 1.6, x = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const o = (x: number, y: number, r: number, f: string, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");

interface Profile {
  /** how far the tip of the nose stands out, and how high it sits */
  nose: [number, number];
  /** a hooked or a turned-up tip */
  tip?: number;
  brow?: number;
  chin?: [number, number];
  /** a second chin */
  jowl?: number;
}

/** The face in profile, looking right. The mouth sits near (134, 137). */
function face(f: Profile, mood: Mood, lash: boolean): string {
  const nx = 138 + (f.nose[0] - 138) * 0.62, ny = f.nose[1], tip = f.tip ?? 0, b = f.brow ?? 0, [cx, cy] = f.chin ?? [132, 158], j = f.jowl ?? 0;
  const mouth =
    mood === "appalled" ? `L136 131 Q135 134 125 135.500 L126 142 Q135 144 133 150`
    : mood === "pleased" ? `L138 131 Q135 134 131 134.5 Q138 137 134 143`
    : `L137 133 L131 136.500 Q138 139 133 144.500`;
  return (
    p(`M94 58 C118 54 ${132 + b} 66 ${132 + b} 88 Q${133 + b} 95 129 99 Q131 107 ${nx - 6} ${ny - 7} Q${nx + 1} ${ny - 3 - tip} ${nx} ${ny + 1 + tip} Q${nx - 3} ${ny + 6 + tip * 0.6} 132.500 126 Q134 129 134.500 130 ${mouth} Q130 149 ${cx} ${cy - 6} Q${cx + 2} ${cy + 6} ${cx - 10} ${cy + 9} Q${108 + j} ${172 + j * 0.5} ${100 + j * 0.6} 180 H80 Q61 164 59 128 C56 88 66 61 94 58 Z`, INK) +
    (lash ? l("M131 97.500 l5 -3", INK, 1.6) : "")
  );
}

const ear = `${l("M88 108 q-7 -3 -7 4 q0 8 7 9", GILT, 1.2)}`;
/* The neck stands still while the head tilts on it. Every collar, scarf and string of pearls is measured from its
   two edges, so that it goes round the neck: k makes the neck wider (or, below nought, thinner). */
const back = (k: number) => 74 - k;
const throat = (k: number) => 111 + k;
const neck = (k: number) => p(`M66 144 Q${back(k)} 158 ${back(k)} 174 V188 L${back(k) - 6} 204 H${throat(k) + 6} L${throat(k)} 190 V172 L116 146Z`, INK);
/** a line round the neck at this height, dipping as a ring does when seen from a little above */
const round = (k: number, y: number, sag: number, out = 0) => `${back(k) - out} ${y} Q${(back(k) + throat(k)) / 2} ${y + sag * 2 + 2} ${throat(k) + out} ${y + 4}`;
/** a band of cloth round the neck: a collar, a stock, a scarf */
const band = (k: number, y: number, h: number, c: string, out = 2) =>
  p(`M${round(k, y, 4, out)} L${throat(k) + out + 1} ${y + 4 + h} Q${(back(k) + throat(k)) / 2} ${y + 10 + h} ${back(k) - out - 1} ${y + h}Z`, c);
/** beads that start and end at the edges of the neck, where they pass behind it */
const pearls = (k: number, y: number, sag: number, r: number, c = WHITE) => {
  const inset = r * 0.55, w = throat(k) - back(k) - inset * 2, n = Math.max(5, Math.round((w + sag) / (r * 1.9)));
  return times(n + 1, (i) => {
    const t = i / n;
    return o(+(back(k) + inset + w * t).toFixed(1), +(y + 4 * t + Math.sin(t * Math.PI) * sag).toFixed(1), r, c, `stroke="${INK}" stroke-width=".6" stroke-opacity=".35"`);
  });
};
/** a tied bow, at the front of the throat */
const bow = (x: number, y: number, c: string) => p(`M${x} ${y - 2.5} L${x - 14} ${y - 9} Q${x - 17} ${y} ${x - 14} ${y + 9} L${x} ${y + 2.5} L${x + 13} ${y + 9} Q${x + 16} ${y} ${x + 13} ${y - 9}Z`, c) + p(`M${x - 3.5} ${y - 4} h7 v8 h-7Z`, c, `stroke="${INK}" stroke-width=".9"`);
/** the shirt between the lapels */
const shirt = (k: number) => p(`M${throat(k) - 24} 192 Q${throat(k) - 8} 199 ${throat(k) + 3} 193 L${throat(k) + 9} 214 L${throat(k) - 2} 236Z`, WHITE);
/** shoulders, cut off below in the old curve; they slope up to the neck and leave it bare inside the collar */
const bust = (w: number, c: string, k: number, lady = false) =>
  lady ? p(`M${back(k) - 1} 188 Q${back(k) - 6} 197 ${88 - w * 0.8} 206 Q${90 - w} 214 ${90 - w} 232 Q${92 - w} 240 ${98 - w * 0.9} 246 Q98 268 ${104 + w * 0.82} 242 Q${108 + w * 0.8} 214 ${102 + w * 0.5} 203 Q${throat(k) + 6} 199 ${throat(k) + 1} 192 Q${(back(k) + throat(k)) / 2} 204 ${back(k) - 1} 188Z`, c)
       : p(`M${back(k) - 1} 186 Q${back(k) - 8} 197 ${88 - w * 0.8} 204 Q${90 - w} 212 ${88 - w} 232 L${94 - w} 244 Q98 268 ${106 + w * 0.9} 242 Q${112 + w * 0.9} 214 ${104 + w * 0.6} 203 Q${throat(k) + 6} 198 ${throat(k) + 1} 190 Q${(back(k) + throat(k)) / 2} 200 ${back(k) - 1} 186Z`, c);
const buttons = (x: number, y: number, n = 4) => times(n, (i) => o(x - i * 1.4, y + i * 11, 1.9, GILT));
const strands = (ds: string[]) => ds.map((d) => l(d, GILT, 1, 'opacity=".75"')).join("");
const feather = (x: number, y: number, a: number, f: string, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${p("M0 0 C-14 -20 -16 -50 4 -74 C20 -56 18 -22 0 0Z", f)}${l("M0 2 C2 -22 3 -44 4 -66", INK, 1.2)}${times(7, (i) => l(`M${1 + i * 0.3} ${-10 - i * 8} l-9 -7 M${1 + i * 0.3} ${-10 - i * 8} l9 -8`, INK, 0.8, 'opacity=".55"'))}</g>`;
const rose = (x: number, y: number, r: number, f: string) => o(x, y, r, f) + l(`M${x - r * 0.5} ${y} q${r * 0.5} ${-r * 0.8} ${r} 0 q${-r * 0.5} ${r * 0.8} ${-r * 0.7} ${r * 0.1}`, INK, 1);

/** back and head tilt with the mood; over tilts too, but lies on top of the coat (a long beard) */
type Sitter = { ground: string; ink: string; /** width of the neck */ k: number; draw: (m: Mood, k: number) => { back?: string; head: string; front: string; over?: string } };

const SITTERS: Record<string, Sitter> = {
  /* a vicar: long nose, shovel hat, white bands */
  ottery: { ground: "#c9c3a4", ink: "#2c3a36", k: -2, draw: (m, k) => ({
    front: bust(54, "#23262e", k) + band(k, 178, 10, WHITE) + p(`M${throat(k) - 9} 193 l3 27 l7 -1 l0 -25Z M${throat(k) + 1} 194 l5 24 l6 -2 l-7 -24Z`, WHITE) + buttons(112, 230, 1),
    head: face({ nose: [152, 119], tip: 1, chin: [127, 157] }, m, false) + strands(["M70 116 q-6 14 0 28", "M76 114 q-6 16 1 34"]) + ear + l("M112 103 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M112 102 L88 107", GILT, 1.5) + p("M64 78 C62 50 78 42 96 42 C118 42 128 56 128 78Z", INK) + p("M36 72 Q60 90 98 84 Q136 84 164 66 Q150 94 100 92 Q54 96 36 72Z", INK) + l("M65 74 Q96 84 128 74", GILT, 1.4) }) },
  /* a showman: bowler, pencil moustache, cigar */
  lyle: { ground: "#d9b98a", ink: "#3a3350", k: 6, draw: (m, k) => ({
    front: bust(72, "#7a5a32", k) + times(7, (i) => l(`M${34 + i * 21} 204 l-6 50`, "#4a341a", 1.2)) + times(4, (i) => l(`M24 ${212 + i * 11} Q98 ${224 + i * 11} 172 ${210 + i * 11}`, "#4a341a", 1.2)) + shirt(k) + band(k, 178, 11, WHITE) + bow(throat(k) - 1, 199, RED),
    head: face({ nose: [146, 120], tip: 3, chin: [133, 160], jowl: 10 }, m, false) + ear + l("M133 128.500 q-6 -1 -12 2.500", GILT, 2.2) + p("M60 82 C58 44 76 34 98 34 C124 34 134 50 134 82Z", INK) + p("M46 84 Q96 72 152 82 Q158 74 152 90 Q98 86 50 94 Q40 90 46 84Z", INK) + l("M61 74 Q96 66 134 74", GILT, 3) + (m === "appalled" ? "" : p("M133 136 l24 3 l-.6 5 l-24 -4Z", "#7a4a22") + o(158, 141.500, 3, RED) + l("M160 134 q6 -8 0 -15 q-5 -8 2 -15", WHITE, 1.3, 'opacity=".7"')) }) },
  /* an actor-manager: long hair, pointed beard, loose bow */
  trott: { ground: "#bfcdb0", ink: "#24413a", k: 0, draw: (m, k) => ({
    back: p("M64 74 C40 100 46 150 40 190 Q70 200 92 186 L92 80Z", INK) + strands(["M58 100 q-8 40 -8 78", "M66 104 q-8 40 -6 80", "M74 110 q-6 36 -4 74"]),
    front: bust(60, "#2e5a3a", k) + p("M70 200 L58 248 L98 216Z M118 202 L146 238 L104 216Z", "#20402a") + band(k, 180, 8, WHITE) + `<g transform="translate(5 5)">${p("M96 190 C70 176 66 214 94 198 C84 226 92 236 100 204 C112 232 120 222 106 198 C134 210 130 176 104 188Z", GILT, `stroke="${INK}" stroke-width="1"`)}</g>`,
    head: face({ nose: [150, 116], tip: -3, chin: [134, 158] }, m, false) + p("M122 150 L136 149 Q140 160 142 176 Q128 172 121 160Z", INK) + l("M134 130 q8 -4 13 -10 M133 130 q-7 0 -10 3", GILT, 2) + p("M62 104 C52 60 76 44 104 46 C128 46 142 62 134 78 C120 70 106 76 102 92 C98 112 84 120 74 118Z", INK) + strands(["M112 54 C90 54 74 72 72 104", "M122 60 C100 58 84 76 82 108", "M130 68 C112 66 98 76 94 98"]) }) },
  /* a librarian: small straight nose, boater, scarf */
  stokes: { ground: "#c8cfc9", ink: "#2b3d52", k: -3, draw: (m, k) => ({
    front: bust(48, "#3c4a5c", k, true) + p(`M${throat(k) - 12} 194 l12 46 l15 -5 l-13 -44Z`, "#93a58b") + l(`M${throat(k) - 6} 214 l13 -4 M${throat(k) - 2} 228 l14 -5`, "#5d7059", 2.4) + times(3, (i) => l(`M${throat(k) + 2 + i * 5} ${240 - i * 1.5} l1 7`, "#93a58b", 1.6)) + band(k, 177, 14, "#a8b8a0", 4) + l(`M${round(k, 184, 4, 3)}`, "#5d7059", 1.4),
    head: face({ nose: [142, 117], tip: -3, chin: [130, 156] }, m, true) + p("M62 118 C44 116 38 138 52 146 C66 152 76 138 72 124Z", INK) + strands(["M48 124 q10 4 14 18", "M56 120 q10 6 12 20", "M118 66 C92 66 74 90 66 122", "M124 74 C104 74 88 94 80 124"]) + p("M66 62 L70 34 Q98 26 126 34 L130 62 Q98 54 66 62Z", "#d8c48e") + p("M67 58 L68.500 46 Q98 38 127.500 46 L129 58 Q98 50 67 58Z", "#3c4a5c") + p("M40 66 Q98 46 158 62 Q160 70 154 72 Q98 58 44 76 Q36 72 40 66Z", "#d8c48e") }) },
  /* a novelist: bonnet, bird-like nose, lorgnette */
  quill: { ground: "#cdbfd0", ink: "#3d2f4c", k: -4, draw: (m, k) => ({
    front: bust(48, "#6b5478", k, true) + pearls(k, 182, 11, 3.6) + o(94, 201, 5, GILT) + o(94, 201, 2.4, INK),
    head: face({ nose: [149, 121], tip: 3, chin: [134, 157] }, m, true) + p("M108 60 C84 44 46 62 46 112 C46 146 58 164 74 170 C84 150 88 110 104 86 Q116 74 124 72Z", "#4c3a56") + p("M108 56 C126 52 142 62 146 76 Q132 72 118 80 C104 92 94 128 90 162 L78 170 C82 130 86 92 104 72Z", "#8f7a9b") + times(6, (i) => l(`M${124 - i * 6} ${68 + i * 13} l12 -4`, "#4c3a56", 1.2)) + p("M80 146 Q90 168 118 165 L117 171 Q88 178 75 152Z", "#8f7a9b") + p("M116 168 q-12 -8 -13 2 q3 8 13 -2 q12 -7 12 3 q-4 7 -12 -3Z", "#8f7a9b") + rose(66, 84, 9, RED) + rose(60, 102, 6.500, GILT) + l("M121 103 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M133 111 L150 158", GILT, 2) }) },
  /* a don: mortarboard, great beard, half-moon glasses */
  finch: { ground: "#cbb9a0", ink: "#2d3540", k: 1, draw: (m, k) => ({
    front: bust(66, "#17171b", k) + p(`M${back(k) - 2} 188 Q50 202 40 246 L64 258 Q68 218 ${back(k) + 14} 200Z`, "#7a1f2b") + l("M54 214 q-7 18 -8 34", GILT, 1.4) + band(k, 180, 9, WHITE),
    over: p("M88 118 C92 130 104 134 116 130 Q126 124 138 127 Q134 131 126 133 Q138 141 140 156 C142 184 122 206 104 214 C96 196 82 160 84 124Z", "#d9ceb6") + times(6, (i) => l(`M${96 + i * 6.500} ${138 + (i % 2) * 4} q4 26 ${2 - i} ${50 - i * 5}`, "#8c7f68", 1.2)),
    head: face({ nose: [150, 120], tip: 2, brow: 2, chin: [132, 158] }, m, false) + l("M113 108 a8 7 0 0 0 16 0Z M113 108 L88 106", GILT, 1.7) + p("M66 74 C64 54 80 50 98 50 C118 50 130 58 130 76 Q98 66 66 74Z", INK) + p("M34 50 L102 30 L166 44 L100 64Z", INK, `stroke="${GILT}" stroke-width="1"`) + l("M100 47 L48 54 V84", GILT, 1.8) + p("M44 84 h8 l3 18 h-14Z", GILT) }) },
  /* the Scarborough hostess: round everything, flowered hat, pearls */
  brackenbury: { ground: "#e2c2bd", ink: "#4a2b45", k: 6, draw: (m, k) => ({
    front: bust(74, "#a4485e", k, true) + p(`M${back(k) - 3} 191 Q92 210 ${throat(k) + 3} 195 Q${throat(k) + 14} 200 ${throat(k) + 18} 208 Q92 238 ${back(k) - 20} 207 Q${back(k) - 12} 198 ${back(k) - 3} 191Z`, "#ecd0d2") + times(9, (i) => o(56 + i * 9.4, 208 + Math.sin((i / 8) * Math.PI) * 13, 2, "#a4485e", 'opacity=".55"')) + pearls(k, 180, 9, 3.3),
    head: face({ nose: [140, 119], tip: -2, chin: [131, 156], jowl: 14 }, m, true) + p("M66 92 C48 96 46 124 60 134 C74 140 84 120 82 100Z", INK) + strands(["M56 102 q10 0 12 12 q-2 10 -10 8", "M66 98 q12 4 12 18", "M56 124 q8 8 16 2"]) + p("M60 72 C62 48 80 44 98 44 C118 44 130 54 132 72Z", "#e9d6a6") + p("M30 76 Q54 60 98 66 Q142 58 170 74 Q144 90 98 82 Q56 94 30 76Z", "#e9d6a6") + l("M61 70 Q98 78 132 68", RED, 5) + rose(74, 58, 10, RED) + rose(92, 48, 11, "#e6a9a0") + rose(111, 52, 9.500, GILT) + rose(125, 61, 7, RED) + p("M62 52 q-14 -10 -20 2 q12 6 20 -2Z M104 38 q4 -16 16 -12 q-2 12 -16 12Z", "#4c7a54") }) },
  /* the Colonel: bald, a walrus of a moustache, medals */
  pemberton: { ground: "#b9c3cc", ink: "#26384f", k: 5, draw: (m, k) => ({
    front: bust(70, "#1d2a44", k) + band(k, 178, 14, RED) + l(`M${round(k, 185, 4, 2)}`, GILT, 2) + [122, 133, 144].map((x, i) => p(`M${x - 4} ${212 + i * 1.5} h8 v11 h-8Z`, [RED, WHITE, "#76909a"][i]) + o(x, 228 + i * 1.5, 4.4, GILT)).join("") + times(5, (i) => l(`M${34 + i * 6} ${212 - i * 1.5} v15`, GILT, 3)),
    head: face({ nose: [147, 119], tip: 2, brow: 2, chin: [131, 158], jowl: 9 }, m, false) + ear + p("M64 108 C54 116 56 140 68 144 C76 136 78 120 74 108Z", "#d9ceb6") + p("M141 124 Q134 120 124 126 C110 130 104 142 108 154 C116 146 128 146 138 142 Q148 144 152 150 Q154 132 141 124Z", "#e6dcc4") + times(5, (i) => l(`M${134 - i * 5} ${128 + i * 1.500} q-6 6 -9 ${13 - i}`, "#9c907a", 1.1)) + l("M112 103 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M114 110 Q98 140 112 186", GILT, 1.7) + l("M76 74 Q88 62 104 62", WHITE, 1.4, 'opacity=".5"') }) },
  /* Lady Constance: a long neck, a tiara of plumes, a nose for faults */
  ashworth: { ground: "#c7b3bd", ink: "#3a2747", k: -6, draw: (m, k) => ({
    back: feather(66, 58, -34, WHITE, 0.95) + feather(74, 52, -10, GILT, 0.9),
    front: bust(50, "#4a2c44", k, true) + p(`M${back(k) - 4} 193 Q92 210 ${throat(k) + 4} 196 Q${throat(k) + 14} 200 ${throat(k) + 17} 207 Q92 234 ${back(k) - 18} 206 Q${back(k) - 11} 199 ${back(k) - 4} 193Z`, WHITE, 'opacity=".9"') + [174, 179.5, 185].map((y, r) => pearls(k, y, 3 + r * 1.2, 2.5)).join("") + p(`M${throat(k) - 14} 184 l4 -5 l4 5 l-4 7Z`, GILT),
    head: face({ nose: [151, 114], tip: -1, brow: -1, chin: [130, 155] }, m, true) + p("M60 104 C46 84 60 50 92 48 C116 44 132 58 131 72 C112 64 96 78 90 98 C84 116 70 120 60 104Z", INK) + p("M64 72 C44 62 38 88 52 100 C62 106 72 92 70 80Z", INK) + strands(["M126 62 C100 54 78 70 72 104", "M116 56 C90 54 68 72 66 102", "M46 80 q12 2 16 16", "M52 74 q12 4 14 18"]) + p("M90 53 L88 40 L98 47 L105 32 L112 46 L123 41 L122 56 Q106 48 90 53Z", GILT) + o(105, 33, 2.6, WHITE) + o(88, 128, 3, WHITE) + o(88, 135, 4, GILT) }) },
  /* Mrs Featherstonehaugh: a sweeping hat, a fur, a satisfied chin */
  featherstonehaugh: { ground: "#b7c9b9", ink: "#1f4243", k: 1, draw: (m, k) => ({
    back: feather(58, 66, -70, WHITE, 1) + feather(54, 72, -96, "#c9bfa4", 0.85),
    front: bust(60, "#1f5a48", k, true) + p(`M${back(k) - 4} 190 C44 196 30 212 44 228 C70 232 90 226 108 218 C124 222 142 214 136 201 C130 191 ${throat(k) + 8} 192 ${throat(k) + 2} 194 Q92 206 ${back(k) - 4} 190Z`, "#e2d8c0") + times(12, (i) => l(`M${46 + i * 7.2} ${218 - Math.abs(i - 3) * 0.7} l-3 8`, "#a89a7c", 1.3)) + times(9, (i) => l(`M${52 + i * 9} ${204 + Math.sin((i / 8) * Math.PI) * 5} l-3 6`, "#a89a7c", 1.1)) + pearls(k, 179, 9, 3),
    head: face({ nose: [144, 114], tip: -5, chin: [133, 156], jowl: 6 }, m, true) + p("M66 98 C50 98 44 120 56 134 C52 146 60 156 70 150 C82 140 84 116 80 100Z", INK) + strands(["M56 108 q12 0 12 12 q-4 10 -12 6", "M58 130 q12 0 12 12", "M70 102 q10 8 8 22"]) + p("M66 76 C66 46 84 40 102 42 C120 42 130 54 130 72Z", "#123a2e") + p("M34 92 Q60 60 104 66 Q146 58 172 48 Q160 84 108 80 Q62 80 34 92Z", "#123a2e") + l("M67 74 Q98 66 130 68", GILT, 3) + o(78, 68, 6, GILT) + o(78, 68, 3, RED) }) },
  /* Sir Percival: a deerstalker, mutton chops, a country chin */
  gage: { ground: "#c4c09a", ink: "#33402c", k: 7, draw: (m, k) => ({
    front: bust(76, "#4f5a32", k) + times(7, (i) => l(`M${32 + i * 22} 204 l-6 50`, "#8a6a3a", 1.2)) + times(4, (i) => l(`M24 ${212 + i * 11} Q98 ${224 + i * 11} 172 ${210 + i * 11}`, "#8a6a3a", 1.2)) + shirt(k) + band(k, 178, 11, WHITE) + bow(throat(k) - 1, 199, RED),
    head: face({ nose: [148, 121], tip: 4, brow: 2, chin: [136, 161], jowl: 13 }, m, false) + p("M74 96 C70 122 76 150 96 160 C112 162 120 154 116 146 C102 144 94 130 92 98Z", "#8a5a2e") + times(5, (i) => l(`M${80 + i * 4} ${112 + i * 8} q4 12 12 ${16 - i}`, INK, 1.1)) + p("M62 82 C60 46 80 38 98 38 C120 38 134 52 134 82Z", "#6e6640") + l("M98 38 V82 M78 44 Q70 60 70 82 M118 44 Q126 60 126 82 M62 66 Q98 58 134 66", INK, 1.2) + p("M126 78 Q150 78 160 92 Q144 88 124 90Z M70 78 Q46 80 38 96 Q54 90 72 90Z", "#6e6640") + o(98, 37, 3.6, GILT) + p("M70 84 Q66 100 76 112 Q86 104 86 84Z", "#5b5434") }) },
  /* Lord Ambrose: thin as his voice, top hat, tartan */
  fitzwilliam: { ground: "#b4bdb4", ink: "#2a3a40", k: -6, draw: (m, k) => ({
    front: bust(52, "#1b202a", k) + p("M44 208 L64 199 L142 246 L124 256Z", "#2b4f3a") + times(6, (i) => l(`M${54 + i * 14} ${205 + i * 8.6} l12 -7`, RED, 1.6)) + l("M54 210 L132 255 M61 204 L138 250", GILT, 1) + o(62, 208, 6, GILT) + band(k, 174, 14, WHITE) + bow(throat(k) - 3, 195, INK),
    head: face({ nose: [155, 117], tip: 3, brow: -2, chin: [133, 157] }, m, false) + ear + p("M62 84 C54 104 56 128 66 134 C74 124 78 104 78 88Z", "#c4bfb2") + l("M66 94 q-4 16 0 32 M72 94 q-3 14 -1 28", INK, 1) + l("M113 103 a7.500 7.500 0 1 0 15 0 a7.500 7.500 0 1 0 -15 0 M127 100 l7 0 M114 108 Q100 140 104 186", GILT, 1.5) + p("M66 74 L62 6 Q98 -2 134 6 L130 74 Q98 66 66 74Z", INK) + p("M65.500 66 L64.500 52 Q98 44 131.500 52 L130.500 66 Q98 58 65.500 66Z", "#3c4350") + p("M42 72 Q98 58 156 70 Q160 78 150 82 Q98 70 48 86 Q36 80 42 72Z", INK) + l("M74 12 L77 46", WHITE, 1.4, 'opacity=".4"') }) },
  /* Miss Wren: a bun with a pencil through it, round glasses, a bow at the throat. The Home's own mark. */
  wren: { ground: "#d3cfae", ink: "#241a16", k: -3, draw: (m, k) => ({
    front: bust(56, "#6b4a2e", k, true) + p(`M${back(k) - 2} 191 L84 244 L${throat(k) + 1} 214 L${throat(k) + 14} 238 L${throat(k) + 4} 194 Q92 205 ${back(k) - 2} 191Z`, "#4e3420") + band(k, 176, 14, WHITE) + bow(throat(k) - 1, 197, "#8c2323") + o(throat(k) - 1, 197, 4, GILT),
    head: face({ nose: [147, 116], tip: -1, chin: [131, 156] }, m, true) + l("M56 44 L122 18", GILT, 4) + o(88, 38, 24, INK) + p("M62 108 C50 70 74 50 98 50 C122 50 134 66 131 84 C118 78 102 86 96 104 C90 122 74 126 62 108Z", INK) + strands(["M74 24 q16 -10 28 4", "M72 36 q18 -12 34 0", "M126 66 C104 58 80 72 74 104", "M116 58 C92 56 72 74 68 100"]) + l("M110 104 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M110 102 L86 106", GILT, 2.6) + o(87, 122, 3, GILT) }) },
};

/** A patron's likeness in an oval mount. */
export function patronSvg(id: string, mood: Mood, uid = "p"): string {
  const s = SITTERS[id] ?? SITTERS.ottery;
  const tint = (art: string) => art.replaceAll(INK, s.ink);
  const drawn = s.draw(mood, s.k), behind = tint(drawn.back ?? ""), head = tint(drawn.head), stem = tint(neck(s.k)), coat = tint(drawn.front), over = tint(drawn.over ?? "");
  const tilt = mood === "appalled" ? -9 : mood === "pleased" ? 4 : 0;
  const hat = id === "wren" ? "translate(11 32) scale(.89)" : id === "fitzwilliam" ? "translate(8 30) scale(.92)" : "translate(2 8)";
  const turn = (art: string) => `<g class="mw-sil-head" transform="rotate(${tilt} 92 176)">${art}</g>`;
  return `<defs><clipPath id="${uid}-o"><ellipse cx="100" cy="128" rx="90" ry="114"/></clipPath><pattern id="${uid}-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0H5" stroke="#5a4526" stroke-width="1" opacity=".22"/></pattern></defs>
<ellipse cx="100" cy="128" rx="98" ry="122" fill="#6e4d1b"/><ellipse cx="100" cy="128" rx="95.500" ry="119.500" fill="${GILT}"/><ellipse cx="100" cy="128" rx="91.500" ry="115.500" fill="#4a3312"/>
<g clip-path="url(#${uid}-o)"><rect width="200" height="260" fill="${s.ground}"/><rect width="200" height="260" fill="url(#${uid}-h)"/><ellipse cx="116" cy="112" rx="66" ry="80" fill="#fff6dc" opacity=".42"/>
<g transform="${hat}">${behind && turn(behind)}${stem}${turn(head)}${coat}${over && turn(over)}</g></g>
<ellipse cx="100" cy="128" rx="87" ry="111" fill="none" stroke="#fff3cf" stroke-width="1" opacity=".55"/>`;
}
