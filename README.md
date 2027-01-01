# THE ARRIVAL OF TESSERA

Development starter pack for a browser-based, third-person narrative adventure.

## Start here
1. Read `docs/GDD.md` for the complete game direction.
2. Read `docs/ARCHITECTURE.md` and `docs/TECHNICAL_SPEC.md` before implementation.
3. Build the vertical slice described in `docs/PRODUCTION_ROADMAP.md` before expanding the world.
4. Treat `docs/NARRATIVE_BIBLE.md`, `docs/WORLD_BIBLE.md`, and `docs/CHARACTER_BIBLE.md` as canon. Record approved changes there.

## Canon decisions
- Title: **The Arrival of Tessera**
- Setting: Meridian, 2042
- New dimension: **Tessera**
- Protagonist: **Joey Tan**, player-selectable male or female presentation; shared name and core biography
- Save model: guest-first hybrid; local browser saves by default, optional cloud saves through Google login
- Equipment: phone camera always available; mirrorless camera used for photography gigs
- Core motifs: Joey's bonsai; environmental copper ingot and ruler; photography; evolving historical exhibition; subtle AI-generated representation motif

## Status conventions
- **CANON**: explicitly decided or established in the project brief.
- **PROPOSED**: recommended design awaiting confirmation.
- **TBD**: intentionally unresolved; do not invent an answer in implementation.

## Initial implementation objective
Create a 20–30 minute vertical slice in Eastbank that demonstrates movement, interaction, dialogue, phone photography, investigation, the first Tessera anomaly, one consequential choice, and local save/load. Cloud-save integration can follow once the local save loop is reliable, but the interface and data model must accommodate it from the beginning.
