import { DEFAULT_INPUT_BINDINGS } from '@/data/config/defaultBindings';
import { ACTION_IDS, type ActionId, type InputBindings } from '@/data/schemas/input';
import { bindingsFromCodes } from '@/engine/input/bindings';
import { TITLE_LOGO_HTML } from '@/ui/menu/titleLogo';

/**
 * Integration with the shared TBJ shell (v1.1.0, copied unmodified into public/shell/). The shell
 * owns the splash, main menu, settings, news, pause, intro and credits. This module creates it once
 * and forwards its callbacks to whatever controller has registered itself.
 */

export interface ShellMenuItem {
  id: string;
  label: string;
  run(): void;
}

export interface ShellHooks {
  play(): void;
  continueSave(): { label?: string; run(): void } | null;
  menuItems(): ShellMenuItem[];
  aside(): (Node | string)[];
  credits(): (Node | string)[];
  options(): TBJOption[];
  onMenu(): void;
  canPause(): boolean;
  pauseStop(): void;
  pauseGo(): void;
  pauseQuit(): void;
  pauseExtra(): { label: string; run(): void }[];
}

const CONTROL_LABELS: Record<ActionId, string> = {
  moveForward: 'Move forward',
  moveBackward: 'Move backward',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  sprint: 'Run',
  lookLeft: 'Look left',
  lookRight: 'Look right',
  lookUp: 'Look up',
  lookDown: 'Look down',
  interact: 'Interact',
  capturePhoto: 'Photograph',
  openPhone: 'Camera',
  openJournal: 'Journal',
};

export const SHELL_CONTROLS: { id: ActionId; label: string; keys: string[] }[] = ACTION_IDS.map(
  (id) => ({ id, label: CONTROL_LABELS[id], keys: [...DEFAULT_INPUT_BINDINGS[id]] }),
);

/** Placeholder-free orientation cards for the first time someone plays. All statements are canon. */
const INTRO_CARDS: { text: string }[] = [
  { text: 'Meridian, 2042. Joey Tan works an office job and photographs on the side.' },
  { text: 'Then humanity finds evidence of another spatial dimension: Tessera.' },
  { text: 'Document what changes around you: the city, the people, the questions.' },
];

let hooks: Partial<ShellHooks> = {};

export function setShellHooks(next: Partial<ShellHooks>): void {
  hooks = next;
}

export const shell: TBJShellInstance<unknown> = TBJShell.create<unknown>({
  id: 'the-arrival-of-tessera',
  title: 'The Arrival of Tessera',
  version: __APP_VERSION__,
  logo: TITLE_LOGO_HTML,
  tagline: 'Meridian, 2042. Document what arrives.',
  news: '/news.json',
  repo: 'TheBooleanJulian/the-arrival-of-tessera',
  orientation: 'landscape',
  // There is no audio or graphics setting yet, so those sections stay hidden rather than dead.
  sound: [],
  graphics: false,
  autosaves: true,
  controls: SHELL_CONTROLS,
  playLabel: 'New Game',
  intro: INTRO_CARDS,
  play: () => hooks.play?.(),
  continue: () => hooks.continueSave?.() ?? null,
  menu: () => hooks.menuItems?.() ?? [],
  aside: () => hooks.aside?.() ?? [],
  credits: () => hooks.credits?.() ?? [],
  options: () => hooks.options?.() ?? [],
  onMenu: () => hooks.onMenu?.(),
  pause: {
    can: () => hooks.canPause?.() ?? false,
    stop: () => hooks.pauseStop?.(),
    go: () => hooks.pauseGo?.(),
    quit: () => hooks.pauseQuit?.(),
    extra: () => hooks.pauseExtra?.() ?? [],
  },
});

/** Game key bindings as currently set in the shell's settings. */
export function shellBindings(): InputBindings {
  return bindingsFromCodes((action) => shell.codes(action), DEFAULT_INPUT_BINDINGS);
}

/** The label of the key bound to an action, for prompts. Examples: "E", "F", "Shift". */
export function shellKeyName(action: ActionId): string {
  const fromShell = shell.keyName(action);
  if (fromShell.length > 0) return fromShell;
  const code = DEFAULT_INPUT_BINDINGS[action][0] ?? '';
  return prettifyCode(code);
}

const ARROW_NAMES: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};

export function prettifyCode(code: string): string {
  return (
    ARROW_NAMES[code] ??
    code
      .replace(/^Key/, '')
      .replace(/^Digit/, '')
      .replace(/^Shift.*/, 'Shift')
  );
}
