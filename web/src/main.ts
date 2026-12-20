import "./styles/base.css";
import "./styles/screen.css";
import "./styles/print.css";

import {
  CurriculumItem,
  DifficultyLevel,
  IssueIndex,
  LEVEL_LABELS,
  NewspaperIssue
} from "./types/issue";
import { renderPage1 } from "./renderers/page1";
import { renderPage1Cont } from "./renderers/page1-cont";
import { renderPage2 } from "./renderers/page2";
import {
  loadQuizState,
  QuizState,
  renderPage3Quiz,
  saveQuizState
} from "./renderers/page3-quiz";
import { escapeHtml, formatMastheadTitle } from "./utils/icons";

const VALID_LEVELS: DifficultyLevel[] = ["elem_mid", "elem_high", "middle", "high"];
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

interface AppState {
  issueId: string;
  level: DifficultyLevel;
  childName: string;
  dateParam: string;
  includeAnswerSheet: boolean;
  archiveOpen: boolean;
  issue: NewspaperIssue | null;
  curriculum: CurriculumItem[];
  index: IssueIndex | null;
  quizState: QuizState;
  error: string | null;
}

function formatKoreanDate(dateStr: string): string {
  const parsed = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const d = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;
}

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseQuery(): Pick<AppState, "issueId" | "level" | "childName" | "dateParam"> {
  const params = new URLSearchParams(window.location.search);
  const rawIssue = params.get("issue") || "001";
  const issueNum = Math.max(1, Math.min(71, parseInt(rawIssue, 10) || 1));
  const issueId = String(issueNum).padStart(3, "0");

  const rawLevel = params.get("level") as DifficultyLevel | null;
  const level: DifficultyLevel =
    rawLevel && VALID_LEVELS.includes(rawLevel) ? rawLevel : "elem_mid";

  const childName = params.get("name") ?? "";
  const dateParam = params.get("date") || todayIso();

  return { issueId, level, childName, dateParam };
}

function syncUrl(state: AppState): void {
  const currentParams = new URLSearchParams(window.location.search);
  const kakaoCode = currentParams.get("code");
  const params = new URLSearchParams();
  params.set("issue", state.issueId);
  params.set("level", state.level);
  if (state.childName.trim()) params.set("name", state.childName.trim());
  if (state.dateParam) params.set("date", state.dateParam);
  if (kakaoCode) params.set("code", kakaoCode);
  const nextUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState({}, "", nextUrl);
}

const state: AppState = {
  ...parseQuery(),
  includeAnswerSheet: false,
  archiveOpen: false,
  issue: null,
  curriculum: [],
  index: null,
  quizState: { answers: {}, graded: false },
  error: null
};

async function loadMetadata(): Promise<void> {
  const [curRes, idxRes] = await Promise.all([
    fetch("data/curriculum.json"),
    fetch("data/index.json")
  ]);
  if (curRes.ok) state.curriculum = await curRes.json();
  if (idxRes.ok) state.index = await idxRes.json();
}

async function loadIssue(): Promise<void> {
  state.error = null;
  try {
    const res = await fetch(`data/issues/${state.issueId}/${state.level}.json`);
    if (!res.ok) {
      throw new Error(`제${parseInt(state.issueId, 10)}호 (${LEVEL_LABELS[state.level]}) 콘텐츠가 아직 발행되지 않았습니다.`);
    }
    state.issue = await res.json();
    state.quizState = loadQuizState(state.issue!.meta.issueNumber, state.level);
    document.title = `${formatMastheadTitle(state.childName)} · 제${state.issue!.meta.issueNumber}호`;
  } catch (err) {
    state.issue = null;
    state.error = err instanceof Error ? err.message : "신문을 불러오지 못했습니다.";
  }
}

