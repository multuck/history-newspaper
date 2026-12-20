import { NewspaperIssue, RenderContext } from "../types/issue";
import { escapeHtml, formatMastheadTitle } from "../utils/icons";

export function renderPage1(issue: NewspaperIssue, ctx: RenderContext): string {
  const masthead = formatMastheadTitle(ctx.childName);
  const { meta, page1 } = issue;
  const headlineHtml = escapeHtml(page1.headline).replace(/\n/g, "<br />");

  const leftParas = page1.leftColumnParagraphs
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");

  const rightParas = page1.rightColumnParagraphs
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");

  const photosHtml = page1.photos
    .map(
      (ph) => `
      <figure class="photo-card">
        <img src="${escapeHtml(ph.src)}" alt="${escapeHtml(ph.alt)}" loading="eager" />
      </figure>`
    )
    .join("");

  const captionsText = page1.photos.map((ph) => escapeHtml(ph.caption)).join(" ");
  const creditsText = page1.photos
    .map((ph) => `${escapeHtml(ph.credit)} / ${escapeHtml(ph.license)}`)
    .join(" · ");

  return `
    <article class="newspaper-page newspaper-page-1" aria-label="한국사 신문 1쪽">
      <header class="p1-top-meta">
        <span>제${meta.issueNumber}호</span>
        <span>${escapeHtml(ctx.dateLabel)}</span>
        <span>${meta.stageNumber}단계 · ${escapeHtml(meta.stageTitle)}</span>
      </header>

      <div class="p1-masthead-wrap">
        <div class="p1-masthead-line">
          <span class="ornament" aria-hidden="true">· ———</span>
          <h1 class="p1-masthead-title">${escapeHtml(masthead)}</h1>
          <span class="ornament" aria-hidden="true">——— ·</span>
        </div>
      </div>

      <div class="p1-subtitle-bar">
        오늘의 주제 · ${escapeHtml(meta.topic)}
      </div>

      <section class="p1-hero">
        <h2 class="p1-headline">${headlineHtml}</h2>
        <p class="p1-lead">${escapeHtml(page1.lead)}</p>
      </section>

      <section class="p1-article-grid p1-longform">
        <div class="p1-col-left">
          ${leftParas}
        </div>
        <div class="p1-col-right">
          <div class="p1-photo-strip count-${page1.photos.length}">
            ${photosHtml}
          </div>
          <div class="p1-photo-meta">
            <p class="p1-photo-caption">${captionsText}</p>
            <p class="p1-photo-credit">사진: ${creditsText}</p>
          </div>
          ${rightParas}
        </div>
      </section>

      <div class="p1-continue-mark">▶ 2면 심층 특집으로 계속</div>

      <footer class="page-footer">
        ${escapeHtml(masthead)} · 제${meta.issueNumber}호 · 1 / 4 쪽
      </footer>
    </article>
  `;
}
