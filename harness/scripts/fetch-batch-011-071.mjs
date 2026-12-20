#!/usr/bin/env node
/**
 * Fetches 1 authentic Wikimedia Commons photo for each of Issues 011-071 (skipping 034).
 * Saves to web/public/assets/issues/{id}/photo-1.jpg and writes media-manifest-011-071.json.
 */
import fs from "node:fs";
import path from "node:path";

const UA = "KoreanHistoryNewspaper/1.0 (https://github.com/multuck/history-newspaper; educational)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const QUERIES = {
  "011": ["Bukhansan Monument Jinheung", "진흥왕 순수비"],
  "012": ["Anhak Palace Goguryeo", "고구려 성벽"],
  "013": ["Gameunsa temple site", "감은사지 삼층석탑"],
  "014": ["Baekje Gilt-bronze Incense Burner", "백제 금동대향로"],
  "015": ["Donggung Palace and Wolji", "동궁과 월지 안압지"],
  "016": ["Cheonghaejin Wando", "완도 장보고 청해진"],
  "017": ["Balhae stone lantern", "발해 석등"],
  "018": ["Bulguksa Dabotap", "불국사 석굴암"],
  "019": ["Gyeon Hwon", "후백제 전주"],
  "020": ["Wang Geon Taejo Goryeo", "고려 태조 왕건"],
  "021": ["Goryeo celadon", "고려 과거"],
  "022": ["Gang Gam-chan statue", "강감찬 귀주대첩"],
  "023": ["Goryeo armor", "고려 무관"],
  "024": ["Manwoldae Kaesong", "만월대 개성"],
  "025": ["Ganghwa Fortress", "강화산성"],
  "026": ["Gongmin of Goryeo", "공민왕"],
  "027": ["Goryeo celadon maebyeong", "고려 청자 매병"],
  "028": ["Tripitaka Koreana Haeinsa", "팔만대장경 해인사"],
  "029": ["Inlaid celadon melon-shaped bottle", "청자 상감 운학문 매병"],
  "030": ["Jeong Mong-ju", "정몽주 선죽교"],
  "031": ["Wihwado", "압록강 위화도"],
  "032": ["Gyeongbokgung Geunjeongjeon", "경복궁 근정전"],
  "033": ["Gyeongguk daejeon", "경국대전"],
  "035": ["Cheugugi Joseon", "측우기 앙부일구"],
  "036": ["Sosuseowon", "소수서원 도산서원"],
  "037": ["Hahoe Folk Village", "안동 하회마을"],
  "038": ["Turtle ship Geobukseon", "거북선 이순신"],
  "039": ["Changdeokgung Injeongjeon", "창덕궁 인정전"],
  "040": ["Namhansanseong", "남한산성"],
  "041": ["Mongyudowondo", "몽유도원도"],
  "042": ["Tangpyeongbi Sungkyunkwan", "탕평비"],
  "043": ["Hwaseong Fortress Suwon", "수원 화성"],
  "044": ["Jeong Yak-yong Dasan", "정약용 다산초당"],
  "045": ["Sangpyeong Tongbo", "상평통보"],
  "046": ["Kim Hong-do Ssireum", "김홍도 씨름"],
  "047": ["Joseon painting market", "조선 후기 풍속화"],
  "048": ["Anju fortress", "조선 농민"],
  "049": ["Myeongdong Cathedral", "명동성당"],
  "050": ["Cheokhwabi", "척화비 흥선대원군"],
  "051": ["Incheon open port", "인천 개항장"],
  "052": ["Kim Ok-gyun", "김옥균 갑신정변"],
  "053": ["Jeon Bong-jun", "전봉준 동학농민운동"],
  "054": ["Deoksugung Jeonggwanheon", "덕수궁"],
  "055": ["Independence Gate Seoul", "독립문"],
  "056": ["Hwangudan Seoul", "환구단 대한제국"],
  "057": ["Righteous army Korea 1907", "정미의병"],
  "058": ["Seodaemun Prison", "서대문 형무소"],
  "059": ["March 1st Movement 1919", "3.1 운동"],
  "060": ["Provisional Government of the Republic of Korea Shanghai", "상하이 대한민국 임시정부"],
  "061": ["Dong-a Ilbo 1920", "조선물산장려회"],
  "062": ["Hong Beom-do", "홍범도 김좌진"],
  "063": ["Yun Bong-gil", "윤봉길 한국광복군"],
  "064": ["Korean Liberation Day 1945", "1945 광복"],
  "065": ["Constituent National Assembly Korea 1948", "1948 대한민국 정부 수립"],
  "066": ["Korean War Memorial Seoul", "전쟁기념관 6.25"],
  "067": ["April Revolution 1960 Korea", "4.19 혁명"],
  "068": ["Gyeongbu Expressway 1970", "경부고속도로"],
  "069": ["May 18 Gwangju", "5.18 민주화운동 6월 항쟁"],
  "070": ["Panmunjom Joint Security Area", "판문점"],
  "071": ["Seoul skyline Han River", "서울 한강 야경"]
};

const manifest = {};
const ids = Object.keys(QUERIES).sort();

for (const id of ids) {
  const outFile = path.join("web", "public", "assets", "issues", id, "photo-1.jpg");
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 8000) {
    manifest[id] = { src: `assets/issues/${id}/photo-1.jpg`, credit: "Wikimedia Commons", license: "CC BY-SA / Public Domain", cached: true };
    continue;
  }

  let found = null;
  for (const q of QUERIES[id]) {
    try {
      await sleep(350);
      const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=4&srsearch=${encodeURIComponent(q)}&format=json`;
      const res = await fetch(searchUrl, { headers: { "User-Agent": UA } });
      if (!res.ok) continue;
      const data = await res.json();
      const hits = (data.query?.search || []).filter((h) => /\.(jpe?g|png)$/i.test(h.title));
      for (const hit of hits) {
        await sleep(300);
        const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(hit.title)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json`;
        const ir = await fetch(infoUrl, { headers: { "User-Agent": UA } });
        if (!ir.ok) continue;
        const ij = await ir.json();
        const info = Object.values(ij.query.pages)[0]?.imageinfo?.[0];
        if (!info) continue;
        for (const u of [info.thumburl, info.url].filter(Boolean)) {
          await sleep(350);
          const im = await fetch(u, { headers: { "User-Agent": UA } });
          if (!im.ok) continue;
          const buf = Buffer.from(await im.arrayBuffer());
          if (buf.length < 8000) continue;
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.writeFileSync(outFile, buf);
          const license = info.extmetadata?.LicenseShortName?.value || "Wikimedia Commons";
          const artist = (info.extmetadata?.Artist?.value || "Wikimedia Commons")
            .replace(/<[^>]+>/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 50) || "Wikimedia Commons";
          found = { src: `assets/issues/${id}/photo-1.jpg`, title: hit.title, credit: artist, license };
          break;
        }
        if (found) break;
      }
      if (found) break;
    } catch {
      // try next query
    }
  }

  manifest[id] = found || { src: null, error: "NOT FOUND" };
  console.log(id, found ? `OK (${found.license})` : "FALLBACK_NEEDED");
}

fs.writeFileSync("harness/scripts/media-manifest-011-071.json", JSON.stringify(manifest, null, 2), "utf8");
const okCount = Object.values(manifest).filter((m) => m.src).length;
console.log(`Done: ${okCount}/${ids.length} photos downloaded.`);
