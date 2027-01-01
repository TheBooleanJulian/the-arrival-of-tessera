# Game Design Document — The Arrival of Tessera

**Status:** Development baseline; approved decisions are listed in `DECISIONS_AND_OPEN_QUESTIONS.md`.

**Genre:** Third-person, story-focused narrative adventure / light RPG  
**Setting:** Meridian, fictional coastal metropolis, 2042  
**Target length:** Approximately 10–14 hours (PROPOSED; validate against production scope)  
**Platforms:** Desktop and mobile browsers are first-class targets  

## 1. High concept

Joey Tan is a 29-year-old office employee and occasional hobbyist photographer living in Meridian. When humanity discovers evidence of an additional spatial dimension—Tessera—Joey documents the changes unfolding around them. In a society already shaped by mature AI, automation and global connectivity, Tessera becomes the new scientific and technological development that tests institutions, livelihoods and relationships.

The player does not decide whether Tessera exists or whether humanity can simply vote it away. The player influences how people respond, who is heard, what safeguards are established, and how the transition affects ordinary lives.

**Central message:** Progress is inevitable; cooperation determines its consequences.

**Thematic statement:** “Progress is not a democratic vote. Its consequences, however, are a collective responsibility.”

This is not a claim that every innovation is beneficial or that criticism is futile. Opposition can expose harms, regulate implementation, delay deployment, redirect resources and shape outcomes. The story distinguishes resisting the existence of a discovery from taking responsibility for its use.

## 2. Design pillars

1. **Tessera is the central subject.** AI and other technologies are established parts of the 2042 world, not competing headline conflicts.
2. **Both camps are human.** PROS and ANTIS contain credible arguments, internal disagreements, ordinary people and extremists. Neither is uniformly right.
3. **Joey is an observer who becomes involved.** Joey is not a chosen one, scientist, politician or saviour.
4. **Document, investigate and interpret.** Photography and evidence gathering are meaningful mechanics, not just collectibles.
5. **Consequences are social and material.** Choices affect trust, livelihoods, institutions and neighbourhoods, not only dialogue branches.
6. **No simple faction victory.** The ending concerns cooperation and responsibility amid an irreversible transition.
7. **Ground speculative science in constraints.** Tessera enables spatial engineering and early materials-science applications, not unrestricted magic or instant traversal.
8. **Design for both desktop and mobile.** Input, UI, readability, performance and interaction must be considered from the outset.

## 3. Player experience

The player explores interconnected districts, meets residents and professionals, takes photographs, investigates anomalies, accepts photography gigs, follows personal relationships and makes decisions with incomplete information. The world changes across five acts. The player should feel like a resident witnessing a historical turning point rather than an action hero controlling it.

The game is authored and semi-open, not a full city simulation. Districts provide interconnected spaces, recurring locations and meaningful local changes without requiring every building or resident to be simulated.

## 4. Protagonist

- **Name:** Joey Tan (CANON).
- **Age:** 29 (CANON).
- **Gender presentation:** Player selects male or female; shared name and core biography.
- **Occupation:** Administrative operations executive at a medium-sized company in Meridian Central. Employer and industry remain open.
- **Photography:** Hobby and occasional paid side work, not a full-time profession.

Joey handles documents, reports, spreadsheets, coordination between departments, client communication and routine administrative workflows. Tessera-related change threatens the stability and shape of this work, but Joey is not guaranteed to lose their job. Their experience makes the economic and social transition tangible.

A phone camera is always available. A mirrorless camera is used for commissioned photography gigs. Whether it can also be carried during free exploration remains an owner decision. The mirrorless camera is not required for basic evidence capture.

## 5. World and setting

Meridian is a fictional coastal metropolis with contemporary Southeast Asian urban influences. It should feel recognisable and lived-in, not like an exaggerated cyberpunk city. Five connected districts:

- **Eastbank:** Residential neighbourhood and Joey's home district.
- **Meridian Central:** Commercial and office district; Joey's workplace.
- **Foundry:** Industrial, logistics and manufacturing district.
- **Northpoint:** Research, education and scientific institutions.
- **Old Harbour:** Traditional waterfront community with long-standing livelihoods and social networks.

The districts should have distinct visual identities, economies and attitudes toward Tessera without mapping one camp exclusively to one district.

## 6. Tessera — fictional science premise

