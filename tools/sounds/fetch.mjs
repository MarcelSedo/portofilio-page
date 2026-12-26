// Brings the game's recordings from Freesound into public/sounds/wren.   Run: node tools/sounds/fetch.mjs
// Every one is CC0, uploaded between 2009 and 2021. A file that is already there is left alone, so you can
// swap any of them for your own recording: keep the file name, and the game trims and levels it by itself.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const list = JSON.parse(readFileSync(join(root, "components/games/miss-wren/recordings.json"), "utf8"));
const out = join(root, "public/sounds/wren");
const base = process.env.SOUND_HOST ?? "https://cdn.freesound.org";
mkdirSync(out, { recursive: true });

let missing = 0;
for (const r of list) {
  const to = join(out, r.file);
  if (existsSync(to)) {
    console.log(`already here  ${r.file}`);
    continue;
  }
  let data = null;
  for (const quality of ["hq", "lq"]) {
    try {
      const res = await fetch(`${base}/previews/${Math.floor(r.id / 1000)}/${r.id}_${r.user}-${quality}.mp3`);
      const buf = res.ok ? Buffer.from(await res.arrayBuffer()) : null;
      // an MP3 begins with an ID3 tag or a frame header; anything else is an error page
      if (buf && buf.length > 500 && (buf.subarray(0, 3).toString() === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0))) {
        data = buf;
        break;
      }
    } catch {
      /* try the other quality */
    }
  }
  if (data) {
    writeFileSync(to, data);
    console.log(`fetched       ${r.file}  (${Math.round(data.length / 1024)} kB)`);
  } else {
    missing++;
    console.log(`NOT FETCHED   ${r.file}  -> download it by hand from https://freesound.org/s/${r.id}/ and save it as public/sounds/wren/${r.file}`);
  }
}
console.log(missing ? `${missing} missing. The game stays quiet where a file is missing.` : "All recordings are in place.");
process.exitCode = missing ? 1 : 0;
