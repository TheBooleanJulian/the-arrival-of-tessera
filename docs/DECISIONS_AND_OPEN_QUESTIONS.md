# Decisions and Open Questions

## Confirmed game decisions

- Game title: **The Arrival of Tessera**.
- Protagonist: **Joey Tan**, age **29**.
- Protagonist presentation: player selects male or female; shared name and core biography.
- Setting: fictional coastal metropolis **Meridian**, year **2042**.
- Additional dimension: **Tessera**.
- Discovery direction: an unexpected, repeatable measurement discrepancy that conventional three-dimensional models cannot adequately reconcile; independent replication and predictive modelling are part of the intended discovery progression.
- Primary Tessera capability: **spatial engineering**.
- Secondary Tessera capability: **Tessera-enabled materials science**.
- Spatial traversal: a possible long-term future research direction, **not achievable during the main game's 2042 timeframe**.
- Save architecture: guest-first hybrid; local browser saves by default, optional cloud saves through Google login.
- Equipment: phone always available; mirrorless camera used for photography gigs. Whether it can also be carried during free exploration remains open.
- Motifs: Joey's bonsai; environmental copper ingot; environmental ruler; photography; evolving historical exhibition at a recurring location; subtle AI-generated representation motif.
- AI is mature and commonplace in the 2042 setting. It does not undergo a parallel adoption arc.
- Tessera remains the central technological and narrative focus.
- Repository visibility: **public**.
- Visual identity: **hybrid** — shared TBJ interface/design tokens where appropriate, with a distinct game-specific visual identity for in-world UI, environments and art direction.
- Device priority: **desktop and mobile are both first-class targets from the beginning**. Exact browser/device support matrix and acceptance criteria remain open.

## Established design direction

- Story-focused third-person browser game.
- PROS and ANTIS are internally diverse, with credible arguments and flaws.
- No combat-focused gameplay or simple faction victory ending.
- Five districts: Eastbank, Meridian Central, Foundry, Northpoint and Old Harbour.
- Prologue, five acts and epilogue.
- Photography is a mechanic and narrative thread.
- AI-generated representation is a subtle motif about the difference between representation and reality, not a separate AI-versus-humanity conflict.
- AI is already commonplace in Meridian in 2042; Tessera, not AI, is the new technological and social disruption.
- Spatial engineering and early materials applications are the main 2042 Tessera capabilities. Spatial traversal is outside the game's capability envelope.

## Open questions requiring owner approval

### Priority 1 — Narrative foundations
1. Employer name, industry and detailed workplace cast.
2. Supporting cast names, biographies, relationships and character arcs.
3. Exact Tessera discovery apparatus, measured quantity, experimental sequence, terminology and first controlled demonstration.
4. Exact exhibition venue and its official in-world name.
5. Exact branching structure and number/type of epilogue variants.

### Priority 2 — Player experience and visual production
6. Whether Joey can carry the mirrorless camera during free exploration.
7. Final visual style guide, colour palette, character art direction and asset budgets, consistent with the approved hybrid identity.
8. Detailed desktop and mobile browser/device support matrix, minimum performance targets, responsive breakpoints and input/accessibility acceptance criteria.
9. Whether gamepad support is included in the initial vertical slice or a later milestone.

### Priority 3 — Platform and service scope
10. Whether cloud save supports only Google login initially or additional providers later.
11. Final cloud provider and deployment configuration, if the current Supabase direction changes.

Do not silently resolve these questions in code or narrative. Use clearly labelled placeholders until approved. Technical implementation may proceed behind stable interfaces where doing so does not lock an unresolved creative or product decision.

## Tessera capability model

### Primary capability: Spatial Engineering

Tessera enables controlled interaction with an additional spatial dimension, allowing spatial relationships and geometric configurations to be manipulated in bounded, engineered contexts.

### Secondary capability: Tessera-enabled Materials Science

Controlled spatial interactions may enable the creation, modification and stabilisation of novel material configurations with unusual structural and physical properties. Material inputs, energy, heat, defects, repeatability, stability and manufacturing constraints remain relevant; Tessera does not create matter from nothing by default.

