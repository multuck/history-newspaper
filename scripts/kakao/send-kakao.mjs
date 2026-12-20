#!/usr/bin/env node
/**
 * KakaoTalk '나에게 보내기' API Sender (무료, 부모님 수신 후 아이 전달)
 * Supports N-day interval scheduling (e.g., every 3 days from startDate).
 *
 * Usage:
 *   node scripts/kakao/send-kakao.mjs --dry-run --force
 *   node scripts/kakao/send-kakao.mjs --dry-run --date=2026-12-28
 *   node scripts/kakao/send-kakao.mjs --issue=001 --name=정은하 --level=elem_mid
 */
import fs from "node:fs";
import path from "node:path";

const LEVEL_LABELS = {
  elem_mid: "초4~5",
  elem_high: "초6",
  middle: "중1~3",
  high: "고1~3"
};

function loadEnv() {
  if (!fs.existsSync(".env")) return;
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}

function getArg(prefix) {
  const found = process.argv.find((a) => a.startsWith(`${prefix}=`));
  return found ? found.slice(prefix.length + 1) : null;
}

function todayKstIso() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function diffDays(dateA, dateB) {
  const msPerDay = 24 * 60 * 60 * 1000;
  const a = Date.UTC(...dateA.split("-").map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))));
  const b = Date.UTC(...dateB.split("-").map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))));
  return Math.floor((a - b) / msPerDay);
}

async function refreshAccessToken(refreshTokenOverride, fallbackAccessToken) {
  const restKey = process.env.KAKAO_REST_API_KEY;
  const refreshToken = refreshTokenOverride || process.env.KAKAO_REFRESH_TOKEN;
  const clientSecret = process.env.KAKAO_CLIENT_SECRET || "";

  if (!restKey || !refreshToken) {
    return fallbackAccessToken || null;
  }

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: restKey,
    refresh_token: refreshToken
  });
  if (clientSecret) body.set("client_secret", clientSecret);

  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`Kakao token refresh failed: ${JSON.stringify(json)}`);
  }
  if (json.refresh_token) {
    console.warn("NOTICE: 새 REFRESH_TOKEN이 발급되었습니다. .env/Secrets를 갱신해 주세요.");
  }
  return json.access_token;
}

loadEnv();

const dryRun = process.argv.includes("--dry-run");
const force = process.argv.includes("--force");
let profiles;
if (process.env.KAKAO_PROFILES_JSON) {
  profiles = JSON.parse(process.env.KAKAO_PROFILES_JSON);
} else {
  const profilePath = fs.existsSync("config/profiles.local.json")
    ? "config/profiles.local.json"
    : "config/profiles.example.json";
  profiles = JSON.parse(fs.readFileSync(profilePath, "utf8"));
}

const baseUrl = (process.env.PUBLIC_BASE_URL || profiles.baseUrl || "https://example.vercel.app").replace(/\/$/, "");
const overrideIssue = getArg("--issue");
const overrideName = getArg("--name");
const overrideLevel = getArg("--level");
const dateStr = getArg("--date") || todayKstIso();

const startDate = process.env.START_DATE || profiles.startDate || dateStr;
const intervalDays = Math.max(1, parseInt(process.env.INTERVAL_DAYS || String(profiles.intervalDays || 3), 10));

let scheduledIssueNumber = 1;
if (overrideIssue) {
  scheduledIssueNumber = parseInt(overrideIssue, 10);
} else {
  const days = diffDays(dateStr, startDate);
  if (!force) {
    if (days < 0) {
      console.log(`SKIP: 발행 시작일(${startDate}) 이전입니다. (오늘: ${dateStr})`);
      process.exit(0);
    }
    if (days % intervalDays !== 0) {
      console.log(`SKIP: 오늘은 발행일이 아닙니다. (${startDate} 기준 ${intervalDays}일 간격, 경과 ${days}일)`);
      process.exit(0);
    }
  }
  scheduledIssueNumber = Math.max(1, Math.min(71, Math.floor(Math.max(0, days) / intervalDays) + 1));
}

const targets =
  overrideName || overrideLevel
    ? [
        {
          name: overrideName || profiles.children[0]?.name || "아이",
          level: overrideLevel || profiles.children[0]?.level || "elem_mid",
          issueNumber: scheduledIssueNumber
        }
      ]
    : profiles.children.map((c) => ({
        name: c.name,
        level: c.level,
        issueNumber: scheduledIssueNumber
      }));

