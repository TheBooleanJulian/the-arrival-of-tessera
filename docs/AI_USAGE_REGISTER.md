# AI Usage Register — The Arrival of Tessera

## Purpose
Maintain transparent provenance for AI-assisted production. Record meaningful use of AI in code, narrative, art, audio, QA and production. Do not invent exact model versions or imply human review that has not occurred.

## Required record fields
- Record ID
- Date
- Provider
- Product/interface
- Exact model and version/snapshot, if exposed
- If not exposed: `consumer model; exact snapshot not exposed`
- Usage category: code, narrative, art, audio, QA, planning or other
- Task description
- Output/files affected and commit/PR reference where available
- Human reviewer
- Review outcome: accepted, modified, rejected or pending
- Disclosure category: AI-generated, AI-assisted, AI-reviewed, AI-transformed or Human-authored

## Initial record

| Field | Entry |
|---|---|
| Record ID | AI-0001 |
| Date | 2027-01-01 |
| Provider | OpenAI |
| Product/interface | ChatGPT |
| Model | GPT-6; exact consumer snapshot not exposed |
| Category | Game design / documentation |
| Task | Consolidation of user-approved game concept, design decisions and development starter documentation |
| Files | Initial `docs/` starter pack; committed to `dev` as `3507e52` (repository import) |
| Human review | Project owner review required |
| Outcome | Pending |
| Disclosure | AI-assisted; human-authored decisions remain authoritative |

## Project foundation record

| Field | Entry |
|---|---|
| Record ID | AI-0002 |
| Date | 2027-01-01 |
| Provider | Anthropic |
| Product/interface | Claude Code |
| Model | claude-haiku-5-5; exact snapshot not exposed |
| Category | Code (engine, gameplay, narrative logic, save layer, tests, tooling); documentation |
| Task | Project foundation from the initial development brief: repository inspection, build and test tooling, engine foundation, technical test scene, unit, integration and browser tests, and documentation updates |
| Files | `src/`, `tests/`, `index.html`, build, lint and test configuration, `AGENTS.md`, `CHANGELOG.md`, `README.md` and the updates to `docs/`. `public/tbj-splash.js` is copied unmodified from the shared splash build, not AI-generated |
| Commit/PR | Branch `feature/project-foundation`, commits `ced4099`..`773d9ce`, PR into `dev` |
| Human review | Pending: project owner review required |
| Outcome | Pending |
| Disclosure | AI-assisted; human-authored decisions remain authoritative |

## Canon update and touch input record

