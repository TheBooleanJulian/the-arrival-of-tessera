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
| Commit/PR | Branch `feature/project-foundation`, PR into `dev` (commit reference added when pushed) |
| Human review | Pending: project owner review required |
| Outcome | Pending |
| Disclosure | AI-assisted; human-authored decisions remain authoritative |

## Ongoing policy
- Record material AI-generated assets individually or by clearly defined batch.
- Keep model prompts and outputs where practical, subject to privacy and provider terms.
- Maintain separate licence and rights records for images, models, voices, music and third-party assets.
- Mark AI-generated, AI-assisted and human-authored content accurately.
- Human review must be substantive; do not treat automated generation as approval.
- Update this register as part of the production workflow, not only at release.
