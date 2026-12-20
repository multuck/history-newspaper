#!/usr/bin/env node
/**
 * Reusable Wikimedia Commons image + license metadata fetcher.
 * Usage: node harness/scripts/fetch-wikimedia.mjs <outPath> "<File:Title.jpg>"
 */
import fs from "node:fs";
import path from "node:path";

const [outPath, title] = process.argv.slice(2);
if (!outPath || !title) {
  console.error('Usage: node harness/scripts/fetch-wikimedia.mjs <outPath> "File:..."');
  process.exit(1);
}

const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
  title
)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json`;

const res = await fetch(api, {
  headers: { "User-Agent": "KoreanHistoryNewspaperProject/1.0 (educational)" }
});
if (!res.ok) {
  console.error("API error:", res.status);
  process.exit(1);
}
const json = await res.json();
const page = Object.values(json.query.pages)[0];
const info = page?.imageinfo?.[0];
if (!info) {
  console.error("Image not found:", title);
  process.exit(1);
}

const imgUrl = info.thumburl || info.url;
const license = info.extmetadata?.LicenseShortName?.value || "Wikimedia Commons";
const artist = (info.extmetadata?.Artist?.value || "Wikimedia Commons")
  .replace(/<[^>]+>/g, "")
  .replace(/\s+/g, " ")
  .trim();

const imgRes = await fetch(imgUrl, {
  headers: { "User-Agent": "KoreanHistoryNewspaperProject/1.0 (educational)" }
});
if (!imgRes.ok) {
  console.error("Download failed:", imgRes.status);
  process.exit(1);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const buf = Buffer.from(await imgRes.arrayBuffer());
fs.writeFileSync(outPath, buf);

console.log(JSON.stringify({ outPath, bytes: buf.length, artist, license, sourceUrl: info.descriptionurl }, null, 2));
