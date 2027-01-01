# Versioning — The Arrival of Tessera

## Scheme

The project uses Semantic Versioning with prerelease identifiers while the game is in development:

- `MAJOR.MINOR.PATCH` for stable public releases.
- `MAJOR.MINOR.PATCH-alpha.N` for active implementation milestones.
- `-beta.N` for feature-complete builds undergoing broader validation.
- `-rc.N` for release candidates that have passed the release test matrix.

Until 1.0.0, breaking changes to save data, content schemas or runtime interfaces may increment the minor version. Patch increments are reserved for compatible fixes.

## Milestone mapping

| Version | Milestone | Gate |
| --- | --- | --- |
| 0.1.0 | Engine and systems foundation | Initial technical foundation |
| 0.2.0-alpha.1 | Eastbank greybox integration | Prototype integrated; CI and browser verification pending |
| 0.2.0-beta.1 | Phase 1 vertical-slice candidate | Mission loop, evidence, choice and save/load verified on desktop and mobile |
| 0.2.0 | Phase 1 vertical-slice milestone | Acceptance criteria and regression matrix pass |
| 0.3.0-alpha.1 | Phase 2 narrative integration | Runtime composition, content validation, journal/dialogue UI and autosave integration |
| 0.4.0-alpha.1 | Phase 3A world production | Validated asset pipeline and first production Eastbank kit |

These are planned milestone identifiers, not claims that the gates have passed.

## Release discipline

1. Update `package.json` and the root package entry in `package-lock.json` together.
2. Add a dated entry to `CHANGELOG.md` for every milestone or user-visible change.
3. Update the status/version table in this document and the production roadmap.
4. Create a Git tag only when the corresponding gate passes.
5. Never label a build stable merely because a pull request was merged.
6. Record unresolved validation (CI, browser, physical-device, save migration) explicitly.

## Current status

**Current prerelease: `0.2.0-alpha.1`.** The Eastbank greybox has been integrated, but CI and full desktop/mobile playthrough verification remain outstanding. No stable `0.2.0` release tag should be created yet.