### Long-term capability: Spatial Traversal

Controlled movement through Tessera is a possible future research direction, but is not technologically achievable during the main game's 2042 timeframe. Potential future applications include transportation, accessibility and resource distribution. It may reduce some logistical bottlenecks in food distribution, but is not a guaranteed solution to food production, affordability, storage, infrastructure or inequality.

## Implementation decisions (project foundation, 2027-01-01)

These are engineering choices made in the foundation work. They do not resolve open creative or product questions above.

- **D1 Package manager: npm**, with `package-lock.json` committed. Matches the fleet's other Vite and Three.js projects.
- **D2 TypeScript 6.0.3, not 7.x.** `typescript-eslint` 8.79 declares a peer range below 6.1. Move to TypeScript 7 when the linter supports it.
- **D3 Physics: `@dimforge/rapier3d-compat` 0.21.0**, the same package `straits-run` uses. The compat build embeds a 3.1 MB WASM as base64. This costs bundle size, and it is recorded as a performance item. Revisit the non-compat loader if size blocks the slice.
- **D4 Player: Rapier kinematic character controller.** Gameplay owns horizontal velocity and vertical speed, and physics resolves collision, slopes, step-up and ground snap. Fixed step 60 Hz, with display interpolation.
- **D5 Camera: third-person orbit, no occlusion yet.** The camera can clip through walls. Camera collision is a listed gap.
- **D6 Input: actions, not keys.** Bindings map physical `KeyboardEvent.code` values to actions in `src/data/config/defaultBindings.ts`. Mouse drag looks, and the wheel zooms. Arrow keys also look. Rebinding logic exists, but no settings UI does. Touch input must map to the same semantic actions.
- **D7 UI boundary.** React renders 2D UI only. The engine publishes a throttled snapshot about every 250 ms through a Zustand store. No per-frame React state.
- **D8 Saves: raw IndexedDB, no wrapper library.** Each write is atomic. The previous version is kept as a single rolling backup. Stale writes (revision not higher than stored) are refused. Corrupt data throws and is never discarded.
- **D9 Starting district values are a placeholder midpoint (50).** The real values are open narrative-design work.
- **D10 Splash: shared build 1.1.0, unmodified.** It loads before the game module, and the game loads behind it. Input is enabled only after the splash ends. The default `tapToStart` is kept, because browsers block audio until a user gesture. The splash has no saved mute or volume setting to read yet.
- **D11 Brand tokens apply selectively to shared interface foundations and app chrome.** The in-world UI and game art direction retain a distinct identity. Exact token reuse is to be defined in `ART_DIRECTION.md` and relevant UI specifications.
- **D12 3D placeholder colours are neutral development values**, not brand colours and not final art.
- **D13 Movement tuning is placeholder:** walk 2.2 m/s, run 4.6 m/s, gravity 9.81 m/s², capsule radius 0.35 m, height 1.6 m.
- **D14 Zod 4 record semantics.** `z.record` with an enum key requires every key. `districtStates` therefore needs all five districts in every save.
- **D15 Mission progression bound.** Each productive pass activates or completes at least one mission, and each mission does this at most once. So `2N + 1` passes always settle valid content. The bound is a proof, not a tuning value.
- **D16 Repository flow.** `dev` holds the starter docs as its base commit. The foundation work goes on `feature/project-foundation`, with a PR into `dev`. Nothing is merged to `main`.

## Owner decisions recorded after foundation review

