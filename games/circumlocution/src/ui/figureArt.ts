// Drawn figures in the style of Miss Wren's Home (the same hand drew her patrons), each with
// three faces: pleased, cool and appalled. Returned as an SVG string for the viewBox
// "100 20 200 344" (feet on y = 356). Kept as a copy so this folder imports nothing from the site.

export type Hat = "none" | "topper" | "bowler" | "shovel" | "mortar" | "boater" | "bonnet" | "feathers" | "flowers" | "deerstalker" | "toque" | "cap" | "cocked" | "mob";
export type Hair = "bald" | "fringe" | "short" | "swept" | "long" | "bun" | "bob" | "curls" | "updo";
export type FaceHair = "none" | "walrus" | "pencil" | "goatee" | "beard" | "chops" | "stubble";
export type Extra = "collar" | "medals" | "monocle" | "specs" | "halfmoon" | "lorgnette" | "pearls" | "fan" | "books" | "cane" | "parasol" | "sash" | "stole" | "cigar" | "bowtie" | "cravat" | "gown" | "lace" | "scarf" | "pince" | "broom" | "bird" | "shawl";

export interface Look {
  lady: boolean;
  /** body width factor, 0.9 slim … 1.25 stout */
  build: number;
  /** extra height in px for tall people (negative for children) */
  tall: number;
  skin: string;
  hairColor: string;
  hair: Hair;
  face: FaceHair;
  coat: string;
  /** a second colour: waistcoat, trim or pattern */
  trim: string;
  check?: boolean;
  tartan?: boolean;
  hat: Hat;
  hatColor: string;
  extras: Extra[];
  /** rosy cheeks for the hearty ones */
  ruddy?: boolean;
}

export type Mood = "pleased" | "cool" | "appalled";

const INK = "#1a0f08";

function pattern(id: string, L: Look) {
  if (L.check)
    return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${L.coat}"/><path d="M0 7H14M7 0V14" stroke="${L.trim}" stroke-width="1.4" opacity=".55"/><path d="M0 1H14" stroke="#000" stroke-width=".8" opacity=".2"/></pattern>`;
  if (L.tartan)
    return `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${L.trim}"/><path d="M0 4H18M0 13H18M4 0V18M13 0V18" stroke="#13243a" stroke-width="4" opacity=".7"/><path d="M0 9H18M9 0V18" stroke="#8c2323" stroke-width="1.2"/></pattern>`;
  return "";
}

function hairBack(L: Look) {
  const c = L.hairColor;
  switch (L.hair) {
    case "long":
      return `<path d="M166 100 Q164 70 200 70 Q236 70 234 100 L238 152 Q222 160 214 142 L186 142 Q178 160 162 152 Z" fill="${c}"/>`;
    case "bob":
      return `<path d="M166 104 Q164 70 200 70 Q236 70 234 104 L236 140 Q224 146 220 132 L180 132 Q176 146 164 140 Z" fill="${c}"/>`;
    case "bun":
      return `<circle cx="200" cy="74" r="13" fill="${c}" stroke="#00000030"/>`;
    case "updo":
      return `<ellipse cx="200" cy="76" rx="25" ry="17" fill="${c}"/><ellipse cx="200" cy="66" rx="14" ry="10" fill="${c}" stroke="#00000025"/>`;
    case "curls":
      return [168, 178, 190, 202, 214, 226, 232, 166]
        .map((x, i) => `<circle cx="${x}" cy="${i === 6 || i === 7 ? 108 : 84 - (i % 2) * 6}" r="${i > 5 ? 9 : 11}" fill="${c}"/>`)
        .join("");
    default:
      return "";
  }
}

