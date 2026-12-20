import { NewspaperIssue, RenderContext } from "../types/issue";
import { escapeHtml, formatMastheadTitle, renderIcon } from "../utils/icons";

const CIRCLED_NUMS = ["❶", "❷", "❸", "❹"];

export function renderPage2(issue: NewspaperIssue, ctx: RenderContext): string {
  const masthead = formatMastheadTitle(ctx.childName);
  const { meta, page2 } = issue;
  const { section04, section05, section06 } = page2;

  const featureCardsHtml = section04.features
    .map(
      (f) => `
      <div class="feature-item">
        <div class="feature-icon" aria-hidden="true">${renderIcon(f.icon)}</div>
        <div class="feature-content">
          <h4>${escapeHtml(f.title)}</h4>
          <p>${escapeHtml(f.body)}</p>
        </div>
      </div>`
    )
    .join("");

  const peopleHtml = section05.people
    .map(
      (p) => `
      <div class="person-card">
        <h4>${escapeHtml(p.name)}</h4>
        <p>${escapeHtml(p.summary)}</p>
      </div>`
    )
    .join("");

  const milestonesHtml = section05.milestones
    .map(
      (m) => `
      <div class="milestone-cell">
        <div class="milestone-year">${escapeHtml(m.year)}</div>
        <p class="milestone-event">${escapeHtml(m.event)}</p>
      </div>`
    )
    .join("");

  const timelineHtml = section06.timeline
    .map(
      (node) => `
      <div class="timeline-node">
        <div class="timeline-period">${escapeHtml(node.period)}</div>
        <div class="timeline-dot" aria-hidden="true"></div>
        <div class="timeline-title">${escapeHtml(node.title)}</div>
        <div class="timeline-detail">${escapeHtml(node.detail)}</div>
      </div>`
    )
    .join("");

  const compLeftHtml = section06.comparison.leftItems
    .map((item) => `<span><strong class="dot-solid">●</strong> ${escapeHtml(item)}</span>`)
    .join("");

  const compRightHtml = section06.comparison.rightItems
    .map((item) => `<span><strong class="dot-hollow">○</strong> ${escapeHtml(item)}</span>`)
    .join("");

  const processHtml = section06.processSteps
    .map(
      (s, idx) => `
      <div class="process-step">
        <div class="process-step-title">${CIRCLED_NUMS[idx] || s.step} ${escapeHtml(s.title)}</div>
        <p class="process-step-desc">${escapeHtml(s.desc)}</p>
      </div>`
    )
    .join(`<div class="process-arrow" aria-hidden="true">→</div>`);

  return `
    <article class="newspaper-page newspaper-page-2" aria-label="한국사 신문 3쪽">
      <header class="inner-page-header">
        <span>${escapeHtml(masthead)} · 제${meta.issueNumber}호</span>
        <span>오늘의 주제 · ${escapeHtml(meta.topic)}</span>
      </header>

      <section class="p2-section">
        <div class="section-heading">
          <div class="section-heading-left">
            <span class="section-badge">04</span>
            <h3>${escapeHtml(section04.title)}</h3>
          </div>
          <span class="section-tag">${escapeHtml(section04.tag)}</span>
        </div>
        <p class="section-intro">${escapeHtml(section04.intro)}</p>

        <figure class="p2-illustration">
          <img src="${escapeHtml(section04.illustration.src)}" alt="${escapeHtml(section04.illustration.alt)}" />
          <figcaption>
            <span>${escapeHtml(section04.illustration.caption)}</span>
            <span class="illus-credit">${escapeHtml(section04.illustration.credit)}</span>
          </figcaption>
        </figure>

        <div class="features-grid">
          ${featureCardsHtml}
          <blockquote class="quote-callout">
            <p>“${escapeHtml(section04.quote.text)}”</p>
            <footer>— ${escapeHtml(section04.quote.label)}</footer>
          </blockquote>
        </div>
      </section>

      <section class="p2-section">
        <div class="section-heading">
          <div class="section-heading-left">
            <span class="section-badge">05</span>
            <h3>${escapeHtml(section05.title)}</h3>
          </div>
          <span class="section-tag">${escapeHtml(section05.tag)}</span>
        </div>
        <p class="section-intro">${escapeHtml(section05.intro)}</p>

        <div class="people-grid">
          ${peopleHtml}
        </div>

        <div class="milestones-wrap">
          <div class="sub-label">${escapeHtml(section05.milestonesTitle)}</div>
          <div class="milestones-grid">
            ${milestonesHtml}
          </div>
        </div>
      </section>

      <section class="p2-section">
        <div class="section-heading">
          <div class="section-heading-left">
            <span class="section-badge">06</span>
            <h3>${escapeHtml(section06.title)}</h3>
          </div>
          <span class="section-tag">${escapeHtml(section06.tag)}</span>
        </div>

        <div class="timeline-track">
          ${timelineHtml}
        </div>

        <div class="comparison-grid">
          <div class="comparison-box comp-left">
            <h4>${escapeHtml(section06.comparison.leftTitle)}</h4>
            <div class="comp-items">${compLeftHtml}</div>
          </div>
          <div class="comparison-box comp-right">
            <h4>${escapeHtml(section06.comparison.rightTitle)}</h4>
            <div class="comp-items">${compRightHtml}</div>
          </div>
        </div>

        <div class="process-wrap">
          <div class="sub-label">${escapeHtml(section06.processTitle)}</div>
          <div class="process-flow">
            ${processHtml}
          </div>
        </div>
      </section>

      <footer class="page-footer">
        ${escapeHtml(masthead)} · 제${meta.issueNumber}호 · 3 / 4 쪽
      </footer>
    </article>
  `;
}
