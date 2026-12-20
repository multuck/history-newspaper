# 04. 시스템 아키텍처 및 디자인 설계 (System Architecture)

## 1. 전체 구조 요약 (Zero-Cost Static-First Architecture)

```mermaid
flowchart LR
    A["호수별 JSON 콘텐츠<br/>(content/issues/001~071)"] --> B["하네스 자동 검증<br/>(validate-issue.mjs)"]
    C["공유 이미지 자산<br/>(실제 유물 사진 + AI 삽화)"] --> D["정적 웹 빌드<br/>(Vite + TypeScript)"]
    B --> D
    D --> E["무료 정적 호스팅<br/>(Vercel / Cloudflare Pages / GitHub Pages)"]
    E --> F["모바일 카톡 인앱 브라우저<br/>(신문 열람 + 즉시 채점/해설)"]
    E --> G["원클릭 A4 3쪽 PDF 출력<br/>(@media print 전용 레이아웃)"]
    H["스케줄러<br/>(GitHub Actions / 로컬)"] --> I["카카오톡 '나에게 보내기' API<br/>(부모님 카톡으로 링크 전송)"]
    I --> F
```

---

## 2. 핵심 설계 원칙

### 2.1 기술 스택 (초경량 · 고속 로딩)
- **웹 앱**: `Vite` + `TypeScript` + 순수 모듈형 CSS (`screen.css` + `print.css`)
  - 무거운 프레임워크를 배제해 번들 크기를 최소화 → **학원차 등 모바일 환경에서 카톡 인앱 브라우저로 1초 내 로딩**.
- **타이포그래피 (샘플 흑백 에디토리얼 톤 재현)**:
  - 제호·헤드라인: `Noto Serif KR` (명조 계열, 정통 신문 느낌)
  - 본문·도표·문제지: `Pretendard` 또는 `Noto Sans KR` (모바일/인쇄 가독성 최적화)
  - 컬러 팔레트: `#FFFFFF` 종이 배경, `#111827` 진한 먹색 잉크, `#374151` 보조 텍스트, `#E5E7EB` 얇은 구분선 (흑백 프린터 출력 시에도 100% 선명).
- **상태 저장**: 서버 DB 없음.
  - 개인화(아이 이름, 날짜, 호수, 난이도): **URL 쿼리 파라미터** (`?issue=001&level=elem_mid&name=재이&date=2026-12-19`)
  - 문제 풀이 임시 저장: 브라우저 `localStorage` (`history-news:v1:{issue}:{level}`)

### 2.2 이미지 자산 공유 전략 (비용·토큰 75% 절감)
- 같은 호수(예: 제1호 구석기 시대)의 4개 난이도(`elem_mid`, `elem_high`, `middle`, `high`)는 **동일한 실제 유물 사진(1~2장)과 AI 흑백 삽화(1장)**를 공유합니다.
- 저장 경로: `web/public/assets/issues/{001..071}/photo-1.jpg`, `photo-2.jpg`, `illustration.png`
- 모든 사진은 JSON 내 `credit`과 `license` 필드를 필수 렌더링하여 저작권 출처를 자동 표기합니다.

---

## 3. 듀얼 렌더링 설계 (모바일 웹 ↔ A4 3쪽 PDF 출력)

### 3.1 모바일 뷰 (`@media screen` & `< 768px`)
- 상단 고정 유틸리티 바:
  - 난이도 전환 탭 (`초4~5` | `초6` | `중1~3` | `고1~3`)
  - `호수 목록` 이동 버튼
  - `PDF 저장 / 인쇄` 버튼 + `정답지 포함` 체크박스
- 본문: 2단 기사도 모바일에서는 자연스럽게 **1단 세로 스크롤**로 전환되어 폰에서 확대 없이 편안하게 읽기 가능.
- 3쪽 문제지:
  - 객관식/OX: 큰 터치 버튼 카드
  - 빈칸/단답형: 텍스트 입력창 (공백 무시·유사 정답 `acceptableAnswers` 자동 판정)
  - 생각해보기: 텍스트 영역 + `모범답안 보기` 토글
  - 하단 `채점하기` 버튼 → 점수 배지, 문항별 O/X 표시, 상세 해설 즉시 전개.

### 3.2 A4 3쪽 인쇄/PDF 뷰 (`@media print`)
- `@page { size: A4 portrait; margin: 10mm 11mm; }`
- 웹 전용 상단 바, 채점 버튼, 해설 토글은 `display: none !important`로 자동 숨김.
- **정확한 3쪽 페이지 분할**:
  - `.newspaper-page-1` (`break-after: page`): 1면 (2단 기사 + 사진 + 숫자 4칸 + 사실과 짐작 박스)
  - `.newspaper-page-2` (`break-after: page`): 2면 (`[04]` 생활 모습 + `[05]` 사건과 인물 + `[06]` 역사 흐름)
  - `.newspaper-page-3`: 3면 (연필로 풀 수 있는 인쇄용 문제지 박스)
  - `.newspaper-page-4-answers` (선택 토글 켜진 경우만 출력): 부모님 채점용 정답·해설지
- 각 쪽 우측 하단에 샘플과 동일한 꼬리말 자동 출력: `{이름}의 한국사 신문 · 제{N}호 · {p} / 3 쪽`

---

## 4. 디렉토리 상세 구조 (개발 단계 생성 예정)

```text
web/
├── index.html                  # 진입 HTML (폰트, OG 메타태그 포함)
├── package.json
├── public/
│   ├── data/
│   │   ├── index.json          # 전체 발행 호수 인덱스 (목록/검색용)
│   │   └── issues/001/         # 검증 완료된 호수별 JSON (elem_mid.json 등)
│   └── assets/issues/001/      # 실제 유물 사진 & AI 흑백 삽화
└── src/
    ├── main.ts                 # URL 파라미터 파싱 & 앱 부트스트랩
    ├── types/issue.ts          # issue.schema.json 대응 TypeScript 타입
    ├── renderers/
    │   ├── page1.ts            # 1면 렌더러
    │   ├── page2.ts            # 2면 렌더러
    │   └── page3-quiz.ts       # 3면 문제지 + 즉시 채점 엔진
    └── styles/
        ├── base.css            # 에디토리얼 타이포그래피 & 토큰
        ├── screen.css          # 모바일·데스크톱 반응형 스타일
        └── print.css           # A4 3쪽 정밀 인쇄/PDF 스타일
```