Tessera is the name given to a newly discovered additional spatial dimension, independent of ordinary three-dimensional space. It is not a microscopic scale, particle, energy source or magical realm. It exists whether or not humans observe it. Ordinary human senses do not directly perceive it; specialised instruments can measure indirect effects, and controlled interfaces may permit interaction.

The approved discovery direction begins with an unexpected, repeatable measurement discrepancy that conventional three-dimensional models cannot adequately reconcile. Independent replication and a predictive geometric model establish the case for an additional spatial coordinate. The exact apparatus, experimental sequence and terminology remain to be finalised in `TESSERA_SCIENCE_BIBLE.md`.

**Capability hierarchy:**

- **Primary — spatial engineering:** Controlled interaction with Tessera can alter spatial relationships and geometric configurations in bounded, engineered contexts.
- **Secondary — Tessera-enabled materials science:** Spatial interactions may enable new material configurations, composites or engineered structures with unusual properties. Matter is not conjured from nothing; material inputs, energy, heat, defects, stability and manufacturing constraints remain relevant.
- **Future-only — spatial traversal:** Controlled movement through Tessera is not technologically achievable in the 2042 game timeframe. It remains a possible long-term research direction requiring major breakthroughs in coupling, stability, navigation, energy management and biological safety.

The game focuses on measurement, spatial engineering and early materials applications. Do not introduce portals, teleportation or routine macroscopic traversal as current capabilities. Future traversal may eventually affect transportation, accessibility and resource distribution, including food logistics, but it is not a guaranteed solution to scarcity or inequality.

All Tessera science is speculative fiction. Do not present it as established real-world physics. Keep terminology internally consistent and distinguish scientific evidence, working hypotheses and public speculation.

## 7. Factions

### PROS
Support scientific exploration and development of Tessera. Internal tendencies:
- **Explorers:** prioritise discovery and fundamental understanding.
- **Integrators:** favour practical, regulated applications.
- **Accelerators:** push for rapid development and competitive advantage.
- **Universalists:** argue benefits should be broadly accessible.

### ANTIS
Prioritise human autonomy, social continuity, safety, environmental protection and restraint. Internal tendencies:
- **Preservationists:** protect existing communities and ways of life.
- **Restrictionists:** seek strict limits, moratoria or oversight.
- **Autonomists:** oppose coercive systems and loss of individual control.
- **Separatists:** seek to keep particular communities or territories outside Tessera infrastructure.

These are tendencies, not rigid player classes. Individuals can disagree with their own camp. Both camps can identify real risks and make mistakes. Avoid caricature, simplistic morality meters and dialogue choices that reduce every issue to “PROS or ANTIS”.

## 8. Story structure

The main story is a prologue, five acts and an epilogue. Approximate 10–14 hour total is a production target, not a fixed requirement.

- **Prologue — Ordinary Life:** Establish Joey's routines, home, workplace, photography, relationships and Meridian's normal use of AI and automation. A public exhibition visit introduces the history of technological change. A first Tessera anomaly disrupts an otherwise ordinary day.
- **Act I — Discovery:** Joey documents early anomalies and meets people interpreting the discovery differently. Scientific uncertainty is foregrounded. Measurement discrepancies are observed, tested and debated.
- **Act II — Adoption:** Tessera moves from research into controlled pilots and practical spatial-engineering/materials applications. Benefits and costs appear unevenly. AI remains a mature, commonplace tool; it is not undergoing a parallel adoption arc.
- **Act III — Polarisation:** Public trust, access, safety and economic consequences become contested. The camps become more visible but remain internally diverse.
- **Act IV — Inevitability and Limits:** Attempts to suppress or reverse the discovery encounter practical and political limits. Acknowledging inevitability does not excuse reckless implementation. Spatial traversal remains beyond the period's technical capability.
- **Act V — Cooperation and Transition:** People negotiate safeguards, accountability, access and community needs. Cooperation does not erase disagreement or guarantee a perfect outcome.
- **Epilogue:** Meridian has changed. An unresolved anomaly leaves the future open. No faction is declared the winner. Any suggestion of future spatial traversal must be framed as a distant research horizon, not an achieved capability.

## 9. Core gameplay loop

**Explore → Investigate → Interact → Decide → Experience consequences.**

### Exploration
Third-person movement through connected, authored districts. Environmental storytelling, conversations, photography opportunities and optional activities reward observation.

