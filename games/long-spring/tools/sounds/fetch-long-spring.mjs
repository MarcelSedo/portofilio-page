// Fetches the raw recordings for The Long Spring from freesound.org. No key, no login: it takes the public mp3 preview.
// Only CC0 recordings are kept; anything else is left out and named. Run it from anywhere:
//   node tools/sounds/fetch-long-spring.mjs
import { mkdir, writeFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "long-spring-raw");
// name, who recorded it, number of the recording, what it is for
const LIST = [
  ["hoof-1", "craigsmith", 479682, "hooves: gallop"],
  ["hoof-2", "craigsmith", 479717, "hooves and breath, tired horse"],
  ["hoof-3", "craigsmith", 479749, "hooves: very fast gallop on wood (fallen trunk)"],
  ["hoof-4", "bruno.auzet", 527430, "hooves on stones"],
  ["grass", "craigsmith", 479778, "horses in tall grass"],
  ["snow-1", "mshahen", 559459, "steps in hard snow"],
  ["snow-2", "AudioPapkin", 712022, "running on snow"],
  ["ice-skid", "blaukreuz", 52150, "stone skidding over a frozen lake"],
  ["ice-skate", "splodge123", 249833, "blades scraping on ice"],
  ["ice-crack", "kyles", 452645, "ice cracking"],
  ["water", "speedygonzo", 235725, "splashing"],
  ["gurgle-1", "Moss___6", 830016, "the hunter's throat"],
  ["gurgle-2", "Darsycho", 506716, "gurgling"],
  ["gurgle-3", "Breviceps", 445983, "gargling"],
  ["breath", "Huminaatio", 219103, "slow breathing"],
  ["bow-draw", "Paveroux", 490556, "the bow drawn"],
  ["bow-shot-1", "Hanbaal", 178872, "bow"],
  ["bow-shot-2", "saturdaysoundguy", 394178, "longbow"],
  ["arrow-fly", "saturdaysoundguy", 394180, "arrow in flight"],
  ["arrow-hit", "cyoung510", 521242, "arrow in the target"],
  ["root-creak-1", "laft2k", 397620, "roots: long creak"],
  ["root-creak-2", "seth-m", 269722, "roots: short creaks"],
  ["wood-crack", "utsuru", 183453, "wood breaking; bounce off a trunk"],
  ["stone-hit", "kasparsj", 513693, "rune: stone struck"],
  ["stone-drag", "Mediaman57", 347149, "gate: stone moving"],
  ["harp-up", "Cunningar0807", 436128, "gate, spring coming back"],
  ["harp-down", "olver", 505064, "wrong gate"],
  ["glitter", "qubodup", 211624, "sídhe, elk of light"],
];

const head = { "user-agent": "Mozilla/5.0 (long-spring sound fetch)" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (f) => stat(f).then((s) => s.size > 1000, () => false);

export function read(html, id) {
  const licence = html.match(/creativecommons\.org\/(publicdomain\/zero|licenses\/[a-z-]+|licenses\/sampling\+)/)?.[1] ?? (/Creative Commons 0/.test(html) ? "publicdomain/zero" : "unknown");
  const url = html.match(new RegExp(`https://[a-z.]*freesound\\.org/(?:data/)?previews/\\d+/${id}_\\d+-[hl]q\\.mp3`))?.[0]?.replace("-lq.", "-hq.");
  return { cc0: licence === "publicdomain/zero", licence, url };
}

async function main() {
  await mkdir(out, { recursive: true });
  const credits = ["The recordings in this folder come from freesound.org, all Creative Commons 0.", ""];
  let bad = 0;
  for (const [name, who, id, what] of LIST) {
    const file = join(out, `${name}.mp3`);
    const page = `https://freesound.org/people/${who}/sounds/${id}/`;
    try {
      if (!(await exists(file))) {
        const r = await fetch(page, { headers: head });
        if (!r.ok) throw new Error(`page answered ${r.status}`);
        const { cc0, licence, url } = read(await r.text(), id);
        if (!cc0) throw new Error(`left out, licence is ${licence}`);
        if (!url) throw new Error("no preview found on the page");
        const a = await fetch(url, { headers: head });
        if (!a.ok) throw new Error(`sound answered ${a.status}`);
        const data = Buffer.from(await a.arrayBuffer());
        if (data.length < 1000) throw new Error("the file is empty");
        await writeFile(file, data);
        console.log(`fetched       ${name}.mp3  (${Math.round(data.length / 1024)} kB)`);
        await wait(500);
      } else console.log(`already here  ${name}.mp3`);
      credits.push(`${name}.mp3: ${what}. ${who}, ${page}`);
    } catch (e) {
      bad++;
      console.log(`MISSING       ${name}.mp3  ${e.message}`);
    }
  }
  await writeFile(join(out, "CREDITS.txt"), credits.join("\n") + "\n");
  console.log(`\n${LIST.length - bad} of ${LIST.length} are here: ${out}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