| Field | Entry |
|---|---|
| Record ID | AI-0003 |
| Date | 2027-01-02 |
| Provider | Anthropic |
| Product/interface | Claude Code |
| Model | claude-haiku-5-5; exact snapshot not exposed |
| Category | Code (touch input, overlay, tests, styling); documentation (canon update, architecture, roadmap, README) |
| Task | Merge the owner's updated canon pack (GDD, science bible, architecture, spec, roadmap, decisions, README). Identify the code changes the updated requirements need (desktop and mobile as first-class targets) and make them: touch controls, the mobile test profile and safe-area layout |
| Files | `src/engine/input/`, `src/ui/touch/`, `src/ui/hud/DevHud.tsx`, `src/ui/theme/app.css`, `src/app/`, `index.html`, `tests/unit/touchInput.test.ts`, `tests/e2e/`, `playwright.config.ts`, `docs/` (canon documents from the owner's pack, plus restored implementation sections), `README.md`, `AGENTS.md`, `CHANGELOG.md` |
| Commit/PR | Branch `feature/project-foundation`, PR #1 into `dev` |
| Human review | Pending: project owner review required. The canon documents are the owner's text, not AI-authored |
| Outcome | Pending |
| Disclosure | AI-assisted; human-authored decisions remain authoritative |

## Shell, save slots, dialogue and phone record

| Field | Entry |
|---|---|
| Record ID | AI-0004 |
| Date | 2027-01-02 |
| Provider | Anthropic |
| Product/interface | Claude Code |
| Model | claude-haiku-5-5; exact snapshot not exposed |
| Category | Code (shell integration, session and save slots, save format v2, dialogue, phone and photography, touch buttons, UI, tests, tooling); documentation |
| Task | Adopt the shared TBJ shell and the landscape and fullscreen policy. Add the title wordmark, the presentation question, save slots and autosave on dev's save format v2, placeholder dialogue, evidence, photography and exhibition variant, the tests for these, and the documentation updates |
| Files | `9b8ce66`: `.prettierignore`, `CHANGELOG.md`, `package.json`, `src/app/sessionController.ts`, `src/app/sessionStore.ts`, `src/data/content/evidenceIndex.ts`, `src/data/schemas/photo.ts` (removed), `src/gameplay/session/mechanics.ts`, `src/narrative/dialogue/dialogueRunner.ts`, `src/narrative/dialogue/dialogueRuntime.ts`, `src/systems/save/newGame.ts`, `src/systems/save/saveBuilder.ts`, `tests/unit/appVersion.test.ts`, `tests/unit/mechanics.test.ts`, `tests/unit/saveRecords.test.ts`. `db0eb90`: `docs/AI_USAGE_REGISTER.md`, `docs/ARCHITECTURE.md`, `docs/ART_DIRECTION.md`, `docs/DECISIONS_AND_OPEN_QUESTIONS.md`, `docs/SAVE_SYSTEM.md`, `docs/screenshots/`. `c695709`: the rest of the shell integration, session, UI, gameplay, content, tests and tooling. `public/shell/` and `src/shell/` are copied unmodified from the shared shell, not AI-generated |
| Commit/PR | Commits `9b8ce66` and `db0eb90` on branch `feature/tessera-shell-saves`, PR #22 into `dev`. Most of the files were first added in the branch's base commit `c695709` |
| Human review | Pending: project owner review required |
| Outcome | Pending |
| Disclosure | AI-assisted; human-authored decisions remain authoritative |

## PR #22 review fixes record

| Field | Entry |
|---|---|
| Record ID | AI-0005 |
| Date | 2027-01-02 |
| Provider | Anthropic |
| Product/interface | Claude Code |
| Model | claude-opus-5-6; exact snapshot not exposed |
| Category | Code (save safety, dialogs, focus and keyboard input, touch layout, tests); documentation |
| Task | Fix the CodeRabbit findings on PR #22: remove the unapproved title font, keep progress when saving fails, ask before replacing saves, and correct focus, keyboard and mobile Pause behaviour and the release notes |
| Files | `src/app/`, `src/engine/input/InputManager.ts`, `src/gameplay/player/`, `src/systems/save/`, `src/ui/`, `tests/`, `public/news.json`, `public/assets/fonts/` (font removed), `docs/`, `README.md`, `AGENTS.md`, `CHANGELOG.md` |
| Commit/PR | Branch `feature/tessera-shell-saves`, PR #22 into `dev` |
| Human review | Pending: project owner review required |
| Outcome | Pending |
| Disclosure | AI-assisted; human-authored decisions remain authoritative |

## Eastbank pilot kit record

| Field | Entry |
|---|---|
| Record ID | AI-0006 |
| Date | 2027-01-02 |
| Provider | Anthropic |
| Product/interface | Claude Code |
| Model | claude-opus-5-6; exact snapshot not exposed |
| Category | Art (placeholder 3D geometry generated by script); code (generator, manifest schema, tests); documentation |
| Task | Establish the GLB asset pipeline and a five-module placeholder kit for one Eastbank block. The geometry is original and written as code. No third-party assets or image or model generators were used |
| Files | `tools/build-eastbank-kit.mjs`, `public/assets/models/eastbank/`, `src/data/schemas/assetKit.ts`, `src/data/content/eastbankKit.ts`, `tests/unit/eastbankKit.test.ts`, `docs/ASSET_PIPELINE.md`, `docs/screenshots/eastbank-kit-preview.png`, `README.md`, `CHANGELOG.md` |
| Commit/PR | Branch `feature/eastbank-pilot-kit`, PR into `dev` |
| Human review | Pending: project owner review required |
| Outcome | Pending |
| Disclosure | AI-generated placeholder geometry; AI-assisted code and documentation |

## Ongoing policy
- Record material AI-generated assets individually or by clearly defined batch.
- Keep model prompts and outputs where practical, subject to privacy and provider terms.
- Maintain separate licence and rights records for images, models, voices, music and third-party assets.
- Mark AI-generated, AI-assisted and human-authored content accurately.
- Human review must be substantive; do not treat automated generation as approval.
- Update this register as part of the production workflow, not only at release.