- **D17 Framework and bundler approval:** React and Vite are explicitly approved for this project.
- **D18 Repository visibility:** the GitHub repository `TheBooleanJulian/the-arrival-of-tessera` is intentionally **public**. Continue to exclude secrets, credentials, private configuration and assets without suitable redistribution rights. Use repository secrets for deployment credentials. Review third-party asset licences before committing assets.
- **D19 Visual identity:** approved **hybrid**. Shared TBJ interface/design tokens may be reused where appropriate, but the game retains its own visual identity. Do not apply the TBJ palette indiscriminately to the in-world world, UI or narrative presentation.
- **D20 Protagonist age:** Joey Tan is **29**. Update character references accordingly.
- **D21 Tessera discovery direction:** discovery begins with an unexpected measurement discrepancy that is repeatable and independently verifiable. The detailed scientific mechanism remains an open design task.
- **D22 Device priority:** desktop and mobile are both first-class targets from the beginning. Do not treat mobile as merely a later port. The exact support matrix, controls and performance thresholds remain open.
- **D23 Tessera capability hierarchy:** spatial engineering is the primary capability; Tessera-enabled materials science is secondary; spatial traversal is a future research direction outside the 2042 game timeframe.

## Implementation decisions (touch input, 2027-01-02)

These are engineering choices for the mobile requirement (D22). They do not resolve any open question above.

- **D24 Touch controls: a virtual stick and a Run hold, in the React UI layer.** The stick maps to the same held movement actions as the keys (`moveForward`, and so on), through pure functions in `src/engine/input/touchStick.ts`. The overlay reports to the engine through `Game.setTouchStick` and `Game.setTouchRun`, and holds no gameplay state. It renders only when the primary pointer is coarse. The stick is digital for now; analogue speed is a later tuning decision.
- **D25 Touch look and zoom use the pointer path.** One finger on the view looks, and two fingers pinch to zoom. The look delta comes from per-pointer position changes, not `movementX`, so touch and mouse share one code path. Fingers moving apart zoom in.
- **D26 Non-interactive overlays do not take pointer input.** The dev panel has `pointer-events: none`, so touches reach the view under it. Any overlay that takes input sets its own pointer events. The dev panel will be removed from player builds.
- **D27 Mobile test profile.** Playwright runs a Pixel 7 touch profile (`tests/e2e/mobile.spec.ts`), with touch events sent through CDP. It proves boot, the stick, the Run hold, look, and pinch in Chromium. It is not a test on physical devices, and it does not cover iOS Safari.

Acceptance criteria for this change: on a touch profile, the app boots with no console errors beyond the autoplay notice; the stick moves the player forward; the Run hold is pressed only while held; one finger turns the camera; two fingers zoom the camera in. On the desktop profile, no touch controls appear.

### 0.3.0 decisions

- **D28 Shared TBJ shell 1.1.0, unmodified.** The splash, main menu, settings, news, pause, first-play intro, credits and the landscape prompt come from `thebooleanjulian-games/shell`. `public/shell/` and `src/shell/` are copies made with its `copy.mjs` and are never edited. Game integration is in `src/app/shellMenu.ts`. This replaces the in-game menu plan and narrows D10 to the splash. Implementation decision.
- **D29 Pause belongs to the shell.** Escape opens the shell's pause menu, and the game does not bind Escape. The touch Pause button calls `shell.pause()`. `pause` is not a gameplay action. Implementation decision.
- **D30 Game saves stay in the game's own store.** Saves are in this browser's IndexedDB, not the shell's saves. There are three manual slots and an autosave. New Game takes the first empty manual slot, then an empty autosave; when every slot is in use it asks which save to replace. Autosave runs when a mission completes (none are scripted yet) and when the player quits to the menu. If that save fails, the session is kept until the player retries or chooses to quit without saving. Continue resumes the most recently written save. Implementation decision.
- **D31 Save format version 2.** Uses the version 2 schema from `dev` (Phase 2 work): `missionProgress` for mission status and objectives, and `photographIds` for photographs. Photograph bytes and metadata stay in the media repository. The version 1 to 2 migration is dev's, unchanged. An earlier design on a separate branch (`missions` and `photos` records) was dropped when this work was ported onto `dev`. Implementation decision.
- **D32 Title font: Michroma, PROPOSED.** Michroma (SIL Open Font License 1.1) is proposed for the title wordmark only. It is a typeface outside the brand set (Chakra Petch, IBM Plex Sans, JetBrains Mono), so it needs owner approval under AGENTS.md before it ships. Until then it is not bundled, and the wordmark uses the display face. The restrained Tessera anomaly effect, off under reduced motion, does not depend on the font.
- **D33 Version numbers.** Semantic versioning. `package.json` is the source, and the version on the splash and menu comes from it. The first heading in `CHANGELOG.md` must match it, and a test checks this. This release is `0.3.0-alpha.1`, unreleased. It follows the scheme in draft PR #19 (`MAJOR.MINOR.PATCH-alpha.N`, with pre-1.0 breaking changes raising MINOR). Under that scheme `0.2.0-alpha.1` is the Eastbank greybox; it is not part of this release. Implementation decision.
- **D34 Presentation and landscape.** New Game asks for male or female presentation before play. Both are the same person with the same story. Phones play in landscape: the shell asks for it, and play requests fullscreen with a landscape lock, as in Straits Run. There is no portrait phone layout. Owner direction.
- **D35 Exhibition and placeholder content.** The Tessera Exhibition is at the Meridian National Museum, and each variant applies from a chapter onward. Only prologue copy exists, and it is placeholder. The test scene's guide conversation and instrument reading are placeholder and not canon. Venue name from owner direction; content per act is TBD.
- **D36 Photography rules are placeholders.** Range 10 m and a 30° half-angle from the player's focus, with no occlusion. Final lens, range and framing rules are open. Photographs are records, not image files (SAVE_SYSTEM.md).
- **D37 Menu backdrop is a placeholder.** A gradient and grid from brand tokens, until a scene from the first arc can be rendered behind the menu.

