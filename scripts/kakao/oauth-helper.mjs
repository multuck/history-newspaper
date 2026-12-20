#!/usr/bin/env node
/**
 * Kakao OAuth Helper ('나에게 보내기' talk_message 권한 최초 1회 토큰 발급용)
 * Usage:
 *   1) .env에 KAKAO_REST_API_KEY, KAKAO_REDIRECT_URI 입력
 *   2) node scripts/kakao/oauth-helper.mjs         -> 인가 URL 출력
 *   3) 브라우저 동의 후 리다이렉트된 code 파라미터를 전달:
 *      node scripts/kakao/oauth-helper.mjs --code=<AUTHORIZATION_CODE>
 */
import fs from "node:fs";

function loadEnv() {
  if (!fs.existsSync(".env")) return;
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}

loadEnv();

const restKey = process.env.KAKAO_REST_API_KEY;
const clientSecret = process.env.KAKAO_CLIENT_SECRET || "";
const redirectUri = process.env.KAKAO_REDIRECT_URI || "http://localhost:3000/oauth/kakao";

if (!restKey) {
  console.error("ERR: .env 파일에 KAKAO_REST_API_KEY를 먼저 입력해 주세요.");
  process.exit(1);
}

const codeArg = process.argv.find((a) => a.startsWith("--code="));
if (!codeArg) {
  const authUrl =
    `https://kauth.kakao.com/oauth/authorize?client_id=${encodeURIComponent(restKey)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code&scope=talk_message`;
  console.log("\n[1단계] 아래 URL을 브라우저에서 열어 카카오 로그인 및 '카카오톡 메시지 전송'에 동의하세요:\n");
  console.log(authUrl);
  console.log("\n[2단계] 리다이렉트된 주소창의 ?code=... 값을 복사해 아래처럼 실행하세요:");
  console.log("  node scripts/kakao/oauth-helper.mjs --code=복사한코드\n");
  process.exit(0);
}

const code = codeArg.slice("--code=".length);
const body = new URLSearchParams({
  grant_type: "authorization_code",
  client_id: restKey,
  redirect_uri: redirectUri,
  code
});
if (clientSecret) body.set("client_secret", clientSecret);

const res = await fetch("https://kauth.kakao.com/oauth/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
  body
});

const json = await res.json();
if (!res.ok) {
  console.error("토큰 발급 실패:", json);
  process.exit(1);
}

console.log("\n토큰 발급 성공! 아래 값을 .env 또는 GitHub Secrets에 저장하세요:\n");
console.log(`KAKAO_ACCESS_TOKEN=${json.access_token}`);
console.log(`KAKAO_REFRESH_TOKEN=${json.refresh_token}\n`);
