import { cancelQuit, quitToMenu, quitWithoutSaving } from '@/app/sessionController';
import { useSessionStore } from '@/app/sessionStore';
import { ModalDialog } from './ModalDialog';

/** Shown when saving failed on the way out. The session is kept until the player decides. */
export function QuitDialog() {
  const quit = useSessionStore((state) => state.quit);
  if (!quit || quit.error === null) return null;

  return (
    <ModalDialog
      labelledBy="quit-title"
      testId="quit-dialog"
      busy={quit.busy}
      onCancel={cancelQuit}
    >
      <h2 className="modal__title" id="quit-title">
        Your progress was not saved
      </h2>
      <p className="slots__error" role="alert">
        {quit.error}
      </p>
      <p className="modal__text">
        If you quit without saving, you lose everything since your last save.
      </p>
      <div className="modal__actions">
        <button
          type="button"
          className="button button--danger"
          data-testid="quit-discard"
          disabled={quit.busy}
          onClick={() => void quitWithoutSaving()}
        >
          Quit without saving
        </button>
        <button
          type="button"
          className="button"
          data-testid="quit-cancel"
          disabled={quit.busy}
          onClick={cancelQuit}
        >
          Keep playing
        </button>
        <button
          type="button"
          className="button button--accent"
          data-testid="quit-retry"
          disabled={quit.busy}
          onClick={() => void quitToMenu()}
        >
          Try saving again
        </button>
      </div>
      <p className="ui-credit">Built by TheBooleanJulian</p>
    </ModalDialog>
  );
}
