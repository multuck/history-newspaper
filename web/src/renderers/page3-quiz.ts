import { LEVEL_LABELS, NewspaperIssue, QuizQuestion, RenderContext } from "../types/issue";
import { escapeHtml, formatMastheadTitle } from "../utils/icons";

const TYPE_LABELS: Record<QuizQuestion["type"], string> = {
  mcq: "객관식",
  ox: "OX 퀴즈",
  short: "빈칸·단답",
  essay: "생각해보기"
};

const CHOICE_CIRCLES = ["①", "②", "③", "④", "⑤"];

export interface QuizState {
  answers: Record<string, string>;
  graded: boolean;
}

export function getQuizStorageKey(issueNumber: number, level: string): string {
  return `history-news:v1:${String(issueNumber).padStart(3, "0")}:${level}`;
}

export function loadQuizState(issueNumber: number, level: string): QuizState {
  try {
    const raw = localStorage.getItem(getQuizStorageKey(issueNumber, level));
    if (raw) {
      const parsed = JSON.parse(raw);
      return { answers: parsed.answers || {}, graded: Boolean(parsed.graded) };
    }
  } catch {
    // ignore storage errors
  }
  return { answers: {}, graded: false };
}

export function saveQuizState(issueNumber: number, level: string, state: QuizState): void {
  try {
    localStorage.setItem(getQuizStorageKey(issueNumber, level), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function normalizeShort(val: string): string {
  return val.trim().replace(/\s+/g, "").toLowerCase();
}

export function evaluateQuestion(q: QuizQuestion, rawAnswer: string | undefined): "correct" | "wrong" | "essay" | "empty" {
  if (q.type === "essay") {
    return rawAnswer && rawAnswer.trim().length > 0 ? "essay" : "empty";
  }
  if (rawAnswer === undefined || rawAnswer === "") return "empty";

  if (q.type === "mcq") {
    return Number(rawAnswer) === q.answer ? "correct" : "wrong";
  }
  if (q.type === "ox") {
    const boolVal = rawAnswer === "true";
    return boolVal === q.answer ? "correct" : "wrong";
  }
  if (q.type === "short") {
    const norm = normalizeShort(rawAnswer);
    const acceptable = (q.acceptableAnswers && q.acceptableAnswers.length > 0
      ? q.acceptableAnswers
      : [String(q.answer ?? "")]
    ).map(normalizeShort);
    return acceptable.includes(norm) ? "correct" : "wrong";
  }
  return "empty";
}

function formatCorrectAnswer(q: QuizQuestion): string {
  if (q.type === "mcq" && typeof q.answer === "number" && q.choices) {
    return `${CHOICE_CIRCLES[q.answer] || q.answer + 1} ${q.choices[q.answer]}`;
  }
  if (q.type === "ox") {
    return q.answer ? "O (맞다)" : "X (틀리다)";
  }
  if (q.type === "short") {
    return String(q.answer ?? "");
  }
  return q.sampleAnswer || "예시 답안 참고";
}

export function renderPage3Quiz(
  issue: NewspaperIssue,
  ctx: RenderContext,
  state: QuizState,
  includeAnswerSheetInPrint: boolean
): string {
  const masthead = formatMastheadTitle(ctx.childName);
  const { meta, page3_quiz } = issue;
  const levelLabel = LEVEL_LABELS[meta.level];

  const autoGradable = page3_quiz.questions.filter((q) => q.type !== "essay");
  let correctCount = 0;
  if (state.graded) {
    for (const q of autoGradable) {
      if (evaluateQuestion(q, state.answers[q.id]) === "correct") correctCount++;
    }
  }

  const scoreBannerHtml = state.graded
    ? `
      <div class="quiz-score-banner no-print" role="status">
        <div class="score-main">
          자동 채점 결과: <strong>${correctCount} / ${autoGradable.length}</strong> 정답
          <span class="score-note">(생각해보기 서술형은 아래 예시 답안과 비교해 보세요!)</span>
        </div>
        <button type="button" class="btn-secondary btn-reset-quiz" data-action="reset-quiz">다시 풀기</button>
      </div>`
    : "";

  const questionsHtml = page3_quiz.questions
    .map((q, idx) => {
      const userVal = state.answers[q.id] ?? "";
      const result = state.graded ? evaluateQuestion(q, userVal) : null;
      const statusClass = result ? `q-status-${result}` : "";
      const promptHtml = escapeHtml(q.prompt).replace(/\n/g, "<br />");

      let inputHtml = "";
      if (q.type === "mcq" && q.choices) {
        const choicesHtml = q.choices
          .map((c, cIdx) => {
            const isSelected = userVal === String(cIdx);
            const isCorrectChoice = state.graded && cIdx === q.answer;
            const cls = [
              "choice-btn",
              isSelected ? "selected" : "",
              isCorrectChoice ? "is-correct-choice" : ""
            ]
              .filter(Boolean)
              .join(" ");
            return `
              <button type="button" class="${cls}" data-qid="${escapeHtml(q.id)}" data-val="${cIdx}" ${
                state.graded ? "disabled" : ""
              }>
                <span class="choice-num">${CHOICE_CIRCLES[cIdx] || cIdx + 1}</span>
                <span class="choice-text">${escapeHtml(c)}</span>
              </button>`;
          })
          .join("");
        inputHtml = `<div class="mcq-choices">${choicesHtml}</div>`;
      } else if (q.type === "ox") {
        inputHtml = `
          <div class="ox-choices">
            <button type="button" class="ox-btn ${userVal === "true" ? "selected" : ""} ${
              state.graded && q.answer === true ? "is-correct-choice" : ""
            }" data-qid="${escapeHtml(q.id)}" data-val="true" ${state.graded ? "disabled" : ""}>
              <strong>O</strong> <span>맞다</span>
            </button>
            <button type="button" class="ox-btn ${userVal === "false" ? "selected" : ""} ${
              state.graded && q.answer === false ? "is-correct-choice" : ""
            }" data-qid="${escapeHtml(q.id)}" data-val="false" ${state.graded ? "disabled" : ""}>
              <strong>X</strong> <span>틀리다</span>
            </button>
          </div>`;
      } else if (q.type === "short") {
        inputHtml = `
          <div class="short-input-wrap">
            <input
              type="text"
              id="q-${escapeHtml(q.id)}"
              name="q-${escapeHtml(q.id)}"
              class="short-input"
              placeholder="정답을 입력하세요"
              value="${escapeHtml(userVal)}"
              data-qid="${escapeHtml(q.id)}"
              ${state.graded ? "readonly" : ""}
            />
            <div class="print-write-line print-only">답: ___________________________</div>
          </div>`;
      } else if (q.type === "essay") {
        inputHtml = `
          <div class="essay-input-wrap">
            <textarea
              id="q-${escapeHtml(q.id)}"
              name="q-${escapeHtml(q.id)}"
              class="essay-input"
              rows="3"
              placeholder="자신의 생각을 자유롭게 적어 보세요."
              data-qid="${escapeHtml(q.id)}"
            >${escapeHtml(userVal)}</textarea>
            <div class="print-essay-lines print-only">
              <div class="line"></div>
              <div class="line"></div>
              <div class="line"></div>
            </div>
          </div>`;
      }

      const feedbackHtml = state.graded
        ? `
          <div class="quiz-feedback no-print">
            <div class="feedback-head">
              ${
                result === "correct"
                  ? `<span class="badge-ok">정답입니다!</span>`
                  : result === "essay"
                    ? `<span class="badge-essay">예시 답안 확인</span>`
                    : `<span class="badge-no">${result === "empty" ? "미응답" : "다시 확인해 보세요"} · 정답: ${escapeHtml(
                        formatCorrectAnswer(q)
                      )}</span>`
              }
            </div>
            ${
              q.type === "essay" && q.sampleAnswer
                ? `<p class="sample-answer"><strong>예시 답안:</strong> ${escapeHtml(q.sampleAnswer)}</p>`
                : ""
            }
            <p class="feedback-exp">${escapeHtml(q.explanation)}</p>
          </div>`
        : "";

      return `
        <div class="quiz-card ${statusClass}" data-question-id="${escapeHtml(q.id)}">
          <div class="quiz-card-head">
            <span class="quiz-num">Q${idx + 1}</span>
            <span class="quiz-type-tag">${TYPE_LABELS[q.type]}</span>
          </div>
          <p class="quiz-prompt">${promptHtml}</p>
          ${inputHtml}
          ${feedbackHtml}
        </div>`;
    })
    .join("");

  const answerSheetItems = page3_quiz.questions
    .map(
      (q, idx) => `
      <div class="answer-sheet-row">
        <div class="answer-sheet-q"><strong>Q${idx + 1} (${TYPE_LABELS[q.type]})</strong> · 정답: ${escapeHtml(
          formatCorrectAnswer(q)
        )}</div>
        <p class="answer-sheet-exp">${escapeHtml(q.explanation)}</p>
      </div>`
    )
    .join("");

  return `
    <article class="newspaper-page newspaper-page-3" aria-label="한국사 신문 4쪽 문제지">
      <header class="inner-page-header">
        <span>${escapeHtml(masthead)} · 제${meta.issueNumber}호</span>
        <span>${escapeHtml(levelLabel)} 맞춤 문제지 · ${escapeHtml(meta.topic)}</span>
      </header>

      <section class="p3-header-box">
        <div class="p3-title-row">
          <div>
            <h2 class="p3-title">${escapeHtml(page3_quiz.title)}</h2>
            <p class="p3-subtitle">${escapeHtml(page3_quiz.subtitle)}</p>
          </div>
          <div class="print-student-info print-only">
            <span>이름: ${escapeHtml(ctx.childName || "____________")}</span>
            <span>점수: ____ / ${autoGradable.length}</span>
          </div>
        </div>
      </section>

      ${scoreBannerHtml}

      <section class="quiz-list">
        ${questionsHtml}
      </section>

      <div class="quiz-actions no-print">
        ${
          !state.graded
            ? `<button type="button" class="btn-primary btn-grade" data-action="grade-quiz">채점하고 해설 보기</button>`
            : `<button type="button" class="btn-secondary" data-action="reset-quiz">처음부터 다시 풀기</button>`
        }
      </div>

      <footer class="page-footer">
        ${escapeHtml(masthead)} · 제${meta.issueNumber}호 · 4 / 4 쪽
      </footer>
    </article>

    <article class="newspaper-page newspaper-page-4-answers ${
      includeAnswerSheetInPrint ? "include-in-print" : "exclude-from-print"
    }" aria-label="부모님용 정답 및 해설지">
      <header class="inner-page-header">
        <span>${escapeHtml(masthead)} · 제${meta.issueNumber}호</span>
        <span>정답 및 해설지 (${escapeHtml(levelLabel)})</span>
      </header>
      <h3 class="answer-sheet-title">제${meta.issueNumber}호 정답 및 해설</h3>
      <div class="answer-sheet-list">
        ${answerSheetItems}
      </div>
      <footer class="page-footer">
        ${escapeHtml(masthead)} · 제${meta.issueNumber}호 · 정답지
      </footer>
    </article>
  `;
}
