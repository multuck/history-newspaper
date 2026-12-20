#!/usr/bin/env node
/**
 * Zero-dependency issue JSON validator for Korean History Newspaper Harness.
 * Usage:
 *   node harness/scripts/validate-issue.mjs content/issues/001/elem_mid.json
 *   node harness/scripts/validate-issue.mjs --all
 */
import fs from "node:fs";
import path from "node:path";

const VALID_LEVELS = new Set(["elem_mid", "elem_high", "middle", "high"]);
const VALID_QTYPES = new Set(["mcq", "ox", "short", "essay"]);

function validateIssue(filePath) {
  const errors = [];
  const warnings = [];

  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    return { errors: [`Invalid JSON: ${err.message}`], warnings };
  }

  // 1. Meta checks
  if (!data.meta) {
    errors.push("Missing top-level 'meta'");
  } else {
    const { issueNumber, stageNumber, stageTitle, topic, level } = data.meta;
    if (!Number.isInteger(issueNumber) || issueNumber < 1 || issueNumber > 71) {
      errors.push("meta.issueNumber must be integer 1..71");
    }
    if (!Number.isInteger(stageNumber) || stageNumber < 1 || stageNumber > 9) {
      errors.push("meta.stageNumber must be integer 1..9");
    }
    if (!stageTitle) errors.push("meta.stageTitle is required");
    if (!topic) errors.push("meta.topic is required");
    if (!VALID_LEVELS.has(level)) {
      errors.push(`meta.level must be one of ${[...VALID_LEVELS].join(", ")}`);
    }
  }

  // 2. Page 1 checks + A4 length budget
  if (!data.page1) {
    errors.push("Missing top-level 'page1'");
  } else {
    const p1 = data.page1;
    if (!p1.headline) errors.push("page1.headline is required");
    else if (p1.headline.length > 60) warnings.push(`page1.headline is long (${p1.headline.length} chars)`);

    if (!p1.lead) errors.push("page1.lead is required");
    const leftLen = (p1.leftColumnParagraphs || []).join("").length;
    const rightLen = (p1.rightColumnParagraphs || []).join("").length;
    const p1BodyTotal = leftLen + rightLen;
    if (p1BodyTotal < 950) warnings.push(`page1 article is short for literacy target (${p1BodyTotal} chars, aim 1150..1600)`);
    if (p1BodyTotal > 1850) warnings.push(`page1 article may overflow A4 page 1 (${p1BodyTotal} chars)`);

    if (!Array.isArray(p1.photos) || p1.photos.length < 1) {
      errors.push("page1.photos must have at least 1 photo");
    } else {
      p1.photos.forEach((ph, i) => {
        if (!ph.credit || !ph.license) {
          errors.push(`page1.photos[${i}] must include both 'credit' and 'license'`);
        }
      });
    }

    if (!Array.isArray(p1.keyNumbers) || p1.keyNumbers.length !== 4) {
      errors.push("page1.keyNumbers must contain exactly 4 items");
    }
    if (!p1.factVsInference?.leftItems?.length || !p1.factVsInference?.rightItems?.length) {
      errors.push("page1.factVsInference requires leftItems and rightItems");
    }

    // 2b. Page 1 Continuation (Page 2 deep-reading + vocabulary)
    if (!data.page1_cont) {
      errors.push("Missing top-level 'page1_cont' (2nd page deep-reading article)");
    } else {
      const cont = data.page1_cont;
      if (!cont.title) errors.push("page1_cont.title is required");
      if (!Array.isArray(cont.sections) || cont.sections.length < 2) {
        errors.push("page1_cont.sections must have at least 2 sub-headed sections");
      } else {
        const contLen = cont.sections.reduce(
          (sum, s) => sum + (s.paragraphs || []).join("").length,
          0
        );
        const totalReading = p1BodyTotal + contLen;
        if (contLen < 850) warnings.push(`page1_cont article is short (${contLen} chars, aim 1050..1550)`);
        if (totalReading < 2000) {
          warnings.push(`Combined 2-page reading length is ${totalReading} chars (aim >= 2200 for literacy)`);
        }
      }
      if (!Array.isArray(cont.vocabulary) || cont.vocabulary.length < 3) {
        errors.push("page1_cont.vocabulary must have 3-4 literacy vocabulary items");
      }
    }
  }

  // 3. Page 2 checks
  if (!data.page2) {
    errors.push("Missing top-level 'page2'");
  } else {
    const { section04, section05, section06 } = data.page2;
    if (!section04?.illustration?.credit) {
      errors.push("page2.section04.illustration.credit is required");
    }
    if (!Array.isArray(section04?.features) || section04.features.length < 4) {
      errors.push("page2.section04.features needs 4-5 items");
    }
    if (!Array.isArray(section05?.people) || section05.people.length !== 2) {
      errors.push("page2.section05.people must have exactly 2 items");
    }
    if (!Array.isArray(section05?.milestones) || section05.milestones.length !== 4) {
      errors.push("page2.section05.milestones must have exactly 4 items");
    }
    if (!Array.isArray(section06?.timeline) || section06.timeline.length < 4) {
      errors.push("page2.section06.timeline needs 4-6 nodes");
    }
    if (!Array.isArray(section06?.processSteps) || section06.processSteps.length !== 4) {
      errors.push("page2.section06.processSteps must have exactly 4 steps");
    }
  }

  // 4. Page 3 Quiz checks
  if (!data.page3_quiz || !Array.isArray(data.page3_quiz.questions)) {
    errors.push("Missing 'page3_quiz.questions'");
  } else {
    const qs = data.page3_quiz.questions;
    if (qs.length < 5 || qs.length > 8) {
      warnings.push(`page3_quiz.questions count is ${qs.length} (recommended 5..8)`);
    }
    const typeCounts = { mcq: 0, ox: 0, short: 0, essay: 0 };
    qs.forEach((q, i) => {
      if (!VALID_QTYPES.has(q.type)) {
        errors.push(`page3_quiz.questions[${i}].type invalid: ${q.type}`);
        return;
      }
      typeCounts[q.type]++;
      if (!q.prompt || !q.explanation) {
        errors.push(`page3_quiz.questions[${i}] requires prompt and explanation`);
      }
      if (q.type === "mcq") {
        if (!Array.isArray(q.choices) || q.choices.length < 4) {
          errors.push(`MCQ question[${i}] needs at least 4 choices`);
        }
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.choices?.length || 0)) {
          errors.push(`MCQ question[${i}] answer must be valid 0-based choice index`);
        }
      }
      if (q.type === "ox" && typeof q.answer !== "boolean") {
        errors.push(`OX question[${i}] answer must be boolean (true/false)`);
      }
      if (q.type === "short" && typeof q.answer !== "string") {
        errors.push(`Short question[${i}] answer must be string`);
      }
      if (q.type === "essay" && !q.sampleAnswer) {
        errors.push(`Essay question[${i}] requires sampleAnswer`);
      }
    });
    if (typeCounts.mcq < 1 || typeCounts.ox < 1 || typeCounts.short < 1 || typeCounts.essay < 1) {
      warnings.push(`Quiz should include all 4 mixed types (found: ${JSON.stringify(typeCounts)})`);
    }
  }

  return { errors, warnings };
}

function collectJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectJsonFiles(full));
    else if (entry.name.endsWith(".json")) results.push(full);
  }
  return results;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log("Usage: node harness/scripts/validate-issue.mjs <file.json | --all>");
  process.exit(0);
}

const targets = args[0] === "--all" ? collectJsonFiles("content/issues") : args;
if (targets.length === 0) {
  console.log("OK: No issue JSON files found yet (planning/design phase).");
  process.exit(0);
}

let failed = 0;
for (const file of targets) {
  const { errors, warnings } = validateIssue(file);
  if (errors.length === 0) {
    console.log(`PASS: ${file}${warnings.length ? ` (${warnings.length} warnings)` : ""}`);
    warnings.forEach((w) => console.log(`  WARN: ${w}`));
  } else {
    failed++;
    console.error(`FAIL: ${file}`);
    errors.forEach((e) => console.error(`  ERR:  ${e}`));
    warnings.forEach((w) => console.warn(`  WARN: ${w}`));
  }
}

process.exit(failed > 0 ? 1 : 0);
