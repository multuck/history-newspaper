import asyncio
import json
import os

phase("Prepare 60-issue batches (011-071, skipping 034)")

with open("content/curriculum.json", "r", encoding="utf-8") as f:
    curriculum = json.load(f)

manifest = {}
if os.path.exists("harness/scripts/media-manifest-011-071.json"):
    with open("harness/scripts/media-manifest-011-071.json", "r", encoding="utf-8") as f:
        manifest = json.load(f)

# Find one guaranteed fallback photo per stage from downloaded assets
stage_fallback_photo = {
    2: {"src": "assets/issues/010/photo-1.jpg", "credit": "Yumeto / Wikimedia Commons", "license": "CC BY-SA 4.0"},
    3: {"src": "assets/issues/008/photo-2.jpg", "credit": "국가유산청 / Wikimedia Commons", "license": "CC BY-SA 4.0"},
    4: {"src": "assets/issues/034/photo-haerye.jpg", "credit": "Wikimedia Commons", "license": "Public Domain"},
    5: {"src": "assets/issues/034/photo-haerye.jpg", "credit": "Wikimedia Commons", "license": "Public Domain"},
    6: {"src": "assets/issues/034/photo-eonhae.jpg", "credit": "Wikimedia Commons", "license": "Public Domain"},
    7: {"src": "assets/issues/034/photo-eonhae.jpg", "credit": "Wikimedia Commons", "license": "Public Domain"},
    8: {"src": "assets/issues/034/photo-eonhae.jpg", "credit": "Wikimedia Commons", "license": "Public Domain"},
    9: {"src": "assets/issues/034/photo-eonhae.jpg", "credit": "Wikimedia Commons", "license": "Public Domain"},
}

for item in curriculum:
    iid = f"{item['issueNumber']:03d}"
    m = manifest.get(iid)
    if m and m.get("src"):
        st = item["stageNumber"]
        if st not in stage_fallback_photo or stage_fallback_photo[st]["src"].startswith("assets/issues/034"):
            stage_fallback_photo[st] = {
                "src": m["src"],
                "credit": m.get("credit") or "Wikimedia Commons",
                "license": m.get("license") or "CC BY-SA / Public Domain",
            }

STAGE_ILLUSTRATIONS = {
    2: ("assets/issues/010/illustration.jpg", "그림: 이 신문을 위해 새로 그린 삽화"),
    3: ("assets/stages/stage-3.jpg", "그림: 이 신문을 위해 새로 그린 삽화"),
    5: ("assets/stages/stage-5.jpg", "그림: 이 신문을 위해 새로 그린 삽화"),
    6: ("assets/stages/stage-6.jpg", "그림: 이 신문을 위해 새로 그린 삽화"),
    7: ("assets/stages/stage-7.jpg", "그림: 이 신문을 위해 새로 그린 삽화"),
}

target_items = []
for item in curriculum:
    num = item["issueNumber"]
    if num < 11 or num == 34:
        continue
    iid = f"{num:03d}"
    out_path = f"content/issues/{iid}/elem_mid.json"
    if os.path.exists(out_path):
        continue
    m = manifest.get(iid)
    if m and m.get("src"):
        photo = {
            "src": m["src"],
            "credit": m.get("credit") or "Wikimedia Commons",
            "license": m.get("license") or "CC BY-SA / Public Domain",
        }
    else:
        photo = stage_fallback_photo[item["stageNumber"]]

    if item["stageNumber"] in STAGE_ILLUSTRATIONS:
        illus_src, illus_credit = STAGE_ILLUSTRATIONS[item["stageNumber"]]
    else:
        illus_src = photo["src"]
        illus_credit = f"자료 사진: {photo['credit']} ({photo['license']})"

    target_items.append({
        "id": iid,
        "issueNumber": num,
        "stageNumber": item["stageNumber"],
        "stageTitle": item["stageTitle"],
        "topic": item["topic"],
        "photo": photo,
        "illustration": {"src": illus_src, "credit": illus_credit},
    })

batches = [target_items[i : i + 4] for i in range(0, len(target_items), 4)]
log(f"Total remaining issues to generate: {len(target_items)} across {len(batches)} batches")

