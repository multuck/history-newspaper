import { NewspaperIssue, RenderContext } from "../types/issue";
import { escapeHtml, formatMastheadTitle } from "../utils/icons";

export function renderPage1Cont(issue: NewspaperIssue, ctx: RenderContext): string {
  const masthead = formatMastheadTitle(ctx.childName);
  const { meta, page1, page1_cont } = issue;

  const sectionsHtml = page1_cont.sections
    .map(
      (sec) => `
      <div class="deep-section">
        <h3 class="deep-subheading">${escapeHtml(sec.subheading)}</h3>
        ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      </div>`
    )
    .join("");

  const vocabHtml = page1_cont.vocabulary
    .map(
      (v) => `
      <div class="vocab-card">
        <div class="vocab-word">
          <strong>${escapeHtml(v.word)}</strong>
          ${v.hanja ? `<span class="vocab-hanja">(${escapeHtml(v.hanja)})</span>` : ""}
        </div>
        <p class="vocab-meaning">${escapeHtml(v.meaning)}</p>
      </div>`
    )
    .join("");

  const numbersHtml = page1.keyNumbers
    .map(
      (item) => `
      <div class="key-number-cell">
        <div class="key-number-value">${escapeHtml(item.value)}</div>
        <div class="key-number-label">${escapeHtml(item.label)}</div>
      </div>`
    )
    .join("");

  const leftFactItems = page1.factVsInference.leftItems
    .map((it) => `<li><span class="dot-solid">●</span><span>${escapeHtml(it)}</span></li>`)
    .join("");

  const rightFactItems = page1.factVsInference.rightItems
    .map((it) => `<li><span class="dot-hollow">○</span><span>${escapeHtml(it)}</span></li>`)
    .join("");

  return `
    <article class="newspaper-page newspaper-page-1-cont" aria-label="한국사 신문 2쪽 심층 특집">
      <header class="inner-page-header">
        <span>${escapeHtml(masthead)} · 제${meta.issueNumber}호</span>
        <span>${escapeHtml(page1_cont.kicker)} · ${escapeHtml(meta.topic)}</span>
      </header>

      <div class="p1c-title-block">
        <span class="section-badge">심층 특집</span>
        <h2 class="p1c-title">${escapeHtml(page1_cont.title)}</h2>
      </div>

      <section class="p1c-columns">
        ${sectionsHtml}
      </section>

      <section class="vocab-section">
        <div class="strip-label">문해력 쑥쑥 · 오늘의 역사 어휘</div>
        <div class="vocab-grid">
          ${vocabHtml}
        </div>
      </section>

      <section class="p1-numbers-section">
        <div class="strip-label">${escapeHtml(page1.keyNumbersTitle || "숫자로 보는 핵심")}</div>
        <div class="key-numbers-grid">
          ${numbersHtml}
        </div>
      </section>

      <section class="p1-fact-box">
        <div class="fact-box-header">${escapeHtml(page1.factVsInference.title)}</div>
        <div class="fact-box-grid">
          <div class="fact-col fact-col-left">
            <h3>${escapeHtml(page1.factVsInference.leftTitle)}</h3>
            <ul>${leftFactItems}</ul>
          </div>
          <div class="fact-col fact-col-right">
            <h3>${escapeHtml(page1.factVsInference.rightTitle)}</h3>
            <ul>${rightFactItems}</ul>
          </div>
        </div>
        ${
          page1.factVsInference.footnote
            ? `<p class="fact-footnote">※ ${escapeHtml(page1.factVsInference.footnote)}</p>`
            : ""
        }
      </section>

      <footer class="page-footer">
        ${escapeHtml(masthead)} · 제${meta.issueNumber}호 · 2 / 4 쪽
      </footer>
    </article>
  `;
}