function renderToolbar(): string {
  const levelBtns = VALID_LEVELS.map(
    (lv) => `
    <button
      type="button"
      class="level-pill ${state.level === lv ? "active" : ""}"
      data-action="set-level"
      data-level="${lv}"
    >${LEVEL_LABELS[lv]}</button>`
  ).join("");

  return `
    <nav class="utility-bar no-print" aria-label="신문 도구 모음">
      <div class="utility-inner">
        <div class="utility-group">
          <button type="button" class="btn-outline" data-action="toggle-archive">
            71개 커리큘럼
          </button>
          <div class="level-switcher" role="group" aria-label="학년 난이도 선택">
            ${levelBtns}
          </div>
        </div>

        <div class="utility-group utility-right">
          <label class="name-input-wrap">
            <span>아이 이름</span>
            <input
              type="text"
              id="child-name-input"
              placeholder="예: 재이"
              maxlength="12"
              value="${escapeHtml(state.childName)}"
            />
          </label>
          <label class="answer-toggle-wrap">
            <input
              type="checkbox"
              id="include-answers-check"
              ${state.includeAnswerSheet ? "checked" : ""}
            />
            <span>인쇄 시 정답지 포함</span>
          </label>
          <button type="button" class="btn-outline" data-action="copy-link" id="copy-link-btn">
            링크 복사
          </button>
          <button type="button" class="btn-primary" data-action="print-pdf">
            PDF 저장 / 인쇄
          </button>
        </div>
      </div>
    </nav>
  `;
}

function renderArchiveModal(): string {
  if (!state.archiveOpen) return "";
  const published = state.index?.issues || {};

  const rows = state.curriculum
    .map((item) => {
      const id = String(item.issueNumber).padStart(3, "0");
      const isPublished = Boolean(published[id]);
      const isCurrent = id === state.issueId;
      return `
        <button
          type="button"
          class="archive-row ${isPublished ? "published" : "upcoming"} ${isCurrent ? "current" : ""}"
          data-action="select-issue"
          data-issue="${id}"
          ${isPublished ? "" : "disabled"}
        >
          <span class="archive-num">제${item.issueNumber}호</span>
          <span class="archive-stage">${escapeHtml(item.stageTitle)}</span>
          <span class="archive-topic">${escapeHtml(item.topic)}</span>
          <span class="archive-status">${isPublished ? "열람 가능" : "발행 예정"}</span>
        </button>`;
    })
    .join("");

  return `
    <div class="modal-backdrop no-print" data-action="close-archive">
      <div class="modal-panel" role="dialog" aria-modal="true" aria-label="71개 주제 커리큘럼">
        <div class="modal-header">
          <h3>한국사 신문 71개 주제 커리큘럼</h3>
          <button type="button" class="btn-outline" data-action="close-archive">닫기</button>
        </div>
        <div class="archive-list">
          ${rows}
        </div>
      </div>
    </div>
  `;
}

function render(): void {
  const app = document.getElementById("app");
  if (!app) return;

  const ctx = {
    childName: state.childName,
    dateLabel: formatKoreanDate(state.dateParam)
  };

  let bodyHtml = "";
  if (state.error) {
    bodyHtml = `
      <main class="error-box">
        <h2>${escapeHtml(state.error)}</h2>
        <p>상단 '71개 커리큘럼'에서 발행된 호수를 선택해 주세요.</p>
      </main>`;
  } else if (state.issue) {
    bodyHtml = `
      <main class="newspaper-shell">
        ${renderPage1(state.issue, ctx)}
        ${renderPage1Cont(state.issue, ctx)}
        ${renderPage2(state.issue, ctx)}
        ${renderPage3Quiz(state.issue, ctx, state.quizState, state.includeAnswerSheet)}
      </main>`;
  }

  const kakaoCode = new URLSearchParams(window.location.search).get("code");
  const kakaoBannerHtml = kakaoCode
    ? `
      <div class="no-print" style="max-width:840px;margin:12px auto 0;padding:12px 16px;background:#ecfdf5;border:1.5px solid #15803d;border-radius:8px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:13px;">
        <div><strong>카카오 동의 완료!</strong> 아래 버튼을 눌러 인증 코드를 복사해 전달해 주세요.</div>
        <button type="button" class="btn-primary" id="copy-kakao-code-btn">인증 코드 복사</button>
      </div>`
    : "";

  app.innerHTML = `${renderToolbar()}${kakaoBannerHtml}${bodyHtml}${renderArchiveModal()}`;
  const copyCodeBtn = document.getElementById("copy-kakao-code-btn");
  copyCodeBtn?.addEventListener("click", async () => {
    if (!kakaoCode) return;
    try {
      await navigator.clipboard.writeText(kakaoCode);
      copyCodeBtn.textContent = "코드 복사 완료!";
    } catch {
      window.prompt("아래 코드를 복사해 주세요:", kakaoCode);
    }
  });
  bindEvents();
}

