import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ShellHooks } from '@/app/shellMenu';
import { createNewGameSave } from '@/systems/save/newGame';
import { SaveConflictError, type SaveStore } from '@/systems/save/indexedDbSaveStore';
import type { GameSave, SaveSlotId } from '@/systems/save/saveSchema';

/**
 * The session controller with the engine, the shell and IndexedDB replaced, so that failed writes,
 * changes from another tab and interrupted boots can be produced on demand.
 */

const mocks = vi.hoisted(() => {
  const hooks: Partial<ShellHooks> = {};
  return {
    hooks,
    shell: {
      bare: false,
      progress: vi.fn(),
      start: vi.fn(() => Promise.resolve()),
      fail: vi.fn(),
      menu: vi.fn(),
      pause: vi.fn(),
      saved: vi.fn(),
      onChange: vi.fn(),
    },
    createGame: vi.fn<() => Promise<unknown>>(),
    openSaveStore: vi.fn<() => Promise<SaveStore>>(),
  };
});

vi.mock('@/app/shellMenu', () => ({
  shell: mocks.shell,
  shellBindings: () => ({}),
  shellKeyName: () => 'E',
  setShellHooks: (next: Partial<ShellHooks>) => {
    Object.assign(mocks.hooks, next);
  },
}));
vi.mock('@/app/fullscreen', () => ({
  enterFullscreen: () => undefined,
  wasOurFullscreen: () => false,
}));
vi.mock('@/app/Game', () => ({ Game: { create: mocks.createGame } }));
vi.mock('@/systems/save/indexedDbSaveStore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/systems/save/indexedDbSaveStore')>()),
  openSaveStore: mocks.openSaveStore,
}));

vi.stubGlobal('__APP_VERSION__', '0.3.0-test');

const controller = await import('@/app/sessionController');
const { useSessionStore } = await import('@/app/sessionStore');
const { useNarrativeStore } = await import('@/narrative/state/narrativeStore');

class MemoryStore implements SaveStore {
  readonly slots = new Map<SaveSlotId, GameSave>();
  readonly damaged = new Set<SaveSlotId>();
  writeError: Error | null = null;
  closed = false;

  load(slotId: SaveSlotId): Promise<GameSave | null> {
    if (this.damaged.has(slotId)) return Promise.reject(new Error('corrupt record'));
    return Promise.resolve(this.slots.get(slotId) ?? null);
  }
  write(save: GameSave): Promise<void> {
    if (this.writeError) return Promise.reject(this.writeError);
    const stored = this.slots.get(save.slotId);
    if (stored && stored.revision >= save.revision) {
      return Promise.reject(new SaveConflictError('stale'));
    }
    this.slots.set(save.slotId, save);
    return Promise.resolve();
  }
  loadBackup(): Promise<GameSave | null> {
    return Promise.resolve(null);
  }
  remove(slotId: SaveSlotId): Promise<void> {
    this.slots.delete(slotId);
    return Promise.resolve();
  }
  close(): void {
    this.closed = true;
  }
}

function fakeGame() {
  return {
    dispose: vi.fn(),
    pause: vi.fn(),
    start: vi.fn(),
    enableInput: vi.fn(),
    setBindings: vi.fn(),
    setMechanics: vi.fn(),
    setPlayerPosition: vi.fn(),
    playerPosition: () => [1, 0.8, 2],
  };
}

function stored(slotId: SaveSlotId, saveId: string, revision = 0): GameSave {
  return createNewGameSave({
    saveId,
    slotId,
    presentation: 'male',
    gameVersion: '0.3.0',
    now: new Date('2027-01-01T00:00:00.000Z'),
    revision,
  });
}

const boot = (signal = new AbortController().signal) =>
  controller.startApp({
    canvas: {} as HTMLCanvasElement,
    container: {} as HTMLElement,
    signal,
    onStats: () => undefined,
  });

const session = () => useSessionStore.getState();

async function newGame(): Promise<void> {
  mocks.hooks.play?.();
  controller.startNewGame('female');
  await vi.waitFor(() => {
    expect(session().phase === 'playing' || session().slotPanel?.busy === false).toBe(true);
  });
}

let store: MemoryStore;

beforeEach(() => {
  store = new MemoryStore();
  mocks.createGame.mockImplementation(() => Promise.resolve(fakeGame()));
  mocks.openSaveStore.mockImplementation(() => Promise.resolve(store));
});

afterEach(() => {
  controller.stopApp();
  session().setNotice(null);
  session().setPhotos([]);
  useNarrativeStore.getState().reset();
  vi.clearAllMocks();
});

describe('quitting to the menu', () => {
  async function playWithProgress() {
    await boot();
    await newGame();
    session().setPhotos([{ id: 'photo-1', evidenceId: null, takenAt: null }]);
  }

  it('saves, then clears the session', async () => {
    await playWithProgress();
    await controller.quitToMenu();
    expect(store.slots.get('autosave')?.photographIds).toEqual(['photo-1']);
    expect(session().phase).toBe('menu');
    expect(session().photos).toEqual([]);
    expect(session().quit).toBeNull();
  });

  it('keeps the session when the save fails, and a retry can still save it', async () => {
    await playWithProgress();
    store.writeError = new Error('disk full');
    await controller.quitToMenu();
    expect(session().phase).toBe('playing');
    expect(session().photos).toHaveLength(1);
    expect(session().quit).toEqual({ busy: false, error: 'disk full' });
    expect(mocks.hooks.canPause?.()).toBe(false);

    store.writeError = null;
    await controller.quitToMenu();
    expect(store.slots.get('autosave')?.photographIds).toEqual(['photo-1']);
    expect(session().phase).toBe('menu');
  });

  it('goes back to the game, or discards, only when the player says so', async () => {
    await playWithProgress();
    store.writeError = new Error('disk full');
    await controller.quitToMenu();
    controller.cancelQuit();
    expect(session().quit).toBeNull();
    expect(session().phase).toBe('playing');

    await controller.quitToMenu();
    await controller.quitWithoutSaving();
    expect(session().phase).toBe('menu');
    expect(session().photos).toEqual([]);
    expect(store.slots.has('autosave')).toBe(false);
  });

  it('does not treat missing storage as a successful save', async () => {
    mocks.openSaveStore.mockImplementation(() => Promise.reject(new Error('storage blocked')));
    await playWithProgress();
    await controller.quitToMenu();
    expect(session().phase).toBe('playing');
    expect(session().quit?.error).toBe('storage blocked');
  });
});