### Investigation and evidence
Players photograph, inspect, compare and contextualise evidence. Evidence should inform dialogue and unlock options, not function as a universal “correct answer” detector. The player may misinterpret incomplete evidence.

### Photography
- **Phone:** always available; quick documentation, casual photographs, evidence capture and sharing.
- **Mirrorless camera:** used for commissioned gigs, deliberate composition and professional assignments. Free-exploration carry rules remain open.
- Photography gigs provide access to events and people across social and factional boundaries.
- Images can be revisited in a journal/gallery and linked to observations, but do not require a complex photo-editing simulator.
- The game should distinguish what an image records from what it cannot establish.
- Photography is both a gameplay mechanic and a narrative thread; it is not counted as a separate physical motif.

### Dialogue and relationships
Choices can change trust, respect, willingness to cooperate and access to information. Disagreement can coexist with trust. Avoid visible numerical relationship meters unless usability testing demonstrates a need.

### District state
Track a small set of interpretable variables: public trust, adoption, economic health, social cohesion and infrastructure stability. Avoid treating high adoption as automatically positive or negative. These values should influence authored scenes and conditions, not attempt to simulate an entire city.

## 10. Recurring motifs and exhibition

The motifs should recur naturally through environments, dialogue, missions and cinematics. Their significance should develop gradually; they are not six separate symbolic questlines.

- **Bonsai — personal continuity:** Joey owns a small bonsai. It represents care, adaptation, identity and gradual change. Its condition must not become a simplistic morality indicator or magical reflection of the player's choices.
- **Copper ingot — technological inheritance:** An environmental object connecting metallurgy, electrical conductivity, industrial manufacturing and the cumulative nature of technological progress.
- **Ruler — limits of established understanding:** An environmental object representing measurement and the boundaries of existing models. The ruler is not defective; the model is incomplete.
- **Photography — observation and memory:** A mechanic and narrative thread through which Joey documents change. Photographs are evidence, but framing and context matter.
- **Evolving historical exhibition — civilisational memory:** A recurring public exhibition whose interpretation and Tessera installation change across the acts. Venue name and exact location remain open.
- **AI-generated representation — representation versus reality:** A subtle motif appearing in ordinary 2042 contexts, scientific visualisations or public communication. It should prompt awareness that a convincing representation is not the same as direct evidence. It must not become a separate AI-versus-humanity conflict.

## 11. Interface and platform principles

Desktop and mobile are first-class targets. The experience should adapt its input and interface to the device rather than shrink a desktop HUD onto a phone.

- Desktop: keyboard/mouse baseline; gamepad support remains to be decided.
- Mobile: touch-first movement and camera controls, readable dialogue and phone UI, safe-area-aware layout and deliberate interaction targets.
- Keep essential information legible at small sizes. Avoid requiring hover-only interactions.
- Preserve the same narrative content and save compatibility across device classes.
- Exact browser matrix, minimum device classes and performance thresholds remain open and must be owner-approved.

## 12. Save and progression model

Guest-first hybrid saving:
- Local browser saves through IndexedDB work without an account.
- The game clearly explains that local progress is stored in the current browser/device and may not follow the player to another device or survive clearing browser data.
- Optional Google login enables cloud-backed saves once the service is implemented and verified.
- Google login is not mandatory and must not silently overwrite local progress.
- Cloud status, sync failures and conflict resolution must be visible and understandable.

See `SAVE_SYSTEM.md` when created/maintained for the detailed schema and migration rules. The current technical baseline is in `TECHNICAL_SPEC.md` and the decision register.

## 13. Scope and non-goals

Not planned for the initial game:
- Multiplayer or shared online world.
- Combat-focused gameplay.
- Full city simulation or dense simulation of every NPC.
- Procedural generation of the entire city.
- Survival, hunger or crafting loops.
- Unrestricted portals, teleportation or spatial traversal in 2042.
- AI as a competing central technological conflict.
- A complex photo-editing simulator.

## 14. Success criteria

The game should leave players with an understanding that:
- Tessera is a consequential scientific discovery with bounded, evolving capabilities.
- Both support and opposition contain legitimate concerns.
- Technological inevitability does not remove the need for oversight, accountability or cooperation.
- Ordinary people experience technological transitions through work, relationships, access and community life.
- The future remains uncertain even after a major scientific breakthrough.
