# AGENTS.md — 한국사 신문 프로젝트 하네스 가이드

이 파일은 모든 작업 세션의 **단일 진입점(Single Entry Point)**입니다.
토큰 절약과 일관된 품질을 위해 작업 시작 전 이 문서만 먼저 읽고, 필요한 하위 문서만 선택적으로 열람합니다.

---

## 1. 프로젝트 개요 및 확정 의사결정 (Locked Decisions)

- **목표**: 초4 ~ 고3 대상 맞춤형 **한국사 신문(4쪽: 2장 심층 글밥 + 1장 시각 요약 + 1장 문제지)** 생성·배포 시스템
- **커리큘럼**: 선사시대 ~ 대한민국 **71개 주제** 순차 발행
- **난이도 4단계**:
  - `elem_mid`: 초4~5
  - `elem_high`: 초6
  - `middle`: 중1~3
  - `high`: 고1~3
- **웹 배포 & 출력**: 무료 정적 웹 배포(서버 DB 없음, 브라우저 내 즉시 채점/해설) + **A4 4쪽 전용 Print CSS / PDF 출력**
- **시각 자료**: 국가유산청/위키미디어 공공누리 실제 유물·유적 사진 + AI 생성 삽화 혼합 (모든 이미지 출처 필수 표기)
- **문제지 유형**: 혼합형 (객관식 + OX + 빈칸/단답형 + 생각해보기) + 모바일 즉시 자동채점/해설
- **카카오톡 발송**: 카카오톡 **'나에게 보내기' API** (무료, 부모님 수신 후 아이 전달 / 카톡 연동 정보는 추후 입력)

---

## 2. 디렉토리 맵 (Directory Map)

```text
.
├── AGENTS.md                       # 단일 진입점 (본 문서)
├── .agents/rules/                  # 에이전트 상시 적용 규칙
│   ├── token-efficiency.md         # 토큰 절감 및 컨텍스트 관리 규칙
│   └── editorial-style.md          # 신문 편집·역사 고증·출처 규칙
├── docs/                           # 기획 및 설계 문서 (인덱스 기반 열람)
│   ├── 00-status.md                # 현재 단계, 확정 사항, 보류 항목
│   ├── 01-requirements.md          # 상세 요구사항 명세
│   ├── 02-curriculum-71.md         # 71개 한국사 주제 전체 커리큘럼
│   ├── 03-difficulty-rubric.md     # 4단계 학년별 어휘·문장·문제 난이도 기준
│   ├── 04-architecture.md          # 시스템 아키텍처, 정적 웹, PDF, 배포 설계
│   └── 05-delivery-kakao.md        # 카카오톡 '나에게 보내기' API 및 스케줄러 설계
├── harness/                        # 생산성·자동검증 하네스
│   ├── schemas/issue.schema.json   # 신문+문제지 JSON 스키마 (Single Source of Truth)
│   ├── prompts/generate-issue.md   # 호수별 콘텐츠 생성 표준 프롬프트
│   └── scripts/validate-issue.mjs  # 무의존성 JSON·분량·출처 자동 검증 스크립트
├── content/                        # (개발 단계 생성) 호수별 JSON 콘텐츠 & 이미지 메타
└── web/                            # (개발 단계 생성) 정적 웹 앱 + A4 인쇄/PDF 렌더러
```

---

## 3. 토큰 효율화 프로토콜 (Token Efficiency Protocol)

1. **필요 문서만 읽기**: 전체 `docs/`나 여러 호수 JSON을 한꺼번에 읽지 않는다. 작업 대상 호수 1개와 관련 문서 1~2개만 읽는다.
2. **데이터-뷰 분리**: 신문 본문/문제는 절대 HTML/JSX에 하드코딩하지 않고 `content/issues/{번호}/{레벨}.json`으로 관리한다.
3. **스크립트 우선 검증**: JSON 문법, 필수 섹션, A4 분량 초과 여부, 정답 키, 출처 표기는 LLM이 눈으로 검사하지 않고 `node harness/scripts/validate-issue.mjs`로 0토큰 검증한다.
4. **단계 게이트 준수**:
   - `Phase 1 (환경/하네스)` → `Phase 2 (기획)` → `Phase 3 (설계)` → `Phase 4 (1호 프로토타입 개발)` → `Phase 5 (배치 생성 & 카톡 연동)`
   - 상위 단계 승인 전 하위 단계 코드를 임의 작성하지 않는다.

---

## 4. 자주 쓰는 명령어 (Harness Commands)

```powershell
# 개별 호수 JSON 검증
node harness/scripts/validate-issue.mjs content/issues/001/elem_mid.json

# 전체 콘텐츠 일괄 검증
node harness/scripts/validate-issue.mjs --all
```