## Conflicts and owner items

- **C1 Framework and bundler: RESOLVED.** React and Vite are explicitly approved (D17).
- **C2 Brand palette vs game art direction: RESOLVED AT DIRECTION LEVEL.** Hybrid identity approved (D19). Detailed token boundaries and game-specific palette remain to be specified.
- **C3 Repository visibility: RESOLVED.** Public visibility explicitly approved (D18). Continue licence and secret hygiene.
- **C4 Registry: OPEN ADMINISTRATIVE TASK.** The repo is not in `repos.toml` in `thebooleanjulian-brand`. Adding it needs a PR to that repo's `dev` branch. It was not edited here.
- **C5 Games splash status table: DEFERRED.** Add this game when it reaches the agreed playable status. It was not edited here.
- **C6 Release gates: OPEN RELEASE REQUIREMENT.** Apply the release gates before any public release.
- **C7 Directory structure: ACCEPTED AS PLACEHOLDERS.** Documented directories with no code yet carry a `.gitkeep`. Empty placeholders are not implementations.

## Recommended next owner decisions

Resolve these in order to reduce rework:

1. **Tessera experimental details:** choose the apparatus, measured quantity, calibration controls, independent replication sequence and first controlled demonstration. The high-level measurement-discrepancy direction and capability hierarchy are already approved.
2. **Joey's employer and workplace:** choose the company sector, employer identity, Joey's daily responsibilities and a compact recurring workplace cast. This anchors the employment context without making AI the central conflict.
3. **Supporting cast:** establish a small core cast with credible PROS, ANTIS and non-aligned perspectives. Avoid mapping every character to a faction.
4. **Exhibition venue:** name the recurring venue and define how its Tessera installation changes across the acts.
5. **Desktop/mobile product specification:** define supported browser families, minimum screen sizes/device classes, touch and keyboard/mouse controls, safe-area handling, performance targets and accessibility requirements.
6. **Camera carry rule:** decide whether the mirrorless camera is available during free exploration or only during gigs. Phone remains always available.
7. **Narrative branching model:** define which choices affect relationships, district conditions and epilogue variants, while preserving the convergent central historical trajectory.
8. **Art direction:** produce the game-specific palette, character presentation, environment references, lighting language and asset budgets under the approved hybrid identity.
9. **Cloud-save scope:** confirm Google-only for the first cloud implementation or specify a reason to support additional identity providers.
