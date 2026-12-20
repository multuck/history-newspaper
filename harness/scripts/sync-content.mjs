#!/usr/bin/env node
/**
 * Syncs validated content/issues and content/curriculum.json into web/public/data
 * and generates web/public/data/index.json for the static web app.
 */
import fs from "node:fs";
import path from "node:path";

const CONTENT_ISSUES_DIR = "content/issues";
const WEB_DATA_DIR = "web/public/data";
const WEB_ISSUES_DIR = path.join(WEB_DATA_DIR, "issues");

fs.mkdirSync(WEB_ISSUES_DIR, { recursive: true });

// 1. Copy curriculum.json if present
if (fs.existsSync("content/curriculum.json")) {
  fs.copyFileSync("content/curriculum.json", path.join(WEB_DATA_DIR, "curriculum.json"));
}

// 2. Copy all issue JSON files and build index
const index = { generatedAt: new Date().toISOString(), issues: {} };

if (fs.existsSync(CONTENT_ISSUES_DIR)) {
  const issueDirs = fs.readdirSync(CONTENT_ISSUES_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  for (const dir of issueDirs) {
    const issueId = dir.name;
    const srcDir = path.join(CONTENT_ISSUES_DIR, issueId);
    const dstDir = path.join(WEB_ISSUES_DIR, issueId);
    fs.mkdirSync(dstDir, { recursive: true });

    const files = fs.readdirSync(srcDir).filter((f) => f.endsWith(".json"));
    const levels = [];
    let metaSample = null;

    for (const file of files) {
      const srcFile = path.join(srcDir, file);
      const dstFile = path.join(dstDir, file);
      fs.copyFileSync(srcFile, dstFile);
      const parsed = JSON.parse(fs.readFileSync(srcFile, "utf8"));
      levels.push(parsed.meta.level);
      if (!metaSample) metaSample = parsed.meta;
    }

    if (metaSample) {
      index.issues[issueId] = {
        issueNumber: metaSample.issueNumber,
        stageNumber: metaSample.stageNumber,
        stageTitle: metaSample.stageTitle,
        topic: metaSample.topic,
        levels
      };
    }
  }
}

fs.writeFileSync(path.join(WEB_DATA_DIR, "index.json"), JSON.stringify(index, null, 2), "utf8");
console.log(`Synced ${Object.keys(index.issues).length} issue(s) to ${WEB_DATA_DIR}`);