phase("Author and validate remaining issues in parallel batches")
sem = asyncio.Semaphore(5)

async def run_batch(batch):
    async with sem:
        ids_str = ", ".join(x["id"] for x in batch)
        specs = json.dumps(batch, ensure_ascii=False, indent=2)
        file_list = " ".join(f"content/issues/{x['id']}/elem_mid.json" for x in batch)
        prompt = f"""Author {len(batch)} complete Korean History Newspaper JSON files for `elem_mid` (초4~5 난이도, 정은하 초4·정유하 초3 맞춤): Issues [{ids_str}].

Here are the exact specs for the {len(batch)} issues you must write (skip any that already exist and pass validation):
```json
{specs}
```

STRICT REQUIREMENTS for EVERY file `content/issues/{{id}}/elem_mid.json`:
1. `meta`: exact `issueNumber`, `stageNumber`, `stageTitle`, `topic`, `level: "elem_mid"`, `curriculumRef`, `readingMinutes: 8`.
2. `page1`:
   - `headline`: <= 35 chars (1 newline `\\n` allowed).
   - `lead`: <= 140 chars.
   - `leftColumnParagraphs` (4-5 paragraphs) + `rightColumnParagraphs` (2-3 paragraphs): combined **1,150 ~ 1,500 Korean chars** (rich, vivid historical storytelling!).
   - `photos`: array of 1 object using the exact `photo.src`, `photo.credit`, `photo.license` from the spec above, plus `alt` and `caption`.
   - `keyNumbersTitle` + `keyNumbers` (exact 4 items).
   - `factVsInference` (`title`, `leftTitle`, `leftItems` 3-4, `rightTitle`, `rightItems` 3, `footnote`).
3. `page1_cont`:
   - `kicker`: `"1면에서 이어지는 심층 특집"`, `title`: engaging feature title.
   - `sections`: 3 subheaded sections (each with `subheading` and 2 paragraphs), combined **1,050 ~ 1,450 Korean chars** (so Page 1 + Page 2 reading text is **2,250 ~ 2,900 chars**!).
   - `vocabulary`: 4 literacy vocabulary cards (`word`, `hanja`, `meaning`).
4. `page2`:
   - `section04`: `title`, `tag`, `intro`, `illustration` (exact `illustration.src` and `illustration.credit` from spec + `alt` and `caption`), `features` (5 items with `icon` in `bowl|stone|hut|fire|clothes|default`, `title`, `body`), `quote` (`text`, `label`).
   - `section05`: `title`, `tag`, `intro`, `people` (exact 2 items), `milestonesTitle`, `milestones` (exact 4 items with `year`, `event`).
   - `section06`: `title`, `tag`, `timeline` (6 nodes with `period`, `title`, `detail`), `comparison` (`leftTitle`, `leftItems` 4, `rightTitle`, `rightItems` 4), `processTitle`, `processSteps` (exact 4 items with `step: 1..4`, `title`, `desc`).
5. `page3_quiz`:
   - `title`, `subtitle`, `questions`: 6 mixed questions (`2 mcq` with 4 choices & 0-based int `answer`, `2 ox` with boolean `answer`, `1 short` with string `answer` & `acceptableAnswers`, `1 essay` with `sampleAnswer`). Every question has `explanation`.
6. After writing all {len(batch)} files, run:
   `node harness/scripts/validate-issue.mjs {file_list}`
   Fix ANY errors or warnings until ALL {len(batch)} files print `PASS`!
7. IMPORTANT: You MUST call the `finish` tool with a short summary string (e.g. `"PASS: {ids_str}"`) when done."""

        for attempt in range(2):
            try:
                return await agent(
                    prompt,
                    schema={"type": "string"},
                    role=f"Author {batch[0]['id']}-{batch[-1]['id']}",
                    model="inherit",
                )
            except Exception as exc:
                log(f"Retry {attempt + 1} for batch {ids_str}: {exc}")
        return f"PARTIAL: {ids_str}"

results = await parallel(batches, run_batch)
for r in results:
    log(r)
log("WORKFLOW FINISHED!")
