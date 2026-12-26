// Fetches the Gallery's paintings from Wikimedia Commons:  node paintings.mjs <data.ts> <folder>
// Ends with an error unless every one of them arrived, so a build never ships half a gallery.
import { readFileSync, writeFileSync } from "node:fs";

const [source, folder] = process.argv.slice(2);
const text = readFileSync(source, "utf8");
const list = [...text.slice(text.indexOf("export const PAINTINGS")).matchAll(/id: "([a-z-]+)",\s+title: "[^"]*",\s+artist: "[^"]*",\s+file: "([^"]+)"/g)];
if (list.length === 0) throw new Error("no paintings found in " + source);
for (const [, id, file] of list) {
  try {
    const res = await fetch(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1600`, { headers: { "User-Agent": "MissWrenBuild/1.0 (itch.io build script)" } });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) throw new Error(`HTTP ${res.status}`);
    writeFileSync(`${folder}/${id}.jpg`, Buffer.from(await res.arrayBuffer()));
    console.log(`painting: ${id}`);
  } catch (err) {
    console.error(`painting ${id}: ${err.message}`);
    process.exit(1);
  }
}
console.log(`${list.length} paintings fetched`);