function bindEvents(): void {
  const app = document.getElementById("app");
  if (!app) return;

  const nameInput = document.getElementById("child-name-input") as HTMLInputElement | null;
  nameInput?.addEventListener("change", () => {
    state.childName = nameInput.value.trim();
    syncUrl(state);
    if (state.issue) {
      document.title = `${formatMastheadTitle(state.childName)} · 제${state.issue.meta.issueNumber}호`;
    }
    render();
  });

  const answerCheck = document.getElementById("include-answers-check") as HTMLInputElement | null;
  answerCheck?.addEventListener("change", () => {
    state.includeAnswerSheet = answerCheck.checked;
    render();
  });

  app.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;

      if (action === "set-level") {
        const nextLevel = btn.dataset.level as DifficultyLevel;
        if (nextLevel && nextLevel !== state.level) {
          state.level = nextLevel;
          syncUrl(state);
          await loadIssue();
          render();
        }
      } else if (action === "toggle-archive") {
        state.archiveOpen = !state.archiveOpen;
        render();
      } else if (action === "close-archive") {
        state.archiveOpen = false;
        render();
      } else if (action === "select-issue") {
        const nextId = btn.dataset.issue;
        if (nextId) {
          state.issueId = nextId;
          state.archiveOpen = false;
          syncUrl(state);
          await loadIssue();
          render();
        }
      } else if (action === "print-pdf") {
        window.print();
      } else if (action === "copy-link") {
        syncUrl(state);
        try {
          await navigator.clipboard.writeText(window.location.href);
          btn.textContent = "복사 완료!";
          setTimeout(() => {
            btn.textContent = "링크 복사";
          }, 1800);
        } catch {
          window.prompt("아래 링크를 복사해서 카카오톡으로 보내세요:", window.location.href);
        }
      } else if (action === "grade-quiz" && state.issue) {
        state.quizState.graded = true;
        saveQuizState(state.issue.meta.issueNumber, state.level, state.quizState);
        render();
        document.querySelector(".newspaper-page-3")?.scrollIntoView({ behavior: "smooth" });
      } else if (action === "reset-quiz" && state.issue) {
        state.quizState = { answers: {}, graded: false };
        saveQuizState(state.issue.meta.issueNumber, state.level, state.quizState);
        render();
      }
    });
  });

  // MCQ & OX choice clicks
  app.querySelectorAll<HTMLButtonElement>(".choice-btn, .ox-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.issue || state.quizState.graded) return;
      const qid = btn.dataset.qid;
      const val = btn.dataset.val;
      if (qid && val !== undefined) {
        state.quizState.answers[qid] = val;
        saveQuizState(state.issue.meta.issueNumber, state.level, state.quizState);
        render();
      }
    });
  });

  // Short answer & essay text inputs
  app.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(".short-input, .essay-input").forEach((el) => {
    el.addEventListener("input", () => {
      if (!state.issue) return;
      const qid = el.dataset.qid;
      if (qid) {
        state.quizState.answers[qid] = el.value;
        saveQuizState(state.issue.meta.issueNumber, state.level, state.quizState);
      }
    });
  });
}

async function init(): Promise<void> {
  await loadMetadata();
  await loadIssue();
  syncUrl(state);
  render();
}

init();