function hairFront(L: Look) {
  const c = L.hairColor;
  switch (L.hair) {
    case "bald":
      return `<ellipse cx="171" cy="110" rx="4" ry="9" fill="${c}"/><ellipse cx="229" cy="110" rx="4" ry="9" fill="${c}"/><path d="M188 84 Q200 80 212 84" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/>`;
    case "fringe":
      return `<path d="M170 116 Q166 96 176 90 Q172 104 176 118 Z M230 116 Q234 96 224 90 Q228 104 224 118 Z" fill="${c}"/><path d="M188 84 Q200 80 212 84" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/>`;
    case "short":
      return `<path d="M169 106 Q170 72 200 73 Q230 72 231 106 Q224 88 200 88 Q176 88 169 106 Z" fill="${c}"/>`;
    case "swept":
      return `<path d="M169 110 Q164 70 204 71 Q238 73 232 110 Q228 86 210 84 Q196 80 186 88 Q176 94 169 110 Z" fill="${c}"/><path d="M186 80 Q204 74 222 82" stroke="#fff" opacity=".35" fill="none"/>`;
    case "long":
    case "bob":
      return `<path d="M169 108 Q168 74 200 74 Q232 74 231 108 Q218 86 196 90 Q182 92 169 108 Z" fill="${c}"/>`;
    case "bun":
    case "updo":
      return `<path d="M170 106 Q170 76 200 76 Q230 76 230 106 Q222 90 200 90 Q178 90 170 106 Z" fill="${c}"/>`;
    case "curls":
      return `<path d="M170 106 Q170 78 200 78 Q230 78 230 106 Q222 92 200 92 Q178 92 170 106 Z" fill="${c}"/>`;
  }
}

function faceHair(L: Look) {
  const c = L.hairColor;
  switch (L.face) {
    case "walrus":
      return `<path d="M176 130 Q188 118 200 125 Q212 118 224 130 Q228 144 214 141 Q206 136 200 136 Q194 136 186 141 Q172 144 176 130 Z" fill="${c}" stroke="#00000030"/>`;
    case "pencil":
      return `<path d="M189 129 Q200 125 211 129" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    case "goatee":
      return `<path d="M188 129 Q200 124 212 129" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M193 142 Q200 160 207 142 Q200 146 193 142 Z" fill="${c}"/>`;
    case "beard":
      return `<path d="M171 116 Q172 166 200 172 Q228 166 229 116 Q224 142 200 144 Q176 142 171 116 Z" fill="${c}" stroke="#00000020"/><path d="M186 131 Q200 124 214 131" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "stubble":
      return `<g fill="${c}" opacity=".55">${[178, 186, 194, 202, 210, 218, 182, 190, 198, 206, 214, 222].map((x, i) => `<circle cx="${x}" cy="${i < 6 ? 140 + Math.abs(x - 198) * 0.18 : 133 + Math.abs(x - 202) * 0.3}" r="1.3"/>`).join("")}</g>`;
    case "chops":
      return `<path d="M170 100 Q166 132 184 140 Q178 124 180 108 Z M230 100 Q234 132 216 140 Q222 124 220 108 Z" fill="${c}"/>`;
    default:
      return "";
  }
}

function face(L: Look, mood: Mood) {
  const lid = L.lady ? `<path d="M183 109 L181 107 M217 109 L219 107" stroke="${INK}" stroke-width="1"/>` : "";
  let eyes: string, brows: string, mouth: string;
  const lip = L.lady ? "#a3343c" : "#8e3a32";
  if (mood === "pleased") {
    eyes = `<path d="M184 113 Q189 108 194 113 M206 113 Q211 108 216 113" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    brows = `<path d="M182 101 Q189 96 196 100 M204 100 Q211 96 218 101" stroke="${INK}" stroke-width="1.8" fill="none"/>`;
    mouth = `<path d="M187 133 Q200 145 213 133 Q200 139 187 133 Z" fill="${lip}" stroke="${lip}" stroke-width="1.4"/>`;
  } else if (mood === "cool") {
    eyes = `<circle cx="189" cy="113" r="2.2" fill="${INK}"/><circle cx="211" cy="113" r="2.2" fill="${INK}"/><path d="M184 110.5 L194 110.5 M206 110.5 L216 110.5" stroke="${INK}" stroke-width="1.4"/>`;
    brows = `<path d="M182 104 L196 103 M204 99 Q211 95 218 100" stroke="${INK}" stroke-width="1.8" fill="none"/>`;
    mouth = `<path d="M192 136 L209 135" stroke="${lip}" stroke-width="2.2" stroke-linecap="round"/>`;
  } else {
    eyes = `<circle cx="189" cy="112" r="4.4" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="211" cy="112" r="4.4" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="189" cy="113" r="1.8" fill="${INK}"/><circle cx="211" cy="113" r="1.8" fill="${INK}"/>`;
    brows = `<path d="M182 100 Q187 93 196 97 M204 97 Q213 93 218 100" stroke="${INK}" stroke-width="2" fill="none"/>`;
    mouth = `<ellipse cx="200" cy="138" rx="4" ry="5.5" fill="#5a1a1a" stroke="${lip}" stroke-width="1.4"/>`;
  }
  const cheeks = L.ruddy || mood === "appalled" ? `<circle cx="181" cy="124" r="6" fill="#e0806e" opacity="${mood === "appalled" ? 0.55 : 0.4}"/><circle cx="219" cy="124" r="6" fill="#e0806e" opacity="${mood === "appalled" ? 0.55 : 0.4}"/>` : L.lady ? `<circle cx="181" cy="124" r="5" fill="#e8a090" opacity=".3"/><circle cx="219" cy="124" r="5" fill="#e8a090" opacity=".3"/>` : "";
  const nose = `<path d="M200 115 Q204 126 199 130" stroke="#a87a5c" stroke-width="1.4" fill="none"/>`;
  return { top: eyes + brows + lid + cheeks + nose, mouth };
}

