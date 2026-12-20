# Token Efficiency & Productivity Rules

1. **Context Hygiene**:
   - Start every task by checking `AGENTS.md` and `docs/00-status.md` only.
   - Never bulk-read multiple `content/issues/**/*.json` files unless explicitly performing a cross-issue audit.
2. **Schema-First Authoring**:
   - All newspaper issues and quizzes MUST conform to `harness/schemas/issue.schema.json`.
   - Always run `node harness/scripts/validate-issue.mjs <file>` immediately after generating or editing an issue JSON.
3. **Modular Code & Files**:
   - Keep source files focused and under ~250 lines when practical.
   - Separate static templates, CSS print rules, quiz engine, and content JSON so UI edits never require re-generating content.
4. **Zero-Waste Communication**:
   - Record settled decisions in `docs/00-status.md` so the user is never asked the same question twice.
   - Keep secrets (`.env`, Kakao REST API keys, access tokens) strictly out of git and documentation.
