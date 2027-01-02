import { create } from 'zustand';
import type { Presentation } from '@/data/schemas/character';
import type { MechanicsView, Photo } from '@/gameplay/session/mechanics';
import type { SaveSlotId } from '@/systems/save/saveSchema';
import type { SlotListing } from '@/systems/save/saveService';

/** What the app is showing. `menu` means the shell's main menu is up, not the game. */
export type SessionPhase = 'boot' | 'menu' | 'presenting' | 'playing';

/** `new` asks which save a new game replaces, when every slot is in use. */
export type SlotPanelMode = 'load' | 'save' | 'new';

export interface SlotPanelState {
  readonly mode: SlotPanelMode;
  readonly slots: readonly SlotListing[];
  readonly busy: boolean;
  readonly error: string | null;
}

/** Leaving the game. `error` is set when the save failed and the player must decide what to do. */
export interface QuitState {
  readonly busy: boolean;
  readonly error: string | null;
}

export interface Notice {
  readonly id: number;
  readonly text: string;
  readonly tone: 'info' | 'error';
}

interface SessionStore {
  phase: SessionPhase;
  /** Set when the engine could not start. The app shows a message instead of the game. */
  bootError: string | null;
  slotPanel: SlotPanelState | null;
  quit: QuitState | null;
  notice: Notice | null;
  saveAvailable: boolean;
  saveUnavailableReason: string | null;
  activeSlotId: SaveSlotId | null;
  sessionPresentation: Presentation | null;
  mechanics: MechanicsView | null;
  /** Photographs taken in the current session. Saved as ids only. */
  photos: readonly Photo[];
  showDevHud: boolean;
  setPhase: (phase: SessionPhase) => void;
  setPhotos: (photos: readonly Photo[]) => void;
  setBootError: (message: string | null) => void;
  setSlotPanel: (panel: SlotPanelState | null) => void;
  setQuit: (quit: QuitState | null) => void;
  setNotice: (text: string | null, tone?: 'info' | 'error') => void;
  setSaveAvailable: (available: boolean, reason?: string | null) => void;
  setActiveSlotId: (slotId: SaveSlotId | null) => void;
  setSessionPresentation: (presentation: Presentation | null) => void;
  setMechanics: (view: MechanicsView | null) => void;
  setShowDevHud: (show: boolean) => void;
}

let noticeCounter = 0;

export const useSessionStore = create<SessionStore>()((set) => ({
  phase: 'boot',
  bootError: null,
  slotPanel: null,
  quit: null,
  notice: null,
  saveAvailable: true,
  saveUnavailableReason: null,
  activeSlotId: null,
  sessionPresentation: null,
  mechanics: null,
  photos: [],
  showDevHud: true,
  setPhase: (phase) => {
    set({ phase });
  },
  setPhotos: (photos) => {
    set({ photos });
  },
  setBootError: (bootError) => {
    set({ bootError });
  },
  setSlotPanel: (slotPanel) => {
    set({ slotPanel });
  },
  setQuit: (quit) => {
    set({ quit });
  },
  setNotice: (text, tone = 'info') => {
    if (text === null) {
      set({ notice: null });
      return;
    }
    noticeCounter += 1;
    set({ notice: { id: noticeCounter, text, tone } });
  },
  setSaveAvailable: (saveAvailable, reason = null) => {
    set({ saveAvailable, saveUnavailableReason: saveAvailable ? null : reason });
  },
  setActiveSlotId: (activeSlotId) => {
    set({ activeSlotId });
  },
  setSessionPresentation: (sessionPresentation) => {
    set({ sessionPresentation });
  },
  setMechanics: (mechanics) => {
    set({ mechanics });
  },
  setShowDevHud: (showDevHud) => {
    set({ showDevHud });
  },
}));
