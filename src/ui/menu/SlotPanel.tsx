import { useEffect, useState } from 'react';
import {
  closeSlotPanel,
  deleteSlot,
  describeSave,
  loadFromSlot,
  saveCurrentToSlot,
  slotLabel,
} from '@/app/sessionController';
import { useSessionStore, type SlotPanelState } from '@/app/sessionStore';
import type { SlotListing } from '@/systems/save/saveService';
import type { SaveSlotId } from '@/systems/save/saveSchema';

interface PendingConfirm {
  readonly panel: SlotPanelState;
  readonly slotId: SaveSlotId;
}

/**
 * The game's own load/save panel, separate from the shell's saves. Game saves live in IndexedDB
 * (three manual slots and the autosave), so this panel lists exactly those.
 */
export function SlotPanel() {
  const panel = useSessionStore((state) => state.slotPanel);
  const saveAvailable = useSessionStore((state) => state.saveAvailable);
  const saveUnavailableReason = useSessionStore((state) => state.saveUnavailableReason);
  // Tied to the panel object, so closing or reopening the panel clears any pending confirmation.
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    if (!panel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (!panel.busy) closeSlotPanel();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [panel]);

  if (!panel) return null;

  const { mode, slots, busy, error } = panel;
  const pendingConfirm = pending !== null && pending.panel === panel ? pending.slotId : null;
  const visibleSlots = mode === 'save' ? slots.filter((slot) => slot.slotId !== 'autosave') : slots;
  const heading = mode === 'load' ? 'Load Game' : 'Save Game';

  return (
    <div className="modal" role="presentation">
      <div
        className="modal__panel slots"
        role="dialog"
        aria-modal="true"
        aria-labelledby="slots-title"
        data-testid="slot-panel"
        data-mode={mode}
      >
        <header className="slots__header">
          <div>
            <p className="modal__eyebrow">{busy ? 'Working…' : 'Local saves on this device'}</p>
            <h2 className="modal__title" id="slots-title">
              {heading}
            </h2>
          </div>
          <button
            type="button"
            className="button"
            data-testid="slot-panel-close"
            disabled={busy}
            onClick={() => closeSlotPanel()}
          >
            {mode === 'load' ? 'Back' : 'Cancel'}
          </button>
        </header>

        {!saveAvailable && (
          <p className="slots__error" role="alert">
            {saveUnavailableReason ?? 'Local saves are unavailable in this browser.'}
          </p>
        )}
        {error !== null && (
          <p className="slots__error" role="alert" data-testid="slot-panel-error">
            {error}
          </p>
        )}

        <ul className="slots__list">
          {visibleSlots.map((slot) => (
            <SlotRow
              key={slot.slotId}
              slot={slot}
              mode={mode}
              busy={busy}
              confirming={pendingConfirm === slot.slotId}
              onAskConfirm={() => setPending({ panel, slotId: slot.slotId })}
              onCancelConfirm={() => setPending(null)}
            />
          ))}
        </ul>
        {mode === 'save' && (
          <p className="modal__text">
            The autosave slot is written automatically when you leave the game.
          </p>
        )}
        <p className="ui-credit">Built by TheBooleanJulian</p>
      </div>
    </div>
  );
}

interface SlotRowProps {
  slot: SlotListing;
  mode: 'load' | 'save';
  busy: boolean;
  confirming: boolean;
  onAskConfirm: () => void;
  onCancelConfirm: () => void;
}

function SlotRow({ slot, mode, busy, confirming, onAskConfirm, onCancelConfirm }: SlotRowProps) {
  const { slotId, save, error } = slot;
  const label = slotLabel(slotId);
  const empty = save === null && error === null;

  return (
    <li className="slots__row" data-testid={`slot-row-${slotId}`}>
      <div className="slots__info">
        <p className="slots__name">{label}</p>
        {save && (
          <>
            <p className="slots__meta">{describeSave(save)}</p>
            <p className="slots__meta">
              Joey Tan · {save.player.presentation === 'female' ? 'Female' : 'Male'} presentation
            </p>
          </>
        )}
        {empty && <p className="slots__meta">Empty</p>}
        {error !== null && (
          <p className="slots__meta slots__meta--error">This save could not be read: {error}</p>
        )}
      </div>
      <div className="slots__actions">
        {mode === 'load' && save !== null && (
          <button
            type="button"
            className="button button--accent"
            data-testid={`slot-load-${slotId}`}
            disabled={busy}
            onClick={() => void loadFromSlot(slotId)}
          >
            Load
          </button>
        )}
        {mode === 'save' && empty && (
          <button
            type="button"
            className="button button--accent"
            data-testid={`slot-save-${slotId}`}
            disabled={busy}
            onClick={() => void saveCurrentToSlot(slotId)}
          >
            Save here
          </button>
        )}
        {mode === 'save' && save !== null && !confirming && (
          <button
            type="button"
            className="button"
            data-testid={`slot-replace-${slotId}`}
            disabled={busy}
            onClick={onAskConfirm}
          >
            Replace
          </button>
        )}
        {mode === 'save' && save !== null && confirming && (
          <>
            <button
              type="button"
              className="button button--danger"
              data-testid={`slot-confirm-${slotId}`}
              disabled={busy}
              onClick={() => void saveCurrentToSlot(slotId)}
            >
              Replace {label}
            </button>
            <button type="button" className="button" disabled={busy} onClick={onCancelConfirm}>
              Keep
            </button>
          </>
        )}
        {mode === 'load' && (save !== null || error !== null) && !confirming && (
          <button
            type="button"
            className="button"
            data-testid={`slot-delete-${slotId}`}
            disabled={busy}
            onClick={onAskConfirm}
          >
            Delete
          </button>
        )}
        {mode === 'load' && confirming && (
          <>
            <button
              type="button"
              className="button button--danger"
              data-testid={`slot-delete-confirm-${slotId}`}
              disabled={busy}
              onClick={() => {
                onCancelConfirm();
                void deleteSlot(slotId);
              }}
            >
              Delete {label}
            </button>
            <button type="button" className="button" disabled={busy} onClick={onCancelConfirm}>
              Keep
            </button>
          </>
        )}
      </div>
    </li>
  );
}