describe('starting a new game', () => {
  it('keeps the warning on screen when the first save fails', async () => {
    await boot();
    session().setNotice('An old message');
    store.writeError = new Error('disk full');
    await newGame();
    expect(session().phase).toBe('playing');
    expect(session().notice?.text).toBe('Progress cannot be saved right now: disk full');
  });

  it('keeps the warning on screen when storage is unavailable', async () => {
    mocks.openSaveStore.mockImplementation(() => Promise.reject(new Error('storage blocked')));
    await boot();
    await newGame();
    expect(session().notice?.text).toBe('storage blocked');
  });

  it('clears an old message when the save works', async () => {
    await boot();
    session().setNotice('An old message');
    await newGame();
    expect(session().notice).toBeNull();
  });

  it('asks before replacing when every slot is in use, and writes a higher revision', async () => {
    for (const slotId of ['slot-1', 'slot-2', 'slot-3', 'autosave'] as const) {
      store.slots.set(slotId, stored(slotId, `old-${slotId}`, 6));
    }
    await boot();
    await newGame();
    expect(session().slotPanel?.mode).toBe('new');
    expect(session().phase).toBe('menu');
    expect(store.slots.get('autosave')?.saveId).toBe('old-autosave');

    await controller.startNewGameInSlot('slot-2');
    expect(session().phase).toBe('playing');
    expect(session().activeSlotId).toBe('slot-2');
    expect(store.slots.get('slot-2')?.saveId).not.toBe('old-slot-2');
    expect(store.slots.get('slot-2')?.revision).toBe(7);
    expect(store.slots.get('slot-2')?.player.presentation).toBe('female');
    expect(store.slots.get('autosave')?.saveId).toBe('old-autosave');
  });

  it('asks as well when the autosave is the damaged one', async () => {
    for (const slotId of ['slot-1', 'slot-2', 'slot-3'] as const) {
      store.slots.set(slotId, stored(slotId, slotId));
    }
    store.damaged.add('autosave');
    await boot();
    await newGame();
    expect(session().slotPanel?.mode).toBe('new');
  });
});

describe('saving to a slot', () => {
  it('asks again when the slot no longer holds the save the player saw', async () => {
    store.slots.set('slot-2', stored('slot-2', 'seen', 3));
    await boot();
    await newGame();
    await controller.openSlotPanel('save');

    store.slots.set('slot-2', stored('slot-2', 'seen', 4));
    expect(await controller.saveCurrentToSlot('slot-2')).toBe(false);
    expect(store.slots.get('slot-2')?.revision).toBe(4);
    const panel = session().slotPanel;
    expect(panel?.busy).toBe(false);
    expect(panel?.error).toContain('changed elsewhere');
    expect(panel?.slots.find((slot) => slot.slotId === 'slot-2')?.save?.revision).toBe(4);

    // Now the player has seen revision 4, so confirming replaces it.
    expect(await controller.saveCurrentToSlot('slot-2')).toBe(true);
    expect(store.slots.get('slot-2')?.revision).toBe(5);
  });

  it('asks again when an empty slot was filled elsewhere', async () => {
    await boot();
    await newGame();
    await controller.openSlotPanel('save');
    store.slots.set('slot-3', stored('slot-3', 'other-tab'));
    expect(await controller.saveCurrentToSlot('slot-3')).toBe(false);
    expect(store.slots.get('slot-3')?.saveId).toBe('other-tab');
  });
});

describe('interrupted boots', () => {
  it('closes the save store when the engine cannot start', async () => {
    mocks.createGame.mockImplementation(() => Promise.reject(new Error('no WebGL')));
    await boot();
    await vi.waitFor(() => expect(store.closed).toBe(true));
    expect(session().bootError).toBe('no WebGL');
  });

  it('closes the save store when the first StrictMode mount is aborted', async () => {
    const abort = new AbortController();
    const first = boot(abort.signal);
    const firstStore = store;
    abort.abort();
    controller.stopApp();
    store = new MemoryStore();
    await Promise.all([first, boot()]);
    await vi.waitFor(() => expect(firstStore.closed).toBe(true));
    expect(store.closed).toBe(false);

    controller.stopApp();
    expect(store.closed).toBe(true);
  });

  it('closes the save store when the boot is aborted and engine creation rejects', async () => {
    const abort = new AbortController();
    mocks.createGame.mockImplementation(() => Promise.reject(new DOMException('x', 'AbortError')));
    const first = boot(abort.signal);
    abort.abort();
    await first;
    await vi.waitFor(() => expect(store.closed).toBe(true));
    expect(session().bootError).toBeNull();
  });
});
