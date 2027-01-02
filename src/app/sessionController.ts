import { CHARACTERS } from '@/data/content/characters';
import { DIALOGUE_GRAPH_LIST } from '@/data/content/dialogues';
import { EVIDENCE_BY_ID } from '@/data/content/evidenceIndex';
import { MISSIONS } from '@/data/content/missions';
import type { Presentation } from '@/data/schemas/character';
import type { ActionId } from '@/data/schemas/input';
import type { DialogueGraph } from '@/data/schemas/dialogue';
import { MechanicsController, type MechanicsView, type Photo } from '@/gameplay/session/mechanics';
import { buildDialogueRegistry } from '@/narrative/dialogue/registry';
import { useNarrativeStore, type NarrativeSnapshot } from '@/narrative/state/narrativeStore';
import { narrativeSnapshotFromSave } from '@/systems/save/narrativeSaveAdapter';
import {
  openSaveStore,
  SaveConflictError,
  type SaveStore,
} from '@/systems/save/indexedDbSaveStore';
import { buildSave } from '@/systems/save/saveBuilder';
import { createNewGameSave } from '@/systems/save/newGame';
import type { GameSave, SaveSlotId } from '@/systems/save/saveSchema';
import {
  chooseNewGameSlot,
  findLatestSave,
  listSlots,
  pickLatestSave,
  type SlotListing,
} from '@/systems/save/saveService';
import { enterFullscreen, wasOurFullscreen } from './fullscreen';
import { Game } from './Game';
import { setShellHooks, shell, shellBindings, shellKeyName, type ShellHooks } from './shellMenu';
import {
  useSessionStore,
  type SessionPhase,
  type SlotPanelMode,
  type SlotPanelState,
} from './sessionStore';
import type { RuntimeStats } from './runtimeStats';

/**
 * Owns the running session: which save is active, the shell menu hooks, saving and loading, and
 * the bridge between the engine, the narrative store and the gameplay mechanics. React reads the
 * published state from sessionStore and calls the functions exported here.
 */

let game: Game | null = null;
let saveStore: SaveStore | null = null;
let saveStoreError: string | null = null;
let currentSave: GameSave | null = null;
let mechanics: MechanicsController | null = null;
let latestSave: GameSave | null = null;
let slotListings: SlotListing[] = [];
let dialogues: ReadonlyMap<string, DialogueGraph> | null = null;
let bootGeneration = 0;
let hooksInstalled = false;
let watcherInstalled = false;
let fullscreenListenerInstalled = false;
/** Null when the progress is stored, or why it is not. */
type AutosaveFailure = string | null;
let autosaveChain: Promise<AutosaveFailure> = Promise.resolve(null);
let saveIdCounter = 0;

const OPTIONS_KEY = 'tessera-options';
const SLOT_CHANGED =
  'This slot was changed elsewhere, so nothing was replaced. Check what it holds now and choose again.';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function getDialogues(): ReadonlyMap<string, DialogueGraph> {
  if (!dialogues) {
    const knownSpeakers = new Set(CHARACTERS.map((character) => character.id));
    dialogues = buildDialogueRegistry(DIALOGUE_GRAPH_LIST, knownSpeakers);
  }
  return dialogues;
}

function newSaveId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  saveIdCounter += 1;
  return `save-${Date.now().toString(36)}-${saveIdCounter}`;
}

/** The narrative slice as the game holds it now. */
function currentNarrativeSnapshot(): NarrativeSnapshot {
  const state = useNarrativeStore.getState();
  return {
    flags: state.flags,
    missions: state.missions,
    discoveredEvidenceIds: state.discoveredEvidenceIds,
  };
}

function currentPhotoIds(): string[] {
  return useSessionStore.getState().photos.map((photo) => photo.id);
}

/** A save keeps photograph ids only, so a reloaded photograph has no evidence link or time. */
function photosFromSave(save: GameSave): Photo[] {
  return save.photographIds.map((id) => ({ id, evidenceId: null, takenAt: null }));
}

