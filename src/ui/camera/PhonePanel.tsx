import { pressAction } from '@/app/sessionController';
import type { MechanicsView } from '@/gameplay/session/mechanics';

/**
 * The phone's two modes. Camera shows a viewfinder over the live scene (the frame is drawn by
 * MechanicsHud) and a shutter. Journal lists evidence the player has photographed: what was
 * recorded is kept apart from the player's interpretation.
 */
export function PhonePanel({ view }: { view: MechanicsView }) {
  const mode = view.phone;
  if (mode === 'closed') return null;
  const closeAction = mode === 'camera' ? 'openPhone' : 'openJournal';

  return (
    <aside className="phone" data-testid="phone-panel" data-mode={mode} aria-label="Phone">
      <header className="phone__header">
        <div className="phone__tabs" role="tablist" aria-label="Phone modes">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'camera'}
            className={`phone__tab${mode === 'camera' ? ' phone__tab--active' : ''}`}
            data-testid="phone-tab-camera"
            onClick={() => pressAction('openPhone')}
          >
            Camera
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'journal'}
            className={`phone__tab${mode === 'journal' ? ' phone__tab--active' : ''}`}
            data-testid="phone-tab-journal"
            onClick={() => pressAction('openJournal')}
          >
            Journal
          </button>
        </div>
        <button
          type="button"
          className="button phone__close"
          data-testid="phone-close"
          onClick={() => pressAction(closeAction)}
        >
          Put away
        </button>
      </header>

      {mode === 'camera' ? (
        <div className="phone__body">
          <p className="phone__status">
            Camera ready. Frame a piece of evidence and take a photograph.
          </p>
          <p className="phone__count" data-testid="phone-photo-count">
            {view.photos.length} {view.photos.length === 1 ? 'photograph' : 'photographs'} taken
          </p>
          <button
            type="button"
            className="button button--accent phone__shutter"
            data-testid="phone-shutter"
            onClick={() => pressAction('capturePhoto')}
          >
            Take photo
          </button>
          {view.message !== null && (
            <p className="phone__message" role="status" data-testid="phone-message">
              {view.message}
            </p>
          )}
        </div>
      ) : (
        <div className="phone__body phone__body--journal" data-testid="phone-journal">
          {view.journal.length === 0 ? (
            <p className="phone__status" data-testid="journal-empty">
              No records yet. Photograph evidence with the camera to record it.
            </p>
          ) : (
            <ul className="journal">
              {view.journal.map((entry) => (
                <li key={entry.id} className="journal__entry" data-testid="journal-entry">
                  <p className="journal__title">{entry.title}</p>
                  <p className="journal__meta">
                    {entry.kind} · {entry.source}
                  </p>
                  <p className="journal__label">Observation</p>
                  <p className="journal__text">{entry.observation}</p>
                  {entry.interpretation !== null && (
                    <>
                      <p className="journal__label">
                        Interpretation{entry.confidence ? ` · confidence: ${entry.confidence}` : ''}{' '}
                        · not proof
                      </p>
                      <p className="journal__text">{entry.interpretation}</p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}
