# 호수별 한국사 신문 + 문제지 생성 표준 프롬프트

## 입력 파라미터
- `issueNumber`: 1 ~ 71 (`docs/02-curriculum-71.md` 참조)
- `level`: `elem_mid` (초4~5) | `elem_high` (초6) | `middle` (중1~3) | `high` (고1~3)

## 생성 규칙 (토큰·품질 최적화)
1. 반드시 `harness/schemas/issue.schema.json` 스키마를 100% 준수하는 단일 JSON 파일로 출력한다.
2. 난이도 기준은 `docs/03-difficulty-rubric.md`의 해당 `level` 행만 참조한다.
3. **A4 4쪽 문해력 강화 분량 예산(자동 검증 기준)**:
   - `page1.headline`: 35자 이내 (줄바꿈 1회 가능)
   - `page1.lead`: 150자 이내
   - `page1.leftColumnParagraphs` + `rightColumnParagraphs` 합계: **1,150~1,600자** (1면 커버스토리 전반부)
   - `page1_cont.sections` (2~3개 소제목 기사): 합계 **1,050~1,550자** (2면 심층 특집 후반부 — 1·2면 합계 **2,200~3,100자** 확보!)
   - `page1_cont.vocabulary`: 3~4개 핵심 역사·문해력 어휘 (단어 + 뜻풀이 + 예문/맥락)
   - `page2.section04.features`: 5개 항목 (각 110자 이내) + 인용구 1개 (3면 렌더링)
   - `page2.section05`: 인물/사건 2개 + 이정표 4개
   - `page2.section06`: 연표 4~6노드 + 비교 박스(좌/우 각 4개) + 4단계 순서도
   - `page3_quiz.questions`: 총 6~7문항 (4면 렌더링, 1~2면 독해 내용 연계)
     - `mcq` (객관식 4지선다): 2~3문항
     - `ox` (OX 퀴즈): 2문항
     - `short` (빈칸/단답형): 1~2문항 (`acceptableAnswers`에 띄어쓰기/동의어 변형 포함)
     - `essay` (생각해보기 서술형): 1문항 (`sampleAnswer` 포함)
4. **고증 & 출처**:
   - 실제 유물·유적 사진은 국가유산청(공공누리 제1유형) 또는 Wikimedia Commons(CC BY-SA / Public Domain) 출처·라이선스를 반드시 기입한다.
   - 삽화는 `credit: "그림: 이 신문을 위해 새로 그린 삽화"`로 고정하고, AI 이미지 생성용 `prompt`를 함께 기록한다.
5. 생성 직후 반드시 `node harness/scripts/validate-issue.mjs <파일경로>`를 실행해 통과를 확인한다.