export function slotLabel(slotId: SaveSlotId): string {
  return slotId === 'autosave' ? 'Autosave' : `Slot ${slotId.slice(-1)}`;
}

/** Short human description of a save, used as the Continue button's label and in the slot list. */
export function describeSave(save: GameSave): string {
  const date = new Date(save.updatedAt);
  const when = Number.isNaN(date.getTime())
    ? save.updatedAt
    : date.toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
  return `${slotLabel(save.slotId)} · ${when}`;
}

// ---------- engine boot and shutdown ----------

export interface StartAppOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  signal: AbortSignal;
  onStats: (stats: RuntimeStats) => void;
}

export async function startApp(options: StartAppOptions): Promise<void> {
  const generation = ++bootGeneration;
  installHooks();
  installFullscreenListener();
  useSessionStore.getState().setBootError(null);
  useSessionStore.getState().setPhase('boot');
  shell.progress(0.1);

  const storePromise = openSaveStore().then(
    (store) => ({ ok: true as const, store }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  /** For every exit before `saveStore` takes the connection, so none is left open. */
  const closeUnusedStore = () => {
    void storePromise.then((result) => {
      if (result.ok) result.store.close();
    });
  };

  let createdGame: Game;
  try {
    createdGame = await Game.create({
      canvas: options.canvas,
      container: options.container,
      signal: options.signal,
      bindings: shellBindings(),
      onStats: options.onStats,
    });
  } catch (error) {
    closeUnusedStore();
    if (options.signal.aborted || generation !== bootGeneration) return;
    useSessionStore.getState().setBootError(messageOf(error));
    shell.fail();
    return;
  }
  if (options.signal.aborted || generation !== bootGeneration) {
    closeUnusedStore();
    createdGame.dispose();
    return;
  }
  game = createdGame;
  shell.progress(0.5);

  const storeResult = await storePromise;
  if (options.signal.aborted || generation !== bootGeneration) {
    closeUnusedStore();
    return;
  }
  if (storeResult.ok) {
    saveStore = storeResult.store;
    saveStoreError = null;
    useSessionStore.getState().setSaveAvailable(true, null);
  } else {
    saveStore = null;
    saveStoreError = messageOf(storeResult.error);
    useSessionStore.getState().setSaveAvailable(false, saveStoreError);
  }

  try {
    getDialogues();
  } catch (error) {
    useSessionStore.getState().setBootError(messageOf(error));
    shell.fail();
    return;
  }

  await refreshLatest();
  if (options.signal.aborted || generation !== bootGeneration) return;
  shell.progress(0.8);

  game.setBindings(shellBindings());
  if (!watcherInstalled) {
    watcherInstalled = true;
    shell.onChange(() => {
      game?.setBindings(shellBindings());
    });
  }

  shell.progress(1);
  await shell.start();
  if (options.signal.aborted || generation !== bootGeneration) return;
  if (shell.bare) {
    // `?test`: skip splash, menu, intro and the presentation question; start a new session at once.
    void beginNewGame('female', { requirePresenting: false });
  }
}

/** Disposes the engine and closes the save store. Called when the app unmounts or reboots. */
export function stopApp(): void {
  bootGeneration += 1;
  if (game) {
    game.dispose();
    game = null;
  }
  if (saveStore) {
    saveStore.close();
    saveStore = null;
  }
  mechanics = null;
  currentSave = null;
  latestSave = null;
  slotListings = [];
  useSessionStore.setState({
    phase: 'boot',
    bootError: null,
    slotPanel: null,
    quit: null,
    activeSlotId: null,
    sessionPresentation: null,
    mechanics: null,
  });
}

function installFullscreenListener(): void {
  if (fullscreenListenerInstalled || typeof document === 'undefined') return;
  fullscreenListenerInstalled = true;
  document.addEventListener('fullscreenchange', () => {
    if (!wasOurFullscreen()) return;
    const state = useSessionStore.getState();
    if (state.phase === 'playing' && state.slotPanel === null && state.quit === null) shell.pause();
  });
}

// ---------- mechanics ----------

function createMechanics(): MechanicsController {
  return new MechanicsController({
    dialogues: getDialogues(),
    evidence: EVIDENCE_BY_ID,
    missions: MISSIONS,
    narrative: {
      read: () => currentNarrativeSnapshot(),
      write: (next) => {
        useNarrativeStore.getState().replace(next);
      },
    },
    photos: {
      read: () => useSessionStore.getState().photos,
      write: (next) => {
        useSessionStore.getState().setPhotos(next);
      },
    },
    keyName: (action) => shellKeyName(action),
    now: () => new Date(),
    onAutosave: () => {
      void queueAutosave();
    },
    onView: (view: MechanicsView) => {
      useSessionStore.getState().setMechanics(view);
    },
  });
}

export function pressAction(action: ActionId): void {
  game?.press(action);
}

export function setTouchStick(x: number, y: number): void {
  game?.setTouchStick(x, y);
}

export function setTouchRun(running: boolean): void {
  game?.setTouchRun(running);
}

export function pauseGame(): void {
  shell.pause();
}

export function chooseDialogueReply(optionId: string): void {
  mechanics?.chooseReply(optionId);
}

export function continueDialogue(): void {
  mechanics?.continueDialogue();
}

// ---------- session flow ----------

export function startNewGame(presentation: Presentation): void {
  enterFullscreen();
  void beginNewGame(presentation, { requirePresenting: true });
}

export function cancelPresentation(): void {
  if (useSessionStore.getState().phase !== 'presenting') return;
  useSessionStore.getState().setPhase('menu');
  shell.menu();
}

async function beginNewGame(
  presentation: Presentation,
  options: { requirePresenting: boolean },
): Promise<void> {
  const state = useSessionStore.getState();
  if (options.requirePresenting && state.phase !== 'presenting') return;
  if (!game) return;
  const generation = bootGeneration;
  state.setSessionPresentation(presentation);
  // Clear old messages first, so a warning raised below is still showing when play starts.
  state.setNotice(null);

  if (saveStore) {
    try {
      slotListings = await listSlots(saveStore);
    } catch {
      // Keep the last known listing; choosing a slot still works.
    }
  }
  if (generation !== bootGeneration) return;
  const slotId = chooseNewGameSlot(slotListings);
  const taken = slotListings.find((listing) => listing.slotId === slotId);
  if (saveStore && taken && (taken.save !== null || taken.error !== null)) {
    // Nothing is free. The player picks what to replace; nothing is overwritten without asking.
    await openSlotPanel('new');
    return;
  }
  const save = createNewGameSave({
    saveId: newSaveId(),
    slotId,
    presentation,
    gameVersion: __APP_VERSION__,
    now: new Date(),
  });

  if (!saveStore) {
    state.setNotice(
      saveStoreError ?? 'Local saves are unavailable in this browser. Progress cannot be saved.',
      'error',
    );
  } else {
    try {
      await saveStore.write(save);
      shell.saved(true);
    } catch (error) {
      state.setNotice(`Progress cannot be saved right now: ${messageOf(error)}`, 'error');
      shell.saved(false);
    }
    await refreshLatest();
  }
  if (generation !== bootGeneration) return;
  openSave(save);
}

/** Starts the new game in a slot the player chose, replacing the save they were shown there. */
export async function startNewGameInSlot(slotId: SaveSlotId): Promise<void> {
  enterFullscreen();
  const store = saveStore;
  const { slotPanel: panel, sessionPresentation: presentation } = useSessionStore.getState();
  if (!store || !panel || panel.mode !== 'new' || panel.busy || !presentation) return;
  const generation = bootGeneration;
  const seen = await readSlotAsShown(store, panel, slotId);
  if (!seen || generation !== bootGeneration) return;

  const save = createNewGameSave({
    saveId: newSaveId(),
    slotId,
    presentation,
    gameVersion: __APP_VERSION__,
    now: new Date(),
    revision: seen.previous ? seen.previous.revision + 1 : 0,
  });
  if (!(await writeFromPanel(store, save))) return;
  await refreshLatest();
  if (generation !== bootGeneration) return;
  openSave(save);
}

function beginPlay(save: GameSave): void {
  const g = game;
  if (!g) return;
  const nextMechanics = createMechanics();
  mechanics = nextMechanics;
  g.setMechanics(nextMechanics);
  g.setPlayerPosition(save.player.position);
  g.setBindings(shellBindings());
  const state = useSessionStore.getState();
  state.setSlotPanel(null);
  state.setPhase('playing');
  g.start();
  g.enableInput();
}

function openSave(save: GameSave): void {
  useNarrativeStore.getState().replace(narrativeSnapshotFromSave(save));
  useSessionStore.getState().setPhotos(photosFromSave(save));
  currentSave = save;
  useSessionStore.getState().setActiveSlotId(save.slotId);
  beginPlay(save);
}

function showMenuWithNotice(text: string): void {
  useSessionStore.getState().setNotice(text, 'error');
  goToMenu();
}

function goToMenu(): void {
  game?.pause();
  mechanics = null;
  game?.setMechanics(null);
  useNarrativeStore.getState().reset();
  useSessionStore.getState().setPhotos([]);
  currentSave = null;
  const state = useSessionStore.getState();
  state.setMechanics(null);
  state.setActiveSlotId(null);
  state.setSessionPresentation(null);
  state.setSlotPanel(null);
  state.setQuit(null);
  state.setPhase('menu');
  shell.menu();
}

async function continueLatest(): Promise<void> {
  enterFullscreen();
  const store = saveStore;
  if (!store) {
    showMenuWithNotice(
      saveStoreError ?? 'Local saves are unavailable in this browser. Progress cannot be saved.',
    );
    return;
  }
  try {
    const save = await findLatestSave(store);
    if (!save) {
      showMenuWithNotice('No saved game was found.');
      return;
    }
    openSave(save);
  } catch (error) {
    showMenuWithNotice(`Could not read the saved game: ${messageOf(error)}`);
  }
}

/** Saves, then leaves. If the save fails the session stays as it is and the player is asked. */
export async function quitToMenu(): Promise<void> {
  const state = useSessionStore.getState();
  if (state.quit?.busy) return;
  const generation = bootGeneration;
  game?.pause();
  if (state.phase === 'playing' && currentSave !== null) {
    state.setQuit({ busy: true, error: state.quit?.error ?? null });
    const failure = await queueAutosave();
    if (generation !== bootGeneration) return;
    if (failure !== null) {
      // The dialog gives the reason, so the passing notice is not needed as well.
      useSessionStore.getState().setNotice(null);
      useSessionStore.getState().setQuit({ busy: false, error: failure });
      return;
    }
  }
  await leaveToMenu();
}

/** The player chose to leave without saving after a failed save. */
export async function quitWithoutSaving(): Promise<void> {
  const { quit } = useSessionStore.getState();
  if (!quit || quit.busy) return;
  useSessionStore.getState().setQuit({ busy: true, error: quit.error });
  await leaveToMenu();
}

/** The player chose to go back to the game after a failed save. */
export function cancelQuit(): void {
  const { quit } = useSessionStore.getState();
  if (!quit || quit.busy) return;
  useSessionStore.getState().setQuit(null);
  resumeIfPlaying();
}

async function leaveToMenu(): Promise<void> {
  const generation = bootGeneration;
  if (shell.bare) {
    // Bare mode has no menu to return to; a reload is the clean way out of a test session.
    window.location.reload();
    return;
  }
  await refreshLatest();
  if (generation !== bootGeneration) return;
  goToMenu();
}

function resumeIfPlaying(): void {
  const state = useSessionStore.getState();
  if (state.phase !== 'playing' || state.slotPanel !== null || state.quit !== null) return;
  if (!game || !mechanics) return;
  game.start();
  game.enableInput();
}

async function refreshLatest(): Promise<void> {
  const store = saveStore;
  if (!store) {
    slotListings = [];
    latestSave = null;
    return;
  }
  try {
    slotListings = await listSlots(store);
  } catch {
    // Keep the previous listing rather than claiming there are no saves.
  }
  const saves: GameSave[] = [];
  for (const listing of slotListings) {
    if (listing.save) saves.push(listing.save);
  }
  latestSave = pickLatestSave(saves);
}

function queueAutosave(): Promise<AutosaveFailure> {
  autosaveChain = autosaveChain.then(runAutosave, runAutosave);
  return autosaveChain;
}

async function runAutosave(): Promise<AutosaveFailure> {
  const store = saveStore;
  const save = currentSave;
  const g = game;
  if (!save || !g) return null;
  if (!store) {
    return (
      saveStoreError ?? 'Local saves are unavailable in this browser. Progress cannot be saved.'
    );
  }
  try {
    const previous = await store.load('autosave');
    const position = g.playerPosition() ?? save.player.position;
    const next = buildSave({
      active: save,
      previous,
      slotId: 'autosave',
      gameVersion: __APP_VERSION__,
      now: new Date(),
      newSaveId,
      presentation: save.player.presentation,
      position,
      chapterId: save.progression.chapterId,
      narrative: currentNarrativeSnapshot(),
      photographIds: currentPhotoIds(),
    });
    await store.write(next);
    if (save.slotId === 'autosave' && currentSave === save) currentSave = next;
    shell.saved(true);
    await refreshLatest();
    return null;
  } catch (error) {
    shell.saved(false);
    useSessionStore.getState().setNotice(`Autosave failed: ${messageOf(error)}`, 'error');
    return messageOf(error);
  }
}

// ---------- slot panel ----------

export async function openSlotPanel(mode: SlotPanelMode): Promise<void> {
  game?.pause();
  const state = useSessionStore.getState();
  state.setSlotPanel({ mode, slots: slotListings, busy: true, error: null });
  if (mode !== 'save') state.setPhase('menu');

  const store = saveStore;
  if (!store) {
    useSessionStore.getState().setSlotPanel({
      mode,
      slots: [],
      busy: false,
      error: saveStoreError ?? 'Local saves are unavailable in this browser.',
    });
    return;
  }
  try {
    slotListings = await listSlots(store);
  } catch (error) {
    const current = useSessionStore.getState().slotPanel;
    if (current && current.mode === mode) {
      useSessionStore.getState().setSlotPanel({
        mode,
        slots: slotListings,
        busy: false,
        error: messageOf(error),
      });
    }
    return;
  }
  const current = useSessionStore.getState().slotPanel;
  if (!current || current.mode !== mode) return;
  useSessionStore.getState().setSlotPanel({ mode, slots: slotListings, busy: false, error: null });
}

export function closeSlotPanel(): void {
  const panel = useSessionStore.getState().slotPanel;
  if (!panel) return;
  useSessionStore.getState().setSlotPanel(null);
  if (panel.mode === 'new' && shell.bare) {
    // Bare mode has no menu to go back to. See leaveToMenu.
    window.location.reload();
    return;
  }
  if (panel.mode !== 'save') {
    void refreshLatest().then(() => {
      const state = useSessionStore.getState();
      if (state.phase === 'menu' && state.slotPanel === null) shell.menu();
    });
  } else {
    resumeIfPlaying();
  }
}

function setPanelError(error: string): void {
  const panel = useSessionStore.getState().slotPanel;
  if (!panel) return;
  useSessionStore.getState().setSlotPanel({ ...panel, busy: false, error });
}

/** Lists the slots again in the open panel. A new panel state also drops any pending confirmation. */
async function refreshSlotPanel(mode: SlotPanelMode, error: string | null): Promise<void> {
  await refreshLatest();
  if (useSessionStore.getState().slotPanel?.mode !== mode) return;
  useSessionStore.getState().setSlotPanel({ mode, slots: slotListings, busy: false, error });
}

/**
 * Reads the stored save before replacing it, and checks it is the one the player was shown. If
 * another tab changed the slot, the panel shows what is there now and the player decides again.
 */
async function readSlotAsShown(
  store: SaveStore,
  panel: SlotPanelState,
  slotId: SaveSlotId,
): Promise<{ previous: GameSave | null } | null> {
  const shown = panel.slots.find((slot) => slot.slotId === slotId)?.save ?? null;
  useSessionStore.getState().setSlotPanel({ ...panel, busy: true, error: null });
  let previous: GameSave | null;
  try {
    previous = await store.load(slotId);
  } catch (error) {
    setPanelError(`That save could not be read, so it was not replaced: ${messageOf(error)}`);
    return null;
  }
  if (previous?.saveId !== shown?.saveId || previous?.revision !== shown?.revision) {
    await refreshSlotPanel(panel.mode, SLOT_CHANGED);
    return null;
  }
  return { previous };
}

/** Writes a save chosen in the panel. On failure the panel stays open and says why. */
async function writeFromPanel(store: SaveStore, save: GameSave): Promise<boolean> {
  try {
    await store.write(save);
    shell.saved(true);
    return true;
  } catch (error) {
    shell.saved(false);
    const mode = useSessionStore.getState().slotPanel?.mode;
    if (error instanceof SaveConflictError && mode) await refreshSlotPanel(mode, SLOT_CHANGED);
    else setPanelError(`Could not save: ${messageOf(error)}`);
    return false;
  }
}

export async function loadFromSlot(slotId: SaveSlotId): Promise<void> {
  enterFullscreen();
  const store = saveStore;
  if (!store) {
    setPanelError(saveStoreError ?? 'Local saves are unavailable in this browser.');
    return;
  }
  const panel = useSessionStore.getState().slotPanel;
  if (!panel || panel.mode !== 'load') return;
  useSessionStore.getState().setSlotPanel({ ...panel, busy: true, error: null });
  let save: GameSave | null;
  try {
    save = await store.load(slotId);
  } catch (error) {
    setPanelError(`That save could not be read: ${messageOf(error)}`);
    return;
  }
  if (!save) {
    setPanelError('That slot is empty.');
    return;
  }
  const current = useSessionStore.getState().slotPanel;
  if (!current || current.mode !== 'load') return;
  openSave(save);
}

export async function saveCurrentToSlot(slotId: SaveSlotId): Promise<boolean> {
  const store = saveStore;
  const save = currentSave;
  const g = game;
  if (!save || !g) return false;
  if (!store) {
    setPanelError(
      saveStoreError ?? 'Local saves are unavailable in this browser. Progress cannot be saved.',
    );
    return false;
  }
  const panel = useSessionStore.getState().slotPanel;
  if (!panel || panel.mode !== 'save' || panel.busy) return false;
  const seen = await readSlotAsShown(store, panel, slotId);
  if (!seen) return false;
  const position = g.playerPosition() ?? save.player.position;
  const next = buildSave({
    active: save,
    previous: seen.previous,
    slotId,
    gameVersion: __APP_VERSION__,
    now: new Date(),
    newSaveId,
    presentation: save.player.presentation,
    position,
    chapterId: save.progression.chapterId,
    narrative: currentNarrativeSnapshot(),
    photographIds: currentPhotoIds(),
  });
  if (!(await writeFromPanel(store, next))) return false;
  currentSave = next;
  const state = useSessionStore.getState();
  state.setActiveSlotId(slotId);
  state.setSlotPanel(null);
  state.setNotice(`Saved to ${slotLabel(slotId)}.`, 'info');
  await refreshLatest();
  resumeIfPlaying();
  return true;
}

export async function deleteSlot(slotId: SaveSlotId): Promise<void> {
  const store = saveStore;
  const panel = useSessionStore.getState().slotPanel;
  if (!store || !panel || panel.mode !== 'load') return;
  useSessionStore.getState().setSlotPanel({ ...panel, busy: true, error: null });
  try {
    await store.remove(slotId);
  } catch (error) {
    setPanelError(`Could not delete: ${messageOf(error)}`);
    return;
  }
  await refreshLatest();
  const current = useSessionStore.getState().slotPanel;
  if (current && current.mode === 'load') {
    useSessionStore.getState().setSlotPanel({
      mode: 'load',
      slots: slotListings,
      busy: false,
      error: null,
    });
  }
}

// ---------- shell hooks ----------

function installHooks(): void {
  const hooks: Partial<ShellHooks> = {
    play: () => {
      if (useSessionStore.getState().phase === 'playing') return;
      useSessionStore.getState().setSessionPresentation(null);
      useSessionStore.getState().setPhase('presenting');
    },
    continueSave: () => {
      const save = latestSave;
      if (!save) return null;
      return {
        label: describeSave(save),
        run: () => {
          void continueLatest();
        },
      };
    },
    menuItems: () => [
      {
        id: 'load',
        label: 'Load Game',
        run: () => {
          void openSlotPanel('load');
        },
      },
    ],
    aside: () => [
      'Development preview: the technical test scene stands in for Eastbank. The story is not scripted yet.',
    ],
    credits: () => buildCredits(),
    options: () => buildOptions(),
    onMenu: () => {
      handleOnMenu();
    },
    canPause: () => {
      const state = useSessionStore.getState();
      return state.phase === 'playing' && state.slotPanel === null && state.quit === null;
    },
    pauseStop: () => {
      game?.pause();
    },
    pauseGo: () => {
      resumeIfPlaying();
    },
    pauseQuit: () => {
      void quitToMenu();
    },
    pauseExtra: () => [
      {
        label: 'Save Game',
        run: () => {
          void openSlotPanel('save');
        },
      },
    ],
  };
  if (!hooksInstalled) {
    hooksInstalled = true;
    setShellHooks(hooks);
  }
}

function handleOnMenu(): void {
  game?.pause();
  mechanics = null;
  game?.setMechanics(null);
  useNarrativeStore.getState().reset();
  useSessionStore.getState().setPhotos([]);
  currentSave = null;
  const state = useSessionStore.getState();
  const phase: SessionPhase = 'menu';
  state.setPhase(phase);
  state.setMechanics(null);
  state.setActiveSlotId(null);
  state.setSessionPresentation(null);
}

// ---------- shell credits and options ----------

function paragraph(text: string): HTMLParagraphElement {
  const element = document.createElement('p');
  element.textContent = text;
  return element;
}

function buildCredits(): (Node | string)[] {
  return [
    paragraph('The Arrival of Tessera'),
    paragraph('Built by TheBooleanJulian, who created and directs the game.'),
    paragraph(
      'Contributions from AI-assisted development are recorded in docs/AI_USAGE_REGISTER.md in the project repository.',
    ),
    paragraph(
      'Splash, main menu, settings and pause screens come from the shared TheBooleanJulian game shell (v1.1.0).',
    ),
    paragraph('Rendering: Three.js. Physics: Rapier. Interface: React.'),
  ];
}

function loadShowDevHud(): boolean {
  try {
    const raw = window.localStorage.getItem(OPTIONS_KEY);
    if (!raw) return true;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'showDevHud' in parsed &&
      typeof parsed.showDevHud === 'boolean'
    ) {
      return parsed.showDevHud;
    }
  } catch {
    // Storage can be blocked; fall back to the default.
  }
  return true;
}

function saveShowDevHud(value: boolean): void {
  try {
    window.localStorage.setItem(OPTIONS_KEY, JSON.stringify({ showDevHud: value }));
  } catch {
    // Not remembering the choice is acceptable.
  }
}

function buildOptions(): TBJOption[] {
  return [
    {
      type: 'switch',
      label: 'Development panel',
      note: 'Shows frame rate, player position and camera values over the game. For development only.',
      value: useSessionStore.getState().showDevHud,
      set: (value: boolean) => {
        useSessionStore.getState().setShowDevHud(value);
        saveShowDevHud(value);
      },
    },
  ];
}

if (typeof window !== 'undefined') {
  useSessionStore.getState().setShowDevHud(loadShowDevHud());
}
