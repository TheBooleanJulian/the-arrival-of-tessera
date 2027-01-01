# Gameplay Systems — The Arrival of Tessera

## Core loop
Explore → Investigate → Interact → Decide → Experience consequences.

## Player controller
Third-person movement with walk/run, camera-relative movement, collision, interaction targeting and context-sensitive prompts. Keep movement responsive and accessible. Avoid building a complex traversal or combat controller; neither is a core pillar.

## Interaction
Use a consistent interaction contract: detect candidate, show prompt, validate range/visibility, invoke interaction, emit gameplay event. Interactions should be data-driven where possible.

## Dialogue
Dialogue nodes should support speaker, text, options, conditions, effects, evidence requirements and next-node references. Store content separately from UI. Validate graph references and prevent unreachable or cyclic content where unintended.

## Photography

### Phone camera
Always available. Fast capture and evidence documentation. The player can photograph selected points of interest and receive a journal entry when the image is narratively relevant.

### Mirrorless camera
Used for paid assignments and more deliberate photography. Gigs can include event coverage, portraits, small-business products, community gatherings, exhibitions and academic/scientific conferences. Gigs provide social access and optional income/rewards, not a grind economy.

### Evidence model
A photograph should record a subject, location, time and relevant context. It does not automatically prove a hypothesis. Evidence entries can include observations, interpretation, confidence and source. The player may compare photographs taken at different times or viewpoints.

## Investigation
Investigation combines visual observation, dialogue, documents, environmental clues and photographs. Avoid pixel-hunting. Make interactable evidence readable and provide accessibility alternatives.

## Relationships
Track authored relationship dimensions such as trust, respect, cooperation willingness and personal closeness. Prefer discrete or bounded state variables hidden from the player; communicate changes through dialogue and behaviour. Disagreement should not automatically reduce trust.

## District state
Suggested variables: adoption, public trust, economic health, social cohesion and infrastructure stability. Use a bounded scale and named thresholds. Variables should gate or alter authored scenes rather than drive a full simulation. Keep causality legible.

## Missions and events
Mission definitions should be data-driven, with objectives, prerequisites, completion conditions, rewards/effects and event triggers. Avoid embedding mission logic in rendering components.

## Journal and gallery
The journal stores discoveries, character notes, mission progress and selected photographs. Separate raw image storage from metadata. Define retention and storage budgets before allowing unrestricted photo capture.

## Progression
Progression is primarily narrative access and knowledge, not combat stats or gear levels. New options can emerge from evidence, relationships and experience.

## Initial vertical-slice systems
1. Player movement and camera.
2. Interaction prompts.
3. One NPC and branching dialogue.
4. Phone camera capture and evidence record.
5. One Tessera anomaly investigation.
6. One choice with persistent consequence.
7. Local save/load and resume.