let accessToken = null;
let wifeAccessToken = null;
if (!dryRun) {
  accessToken = await refreshAccessToken(process.env.KAKAO_REFRESH_TOKEN, process.env.KAKAO_ACCESS_TOKEN);
  if (!accessToken) {
    console.error("ERR: KAKAO_ACCESS_TOKEN 또는 KAKAO_REFRESH_TOKEN이 설정되지 않았습니다.");
    console.error("먼저 node scripts/kakao/oauth-helper.mjs 로 토큰을 발급받아 주세요.");
    process.exit(1);
  }
  if (process.env.KAKAO_WIFE_REFRESH_TOKEN) {
    wifeAccessToken = await refreshAccessToken(process.env.KAKAO_WIFE_REFRESH_TOKEN, null);
  }
}

for (const child of targets) {
  const issueId = String(child.issueNumber).padStart(3, "0");
  const jsonPath = path.join("content", "issues", issueId, `${child.level}.json`);
  if (!fs.existsSync(jsonPath)) {
    console.error(`SKIP: ${jsonPath} 파일이 아직 발행되지 않았습니다.`);
    continue;
  }

  const issue = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const params = new URLSearchParams({
    issue: issueId,
    level: child.level,
    name: child.name,
    date: dateStr
  });
  const linkUrl = `${baseUrl}/?${params.toString()}`;
  const headline = issue.page1.headline.replace(/\n/g, " ");
  const levelLabel = LEVEL_LABELS[child.level] || child.level;

  const templateObject = {
    object_type: "text",
    text:
      `[제${issue.meta.issueNumber}호] ${child.name}의 한국사 신문\n` +
      `주제: ${issue.meta.topic} (${levelLabel})\n\n` +
      `"${headline}"\n` +
      `${issue.page1.lead}\n\n` +
      `아래 버튼을 눌러 신문을 읽고 문제도 풀어 보세요!`,
    link: {
      web_url: linkUrl,
      mobile_web_url: linkUrl
    },
    button_title: `${child.name} 신문 읽고 문제 풀기`
  };

  if (dryRun) {
    console.log(`=== [DRY-RUN] ${child.name} (제${issue.meta.issueNumber}호, ${dateStr}) ===`);
    console.log(JSON.stringify(templateObject, null, 2));
    continue;
  }

  const res = await fetch("https://kapi.kakao.com/v2/api/talk/memo/default/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/x-www-form-urlencoded;charset=utf-8"
    },
    body: new URLSearchParams({ template_object: JSON.stringify(templateObject) })
  });
  const result = await res.json();
  if (!res.ok) {
    console.error(`FAIL (${child.name}):`, result);
    process.exit(1);
  }
  console.log(`SENT TO ME (${child.name}, 제${issue.meta.issueNumber}호):`, result);

  // Send directly to wife's KakaoTalk ('나와의 채팅') if KAKAO_WIFE_REFRESH_TOKEN is configured
  if (wifeAccessToken) {
    const wRes = await fetch("https://kapi.kakao.com/v2/api/talk/memo/default/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${wifeAccessToken}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8"
      },
      body: new URLSearchParams({ template_object: JSON.stringify(templateObject) })
    });
    const wResult = await wRes.json();
    console.log(`SENT TO WIFE (${child.name}, 제${issue.meta.issueNumber}호):`, wRes.ok ? wResult : `FAIL ${JSON.stringify(wResult)}`);
  }

  // Also send to configured Kakao friends (e.g. "마누라") if friends scope & team consent are active
  const friendNames = Array.isArray(profiles.friendNames) ? profiles.friendNames : [];
  if (friendNames.length > 0) {
    const fRes = await fetch("https://kapi.kakao.com/v1/api/talk/friends?limit=100", {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const fJson = await fRes.json();
    if (fRes.ok && Array.isArray(fJson.elements)) {
      const matched = fJson.elements.filter((el) =>
        friendNames.some((fn) => (el.profile_nickname || "").includes(fn))
      );
      if (matched.length > 0) {
        const uuids = matched.map((m) => m.uuid);
        const sendF = await fetch("https://kapi.kakao.com/v1/api/talk/friends/message/default/send", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/x-www-form-urlencoded;charset=utf-8"
          },
          body: new URLSearchParams({
            receiver_uuids: JSON.stringify(uuids),
            template_object: JSON.stringify(templateObject)
          })
        });
        const sendFJson = await sendF.json();
        console.log(`SENT TO FRIENDS (${matched.map((m) => m.profile_nickname).join(",")}, ${child.name}):`, sendF.ok ? sendFJson : `FAIL ${JSON.stringify(sendFJson)}`);
      } else {
        console.log(`INFO: 친구목록에서 [${friendNames.join(", ")}] 미발견 (카카오디벨로퍼스 팀 멤버 초대 및 친구 동의 완료 시 자동 발송됩니다).`);
      }
    } else {
      console.log(`INFO: 친구목록 조회 보류 (${fJson.msg || fRes.status})`);
    }
  }
}
