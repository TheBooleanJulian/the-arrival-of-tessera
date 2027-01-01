# Decisions and Open Questions

## Confirmed decisions
- Game title: **The Arrival of Tessera**.
- Protagonist: **Joey Tan**.
- Protagonist presentation: player selects male or female; shared name and core biography.
- Setting: fictional coastal metropolis **Meridian**, year 2042.
- Additional dimension: **Tessera**.
- Save architecture: guest-first hybrid; local browser saves by default, optional cloud saves through Google login.
- Equipment: phone always available; mirrorless camera used for photography gigs.
- Motifs: Joey's bonsai; environmental copper ingot; environmental ruler; photography; evolving historical exhibition at a recurring location; subtle AI-generated representation motif.
- AI is mature and commonplace in the 2042 setting. It does not undergo a parallel adoption arc.
- Tessera remains the central technological and narrative focus.

## Established design direction
- Story-focused third-person browser game.
- PROS and ANTIS are internally diverse, with credible arguments and flaws.
- No combat-focused gameplay or simple faction victory ending.
- Five districts: Eastbank, Meridian Central, Foundry, Northpoint and Old Harbour.
- Prologue, five acts and epilogue.
- Photography is a mechanic and narrative thread.

## Open questions requiring owner approval
1. Exact protagonist age within 27–30.
2. Employer name, industry and detailed workplace cast.
3. Supporting cast names, biographies and relationship arcs.
4. Exact Tessera discovery mechanism and scientific terminology beyond the established premise.
5. Exact exhibition venue and its official in-world name.
6. Whether Joey can carry the mirrorless camera during free exploration.
7. Final visual style guide, colour palette, character art direction and asset budgets.
8. Exact branching structure and number of epilogue variants.
9. Whether cloud save supports only Google login initially or additional providers later.
10. Final release device targets and browser support matrix.

Do not silently resolve these questions in code or narrative. Use clearly labelled placeholders until approved.

## Implementation decisions (project foundation, 2027-01-01)

These are engineering choices made in the foundation work. They do not resolve any open question above.

- **D1 Package manager: npm**, with `package-lock.json` committed. Matches the fleet's other Vite and Three.js projects.
- **D2 TypeScript 6.0.3, not 7.x.** `typescript-eslint` 8.79 declares a peer range below 6.1. Move to TypeScript 7 when the linter supports it.
- **D3 Physics: `@dimforge/rapier3d-compat` 0.21.0**, the same package `straits-run` uses. The compat build embeds a 3.1 MB WASM as base64. This costs bundle size, and it is recorded as a performance item. Revisit the non-compat loader if size blocks the slice.
- **D4 Player: Rapier kinematic character controller.** Gameplay owns horizontal velocity and vertical speed, and physics resolves collision, slopes, step-up and ground snap. Fixed step 60 Hz, with display interpolation.
- **D5 Camera: third-person orbit, no occlusion yet.** The camera can clip through walls. Camera collision is a listed gap.
- **D6 Input: actions, not keys.** Bindings map physical `KeyboardEvent.code` values to actions in `src/data/config/defaultBindings.ts`. Mouse drag looks, and the wheel zooms. Arrow keys also look. Rebinding logic exists, but no settings UI does.
- **D7 UI boundary.** React renders 2D UI only. The engine publishes a throttled snapshot about every 250 ms through a Zustand store. No per-frame React state.
- **D8 Saves: raw IndexedDB, no wrapper library.** Each write is atomic. The previous version is kept as a single rolling backup. Stale writes (revision not higher than stored) are refused. Corrupt data throws and is never discarded.
- **D9 Starting district values are a placeholder midpoint (50).** The real values are open narrative-design work.
- **D10 Splash: shared build 1.1.0, unmodified.** It loads before the game module, and the game loads behind it. Input is enabled only after the splash ends. The default `tapToStart` is kept, because browsers block audio until a user gesture. The splash has no saved mute or volume setting to read yet.
- **D11 Brand tokens apply to the dev HUD and app chrome only.** The in-game palette is still the open decision in `ART_DIRECTION.md`.
- **D12 3D placeholder colours are neutral development values**, not brand colours and not final art.
- **D13 Movement tuning is placeholder:** walk 2.2 m/s, run 4.6 m/s, gravity 9.81 m/s², capsule radius 0.35 m, height 1.6 m.
- **D14 Zod 4 record semantics.** `z.record` with an enum key requires every key. `districtStates` therefore needs all five districts in every save.
- **D15 Mission progression bound.** Each productive pass activates or completes at least one mission, and each mission does this at most once. So `2N + 1` passes always settle valid content. The bound is a proof, not a tuning value.
- **D16 Repository flow.** `dev` holds the starter docs as its base commit. The foundation work goes on `feature/project-foundation`, with a PR into `dev`. Nothing is merged to `main`.

## Conflicts and owner items

- **C1 Framework and bundler (branding §14.8).** The brief requires React and Vite. The global rule requires explicit approval for a frontend framework or bundler in a project without one. The brief is that approval, and it is recorded here. Owner to confirm.
- **C2 Brand palette vs game art direction.** The brand tokens style only the dev HUD and app chrome. Whether the game's in-world UI uses Julian Unified UI or its own palette is open. A game-specific palette would need approval as a new visual identity (§14.9).
- **C3 Repository visibility.** `TheBooleanJulian/the-arrival-of-tessera` is **public**. Commits use the GitHub noreply address, so the personal email is not in public history. Owner to confirm public visibility is intended before proprietary art, audio or licensed assets are added.
- **C4 Registry.** The repo is not in `repos.toml` in `thebooleanjulian-brand`. Adding it needs a PR to that repo's `dev` branch. It was not edited here.
- **C5 Games splash status table.** `thebooleanjulian-games/splash/README.md` lists each game's splash status. This game should be added there when it is playable. It was not edited.
- **C6 Release gates (branding §9).** No public URL or users exist yet. The three gates apply before any release.
- **C7 Directory structure.** Documented directories with no code yet carry a `.gitkeep`. Narrative, world and systems folders outside the foundation are empty placeholders, not implementations.