function hat(L: Look) {
  const c = L.hatColor;
  switch (L.hat) {
    case "topper":
      return `<rect x="174" y="24" width="52" height="58" rx="3" fill="${c}" stroke="#000"/><rect x="174" y="68" width="52" height="8" fill="#3a3a44"/><ellipse cx="200" cy="83" rx="42" ry="7" fill="${c}"/>`;
    case "bowler":
      return `<path d="M168 88 Q168 50 200 50 Q232 50 232 88 Z" fill="${c}" stroke="#000"/><rect x="169" y="78" width="62" height="6" fill="#000" opacity=".35"/><ellipse cx="200" cy="88" rx="42" ry="7" fill="${c}"/><path d="M182 60 Q194 54 206 56" stroke="#fff" opacity=".25" fill="none" stroke-width="3"/>`;
    case "shovel":
      return `<path d="M174 84 Q176 62 200 62 Q224 62 226 84 Z" fill="${c}"/><ellipse cx="200" cy="85" rx="56" ry="9" fill="${c}" stroke="#000"/><path d="M146 82 Q144 74 154 78 M254 82 Q256 74 246 78" stroke="${c}" stroke-width="5" fill="none"/>`;
    case "mortar":
      return `<path d="M172 86 Q172 70 200 70 Q228 70 228 86 Z" fill="${c}"/><polygon points="152,70 200,54 248,70 200,86" fill="${c}" stroke="#333"/><circle cx="200" cy="70" r="3" fill="#c89d54"/><path d="M200 70 L238 76 L240 100" stroke="#c89d54" stroke-width="2" fill="none"/><path d="M236 100 L240 112 L244 100 Z" fill="#c89d54"/>`;
    case "boater":
      return `<rect x="176" y="60" width="48" height="22" rx="2" fill="${c}" stroke="#8a7240"/><rect x="176" y="70" width="48" height="7" fill="#2b3a5a"/><ellipse cx="200" cy="82" rx="42" ry="7" fill="${c}" stroke="#8a7240"/>`;
    case "bonnet":
      return `<path d="M162 124 Q156 62 200 60 Q244 62 238 124 Q234 86 200 82 Q166 86 162 124 Z" fill="${c}" stroke="#000"/><path d="M166 122 Q170 152 192 156 M234 122 Q230 152 208 156" stroke="${L.trim}" stroke-width="4" fill="none"/><path d="M192 156 L200 166 L208 156" stroke="${L.trim}" stroke-width="4" fill="none"/><circle cx="226" cy="76" r="6" fill="#efe4ee"/>`;
    case "feathers":
      return `<g transform="rotate(-8 200 80)"><path d="M174 82 Q176 58 202 58 Q228 58 230 82 Z" fill="${c}"/><ellipse cx="200" cy="83" rx="56" ry="10" fill="${c}" stroke="#000"/><path d="M214 66 Q250 26 288 46 Q258 44 230 70 Z" fill="${L.trim}" opacity=".95"/><path d="M220 64 Q262 40 290 70 Q258 58 232 72 Z" fill="#f4efe6" opacity=".9"/><path d="M218 66 Q254 36 286 48" stroke="#00000040" fill="none"/><circle cx="216" cy="72" r="5" fill="#c89d54"/></g>`;
    case "flowers":
      return `<path d="M174 84 Q176 60 200 60 Q224 60 226 84 Z" fill="${c}" stroke="#a88a50"/><ellipse cx="200" cy="85" rx="58" ry="10" fill="${c}" stroke="#a88a50"/><rect x="175" y="72" width="50" height="7" fill="${L.coat}"/>${[
        [176, 70, "#d24a6a"],
        [188, 66, "#f2d2d8"],
        [222, 68, "#e9a23a"],
        [232, 74, "#d24a6a"],
      ]
        .map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="6" fill="${f}" stroke="#00000030"/><circle cx="${x}" cy="${y}" r="2" fill="#f7e08a"/>`)
        .join("")}<path d="M196 70 Q204 62 212 70" stroke="#4f7a3a" stroke-width="3" fill="none"/>`;
    case "cap":
      return `<path d="M170 92 Q168 66 200 64 Q234 64 232 90 Q214 84 196 86 Z" fill="${c}" stroke="#000"/><path d="M196 86 Q226 80 246 92 Q226 98 198 94 Z" fill="${c}" stroke="#000"/><path d="M178 76 Q200 70 224 76" stroke="#00000035" fill="none"/>`;
    case "cocked":
      return `<path d="M140 88 Q160 50 200 46 Q240 50 260 88 Q230 76 200 78 Q170 76 140 88 Z" fill="${c}" stroke="#000"/><path d="M146 84 Q200 66 254 84" stroke="#e8c24a" stroke-width="3" fill="none"/><circle cx="200" cy="58" r="6" fill="#e8c24a" stroke="#6e4d1b"/>`;
    case "mob":
      return `<path d="M164 106 Q160 66 200 62 Q240 66 236 106 Q230 84 200 82 Q170 84 164 106 Z" fill="${c}" stroke="#b9ab98"/>${[168, 180, 192, 204, 216, 228].map((x) => `<circle cx="${x + 2}" cy="${86 - Math.abs(x - 198) * 0.2}" r="6" fill="${c}" stroke="#c9bcae" stroke-width=".8"/>`).join("")}<path d="M176 88 Q200 82 224 88" stroke="${L.trim}" stroke-width="3" fill="none"/>`;
    case "deerstalker":
      return `<path d="M170 92 Q170 56 200 56 Q230 56 230 92 Z" fill="${c}" stroke="#000"/><path d="M170 92 Q150 94 152 100 Q170 100 184 94 Z M230 92 Q250 94 248 100 Q230 100 216 94 Z" fill="${c}" stroke="#000"/><path d="M200 56 L200 92 M185 60 L188 92 M215 60 L212 92" stroke="#00000035"/><circle cx="200" cy="56" r="3" fill="${c}" stroke="#000"/><path d="M172 74 Q200 68 228 74" stroke="#3a3420" stroke-width="2" fill="none"/>`;
    default:
      return "";
  }
}

const hand = (x: number, y: number, L: Look) => `<circle cx="${x}" cy="${y}" r="8.5" fill="${L.skin}" stroke="#00000030"/>`;

export function figureSvg(L: Look, mood: Mood, id = "p"): string {
  const pat = pattern(`${id}-pat`, L);
  const coatFill = L.check ? `url(#${id}-pat)` : L.coat;
  const sy = 1 + L.tall / 176;
  const sx = L.build;
  const has = (e: string) => L.extras.includes(e as never);
  const f = face(L, mood);

  /* ---- props behind the body */
  let behind = "";
  let behindBody = "";
  if (has("parasol")) behind += `<path d="M206 116 Q252 62 298 116 Q276 106 252 118 Q228 106 206 116 Z" fill="${L.trim}" stroke="${L.coat}" stroke-width="2"/><path d="M252 70 L252 118 M230 110 L252 70 L274 110" stroke="${L.coat}" stroke-width="1" opacity=".5" fill="none"/>`;
  if (has("gown")) behindBody += `<path d="M126 178 Q200 146 274 178 L294 356 L106 356 Z" fill="#0a0a0a"/>`;

  /* ---- body (scaled for build and height) */
  let body = "";
  if (L.lady) {
    body += `<path d="M158 244 Q200 232 242 244 L292 356 L108 356 Z" fill="${coatFill}" stroke="#0a0604" stroke-width="2"/>`;
    body += `<path d="M114 340 L286 340 L292 356 L108 356 Z" fill="${L.trim}" opacity=".8"/><path d="M200 246 L200 356" stroke="#00000025"/>`;
    body += `<path d="M150 182 Q200 156 250 182 L242 250 Q200 258 158 250 Z" fill="${coatFill}" stroke="#0a0604" stroke-width="2"/>`;
    body += `<path d="M182 164 Q200 192 218 164 Z" fill="${L.skin}"/>`;
    body += `<path d="M160 246 Q200 256 240 246" stroke="${L.trim}" stroke-width="4" fill="none"/>`;
  } else {
    body += `<rect x="162" y="296" width="32" height="56" fill="#1a1612"/><rect x="206" y="296" width="32" height="56" fill="#1a1612"/>`;
    body += `<path d="M140 180 Q200 150 260 180 L272 330 Q236 322 214 296 L186 296 Q164 322 128 330 Z" fill="${coatFill}" stroke="#0a0604" stroke-width="2"/>`;
    if (!has("collar")) body += `<path d="M178 196 L200 212 L222 196 L222 286 L200 300 L178 286 Z" fill="${has("gown") ? "#1a1a1a" : L.trim}" stroke="#00000040"/>`;
    body += `<path d="M186 160 L214 160 L208 206 L200 214 L192 206 Z" fill="${has("collar") ? "#111" : "#f4ebd9"}"/>`;
    if (!has("collar") && !has("bowtie") && !has("cravat")) body += `<path d="M196 164 L204 164 L203 204 L200 208 L197 204 Z" fill="#7c2424"/>`;
    if (!has("collar") && !has("gown")) body += `<g fill="#c89d54"><circle cx="200" cy="232" r="2"/><circle cx="200" cy="252" r="2"/><circle cx="200" cy="272" r="2"/></g>`;
  }
  const bodyG = `<g transform="translate(200 356) scale(${sx} ${sy}) translate(-200 -356)">${body}</g>`;
  const ny = (y: number) => 356 - (356 - y) * sy; // a body y after scaling
  const nx = (x: number) => 200 + (x - 200) * sx;

  /* ---- arms */
  const sl = [nx(150), ny(190)];
  const sr = [nx(250), ny(190)];
  let leftArm = `M${sl[0]} ${sl[1]} Q${nx(132)} ${ny(260)} ${nx(150)} ${ny(318)}`;
  let leftHand = [nx(150), ny(322)];
  let rightArm = `M${sr[0]} ${sr[1]} Q${nx(270)} ${ny(250)} ${nx(248)} ${ny(300)}`;
  let rightHand = [nx(248), ny(303)];
  if (has("fan") || has("books") || has("bird")) {
    leftArm = `M${sl[0]} ${sl[1]} Q${nx(134)} ${ny(250)} ${nx(176)} ${ny(248)}`;
    leftHand = [nx(178), ny(246)];
  }
  if (has("lorgnette")) {
    rightArm = `M${sr[0]} ${sr[1]} Q${nx(272)} ${ny(176)} 236 142`;
    rightHand = [234, 140];
  }
  if (has("parasol")) {
    rightArm = `M${sr[0]} ${sr[1]} Q${nx(268)} ${ny(230)} 254 ${ny(246)}`;
    rightHand = [253, ny(248)];
  }
  const armW = 20 * Math.min(1.15, sx);
  const sleeve = has("gown") ? "#0a0a0a" : coatFill;
  let arms = `<path d="${leftArm}" stroke="${sleeve}" stroke-width="${armW}" fill="none" stroke-linecap="round"/><path d="${rightArm}" stroke="${sleeve}" stroke-width="${armW}" fill="none" stroke-linecap="round"/>`;
  if (has("gown")) arms = `<path d="${leftArm}" stroke="#0a0a0a" stroke-width="${armW + 10}" fill="none" stroke-linecap="round"/><path d="${rightArm}" stroke="#0a0a0a" stroke-width="${armW + 10}" fill="none" stroke-linecap="round"/>`;

  /* ---- props in hands and on the body */
  let props = "";
  if (has("cane")) props += `<path d="M${rightHand[0] + 2} ${rightHand[1] - 6} L${rightHand[0] + 14} 354" stroke="#2a170b" stroke-width="4" stroke-linecap="round"/><circle cx="${rightHand[0] + 1}" cy="${rightHand[1] - 8}" r="5" fill="#c89d54"/>`;
  if (has("parasol")) props += `<path d="M252 70 L${rightHand[0]} ${rightHand[1] + 14}" stroke="#3a2614" stroke-width="3"/>`;
  if (has("books"))
    props += `<g transform="rotate(-6 ${leftHand[0]} ${leftHand[1]})"><rect x="${leftHand[0] - 24}" y="${leftHand[1] - 30}" width="46" height="11" fill="#7c2424" stroke="#000"/><rect x="${leftHand[0] - 20}" y="${leftHand[1] - 19}" width="42" height="12" fill="#2b4f3a" stroke="#000"/><rect x="${leftHand[0] - 26}" y="${leftHand[1] - 7}" width="48" height="10" fill="#b38a3a" stroke="#000"/></g>`;
  if (has("fan"))
    props += `<g transform="translate(${leftHand[0]} ${leftHand[1]})"><path d="M0 0 L-30 -34 A44 44 0 0 1 22 -40 Z" fill="${L.trim}" stroke="#3a2614"/>${[-24, -12, 0, 12].map((x) => `<path d="M0 0 L${x} -42" stroke="#3a2614" stroke-width=".8"/>`).join("")}</g>`;
  if (has("medals")) props += `<g transform="translate(${nx(226)} ${ny(204)})">${[0, 10, 20].map((x, i) => `<rect x="${x - 3}" y="0" width="7" height="10" fill="${["#8c2323", "#2b4f8c", "#e9d6a6"][i]}"/><circle cx="${x}" cy="15" r="4.2" fill="#c89d54" stroke="#6e4d1b"/>`).join("")}</g>`;
  if (has("sash")) props += `<path d="M${nx(156)} ${ny(184)} L${nx(172)} ${ny(176)} L${nx(254)} ${ny(300)} L${nx(238)} ${ny(308)} Z" fill="${L.tartan ? `url(#${id}-pat)` : L.trim}" stroke="#000" stroke-width="1"/><circle cx="${nx(170)}" cy="${ny(190)}" r="6" fill="#c0c4cc" stroke="#555"/>`;
  if (has("stole")) props += `<path d="M${nx(146)} ${ny(188)} Q200 ${ny(222)} ${nx(254)} ${ny(188)}" stroke="#ece4d4" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M${nx(240)} ${ny(196)} Q${nx(246)} ${ny(240)} ${nx(236)} ${ny(272)}" stroke="#ece4d4" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M${nx(150)} ${ny(192)} Q200 ${ny(220)} ${nx(250)} ${ny(192)}" stroke="#c8bfae" stroke-dasharray="2 5" fill="none"/>`;
  if (has("broom")) props += `<path d="M${leftHand[0] - 4} ${leftHand[1] - 120} L${leftHand[0] + 6} 330" stroke="#6b4426" stroke-width="5" stroke-linecap="round"/><path d="M${leftHand[0] - 10} 326 L${leftHand[0] + 24} 326 L${leftHand[0] + 34} 356 L${leftHand[0] - 22} 356 Z" fill="#b08a4a" stroke="#5a3a1a"/><path d="M${leftHand[0] - 12} 336 L${leftHand[0] + 28} 336 M${leftHand[0] - 16} 346 L${leftHand[0] + 31} 346" stroke="#7a5a2a"/>`;
  if (has("bird")) props += `<g transform="translate(${leftHand[0] - 6} ${leftHand[1] - 20})"><ellipse cx="0" cy="0" rx="11" ry="8" fill="#c9a43a" stroke="#5a4210"/><circle cx="8" cy="-6" r="5.5" fill="#c9a43a" stroke="#5a4210"/><path d="M13 -6 L19 -4 L13 -3 Z" fill="#d96a2a"/><circle cx="9.5" cy="-7" r="1.1" fill="#1a0f08"/><path d="M-10 0 L-20 6 L-9 4 Z" fill="#8a6a1a"/></g>`;
  if (has("shawl")) props += `<path d="M${nx(146)} ${ny(186)} Q200 ${ny(260)} ${nx(254)} ${ny(186)} L${nx(244)} ${ny(214)} Q200 ${ny(286)} ${nx(156)} ${ny(214)} Z" fill="${L.trim}" stroke="#00000040"/><path d="M${nx(150)} ${ny(196)} Q200 ${ny(266)} ${nx(250)} ${ny(196)}" stroke="#00000030" stroke-dasharray="3 4" fill="none"/>`;
  if (has("scarf")) props += `<path d="M180 160 Q200 172 220 160" stroke="${L.trim}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M212 166 L220 ${ny(230)}" stroke="${L.trim}" stroke-width="11" stroke-linecap="round"/><path d="M214 190 L222 190 M215 204 L223 204" stroke="#7c2424" stroke-width="2"/>`;

  /* ---- neck and head */
  let neck = `<rect x="190" y="140" width="20" height="26" fill="${L.skin}"/>`;
  if (has("collar")) neck += `<rect x="187" y="152" width="26" height="9" rx="2" fill="#f4f1ea" stroke="#999"/>`;
  if (has("bowtie")) neck += `<path d="M200 164 L184 156 L184 172 Z M200 164 L216 156 L216 172 Z" fill="${L.check ? "#7c2424" : L.trim}" stroke="#000"/><circle cx="200" cy="164" r="3.4" fill="#5a1a1a"/>`;
  if (has("cravat")) neck += `<path d="M186 158 Q200 150 214 158 Q218 176 200 184 Q182 176 186 158 Z" fill="#f4ebd9" stroke="#b9a27a"/><circle cx="200" cy="170" r="3" fill="${L.trim}"/>`;
  if (has("lace")) neck += [182, 188, 194, 200, 206, 212, 218].map((x) => `<circle cx="${x}" cy="${164 + Math.abs(x - 200) * -0.15}" r="4.5" fill="#f7f1ea" stroke="#c9bcae" stroke-width=".8"/>`).join("");
  if (has("pearls"))
    neck += Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      const x = 184 + 32 * t;
      const y = 166 + 26 * t * (1 - t) * (L.lady ? 1 : 0.5);
      return `<circle cx="${x}" cy="${y}" r="2.4" fill="#fbf6ee" stroke="#b8ad9c" stroke-width=".6"/>`;
    }).join("");
  if (has("gown")) neck += `<path d="M166 170 Q200 200 234 170" stroke="${L.trim}" stroke-width="7" fill="none"/>`;

  const head = `<ellipse cx="171" cy="114" rx="5" ry="8" fill="${L.skin}"/><ellipse cx="229" cy="114" rx="5" ry="8" fill="${L.skin}"/><ellipse cx="200" cy="112" rx="30" ry="34" fill="${L.skin}" stroke="#00000030"/>`;

  /* ---- eyewear and things on the face */
  let glasses = "";
  if (has("specs")) glasses = `<g fill="none" stroke="#3a3a3a" stroke-width="1.6"><circle cx="189" cy="112" r="7"/><circle cx="211" cy="112" r="7"/><path d="M196 112 L204 112 M182 110 L172 108 M218 110 L228 108"/></g>`;
  if (has("halfmoon")) glasses = `<g fill="none" stroke="#c89d54" stroke-width="1.6"><path d="M182 114 Q189 124 196 114 Z M204 114 Q211 124 218 114 Z"/><path d="M196 114 L204 114 M182 114 L172 110 M218 114 L228 110"/></g>`;
  if (has("pince")) glasses = `<g fill="none" stroke="#c89d54" stroke-width="1.4"><ellipse cx="189" cy="113" rx="6" ry="5"/><ellipse cx="211" cy="113" rx="6" ry="5"/><path d="M195 112 Q200 108 205 112 M217 114 Q226 140 222 168"/></g>`;
  if (has("monocle")) glasses = `<circle cx="211" cy="112" r="8" fill="#ffffff22" stroke="#c89d54" stroke-width="1.8"/><path d="M219 115 Q230 140 226 170" stroke="#c89d54" stroke-width=".9" fill="none"/>`;
  if (has("lorgnette")) glasses = `<g fill="#ffffff22" stroke="#c89d54" stroke-width="1.6"><circle cx="189" cy="112" r="7"/><circle cx="211" cy="112" r="7"/><path d="M196 112 L204 112 M218 114 L${rightHand[0] - 2} ${rightHand[1] - 4}" fill="none"/></g>`;
  const cigar = has("cigar") ? `<rect x="207" y="134" width="22" height="5" rx="2" fill="#6b3f1e" transform="rotate(8 207 136)"/><circle cx="229" cy="140" r="2.6" fill="#e0703a"/><path d="M232 134 Q236 124 230 116 Q226 106 232 98" stroke="#d8d2c8" stroke-width="2" fill="none" opacity=".6"/>` : "";

  const lean = mood === "appalled" ? `rotate(-3 200 356)` : mood === "pleased" ? `rotate(1.5 200 356)` : "";
  const headShift = `translate(0 ${-(sy - 1) * 176})`;

  return `<defs>${pat}</defs>
<ellipse cx="200" cy="356" rx="${80 * sx}" ry="8" fill="#000" opacity=".35"/>
<g transform="${lean}">
${behind ? `<g transform="${headShift}">${behind}</g>` : ""}
${behindBody ? `<g transform="translate(200 356) scale(${sx} ${sy}) translate(-200 -356)">${behindBody}</g>` : ""}
${bodyG}
${arms}
${hand(leftHand[0], leftHand[1], L)}${hand(rightHand[0], rightHand[1], L)}
${props}
<g transform="${headShift}">
${hairBack(L)}
${neck}
${head}
${hairFront(L)}
${f.top}
${faceHair(L)}
${L.face === "walrus" ? "" : f.mouth}
${glasses}
${cigar}
${hat(L)}
</g>
</g>`;
}
