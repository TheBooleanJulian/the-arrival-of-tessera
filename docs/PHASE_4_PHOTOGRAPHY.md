# Phase 4 — Photography and Side Activities

**Status:** Capture service and local media repository foundations implemented; player-facing camera, gig and gallery experiences remain incomplete.

## Design constraints

- The phone camera remains available at all times.
- The mirrorless camera is used for commissioned photography gigs.
- Whether the mirrorless camera can be carried during free exploration remains an owner decision and is not implemented here.
- Photography should create narrative access, preserve memories and support contextual evidence. It is not a grind economy or a complex photo-editing simulator.
- A photograph records an observation; it does not automatically prove a scientific hypothesis.
- Photo bytes are stored separately from save metadata. Save files contain stable photo IDs only.

## Delivered foundations

- Validated capture metadata with source, time, district, location, subject, media key and optional camera settings.
- Validated gig briefs, objective requirements and bounded reward metadata.
- Pure gig progression logic with explicit acceptance, subject/source matching and completion.
- Gallery view-model projection sorted newest first.
- Unit tests for source restrictions, objective progression and gallery ordering.

## Not yet implemented

- In-world phone/mirrorless camera UI, viewfinder and capture action.
- Image/media repository, IndexedDB blob storage, quotas, thumbnail generation and retention policy.
- Camera-to-evidence and mission event integration.
- Gig board, client dialogue, acceptance UI, payment/reputation effects and save persistence.
- Contextual gallery UI and before/after evidence comparison.
- Actual commissioned assignments authored against approved cast and locations.

## First playable milestone

Implement one proposed Old Harbour community-event assignment after the Eastbank vertical slice is stable. It should teach framing and subject selection, require a small set of purposeful photographs, and unlock a short client interaction. Do not build a photo-editing suite.


## Persistence boundary update — 2027-01-02

Save schema v3 now stores validated photo-capture metadata and stable photo IDs through a dedicated adapter, while image blobs remain separate in the IndexedDB media repository. This is still not a complete gallery persistence layer: the live capture path is not yet wired to the metadata adapter, and the UI does not yet expose list/open/delete operations. Next work is to persist validated capture metadata, reconcile orphaned media IDs, implement thumbnail generation and establish aggregate quota/retention behaviour. A per-photo 8 MiB guard is not an aggregate quota policy.
