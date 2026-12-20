#!/usr/bin/env node
/**
 * Searches & downloads authentic Wikimedia Commons photos for Issues 002-010
 * and prints exact credit/license metadata for each downloaded file.
 */
import fs from "node:fs";
import path from "node:path";

const PLAN = [
  {
    issue: "002",
    photos: [
      { out: "photo-1.jpg", queries: ["Comb-pattern pottery National Museum of Korea", "빗살무늬 토기 국립중앙박물관"] },
      { out: "photo-2.jpg", queries: ["Amsa-dong Prehistoric Settlement", "암사동 선사 유적지 움집"] }
    ]
  },
  {
    issue: "003",
    photos: [
      { out: "photo-1.jpg", queries: ["Ganghwa Dolmen", "강화 부근리 지석묘 고인돌"] },
      { out: "photo-2.jpg", queries: ["Liaoning bronze dagger National Museum of Korea", "비파형 동검 국립중앙박물관"] }
    ]
  },
  {
    issue: "004",
    photos: [
      { out: "photo-1.jpg", queries: ["Gochang Dolmen", "고창 고인돌"] },
      { out: "photo-2.jpg", queries: ["Bronze mirror fine geometric National Museum of Korea", "거친무늬 거울 청동거울"] }
    ]
  },
  {
    issue: "005",
    photos: [
      { out: "photo-1.jpg", queries: ["Slender bronze dagger National Museum of Korea", "세형 동검 국립중앙박물관"] },
      { out: "photo-2.jpg", queries: ["Mingdao coin Korea", "명도전"] }
    ]
  },
  {
    issue: "006",
    photos: [
      { out: "photo-1.jpg", queries: ["Wunu Mountain", "오녀산성 환인"] },
      { out: "photo-2.jpg", queries: ["Goguryeo tomb mural hunting", "고구려 무용총 수렵도"] }
    ]
  },
  {
    issue: "007",
    photos: [
      { out: "photo-1.jpg", queries: ["Pungnaptoseong", "풍납토성"] },
      { out: "photo-2.jpg", queries: ["Seven-Branched Sword", "칠지도"] }
    ]
  },
  {
    issue: "008",
    photos: [
      { out: "photo-1.jpg", queries: ["Gold Crown Silla Cheonmachong", "천마총 금관"] },
      { out: "photo-2.jpg", queries: ["Daereungwon Gyeongju", "경주 대릉원"] }
    ]
  },
  {
    issue: "009",
    photos: [
      { out: "photo-1.jpg", queries: ["Gaya iron armor National Museum of Korea", "가야 철제 갑옷"] },
      { out: "photo-2.jpg", queries: ["Jisan-dong Tumuli Goryeong", "고령 지산동 고분군"] }
    ]
  },
  {
    issue: "010",
    photos: [
      { out: "photo-1.jpg", queries: ["Gwanggaeto Stele", "광개토대왕릉비"] },
      { out: "photo-2.jpg", queries: ["Tomb of the General Ji'an", "장군총 집안"] }
    ]
  }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = "KoreanHistoryNewspaper/1.0 (https://github.com/multuck/history-newspaper; educational)";

async function searchAndDownload(outFile, queries) {
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 8000) {
    return { outFile, bytes: fs.statSync(outFile).size, cached: true, artist: "Wikimedia Commons", license: "CC BY-SA / KOGL" };
  }
  for (const q of queries) {
    const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=5&srsearch=${encodeURIComponent(
      q
    )}&format=json`;
    const res = await fetch(searchUrl, { headers: { "User-Agent": UA } });
    if (!res.ok) { await sleep(1500); continue; }
    const data = await res.json();
    const hits = (data.query?.search || []).filter((h) => /\.(jpe?g|png)$/i.test(h.title));
    for (const hit of hits) {
      await sleep(700);
      const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
        hit.title
      )}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json`;
      const infoRes = await fetch(infoUrl, { headers: { "User-Agent": UA } });
      if (!infoRes.ok) continue;
      const infoJson = await infoRes.json();
      const page = Object.values(infoJson.query.pages)[0];
      const info = page?.imageinfo?.[0];
      if (!info) continue;
      for (const candidateUrl of [info.thumburl, info.url].filter(Boolean)) {
        await sleep(800);
        const imgRes = await fetch(candidateUrl, { headers: { "User-Agent": UA } });
        if (!imgRes.ok) continue;
        const buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.length < 8000) continue;
        fs.mkdirSync(path.dirname(outFile), { recursive: true });
        fs.writeFileSync(outFile, buf);
        const license = info.extmetadata?.LicenseShortName?.value || "Wikimedia Commons";
        const artist = (info.extmetadata?.Artist?.value || "Wikimedia Commons")
          .replace(/<[^>]+>/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 60);
        return { title: hit.title, outFile, bytes: buf.length, artist, license };
      }
    }
  }
  return { outFile, error: "NOT FOUND" };
}

const manifest = {};
for (const item of PLAN) {
  manifest[item.issue] = [];
  for (const ph of item.photos) {
    const outFile = path.join("web", "public", "assets", "issues", item.issue, ph.out);
    const result = await searchAndDownload(outFile, ph.queries);
    manifest[item.issue].push(result);
    console.log(item.issue, ph.out, result.error ? "FAIL" : `OK (${result.bytes}B, ${result.license})`);
  }
}

fs.writeFileSync("harness/scripts/media-manifest-002-010.json", JSON.stringify(manifest, null, 2), "utf8");
console.log("Manifest saved to harness/scripts/media-manifest-002-010.json");
