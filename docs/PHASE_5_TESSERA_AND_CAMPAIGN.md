# Phase 5 — Tessera Systems and Full Narrative Implementation

**Status:** Started. Research data contracts, progression rules and the populated mission bible are present. Campaign runtime and authored mission data remain incomplete.

## Goals

- Represent research evidence and Tessera capability maturity explicitly.
- Distinguish measurement, replication, model, controlled interaction, prototype, pilot and deployed application.
- Provide bounded research progression driven by authored content.
- Implement the campaign mission sequence and character arcs without making Joey a scientist or chosen one.
- Connect campaign choices to relationships, evidence and district conditions.
- Preserve the 2042 prohibition on playable spatial traversal.

## Delivered foundation

- Validated research records, hypotheses and capability definitions.
- Research record review and hypothesis acceptance logic.
- Hypothesis acceptance requires all cited evidence to be reviewed and the configured number of independent sources.
- Future-research capabilities cannot be marked available in 2042.
- Unit tests cover evidence review, independent replication and traversal restrictions.
- Populated campaign mission bible covering the Prologue, Acts I–V and epilogue.

## First implementation target

Build the discovery sequence as a data-driven chain:
1. Initial metrology discrepancy.
2. Independent replication.
3. Predictive additional-coordinate model.
4. First constrained controlled interaction.
5. Early spatial-engineering prototype and materials-science application.

Joey's role is to document, compare, question and communicate. Research progression should be legible through records and dialogue rather than specialist puzzle-solving.

## Exit criteria

- Research schema and progression logic validated by CI.
- Discovery sequence playable as authored missions.
- Scientific claims consistently tagged by maturity stage.
- At least one campaign choice changes a relationship and one changes district state.
- Three or four epilogue variants derive from accumulated state.
- No 2042 spatial traversal mechanic exists.

See MISSION_BIBLE.md for the current campaign design baseline.


## Persistence update — save schema v3

Research progression now has a dedicated save field containing reviewed record IDs, accepted hypothesis IDs and reached capability IDs. The v2-to-v3 migration adds an empty research state and preserves all existing mission, relationship, district, evidence and photo references. The research save adapter copies arrays in both directions to avoid mutating the live store or save object.

This persists progression state only; the research record catalogue, hypothesis definitions and provenance remain authored content. Runtime integration with the research UI, mission events and relationship/district choice effects is still outstanding.
