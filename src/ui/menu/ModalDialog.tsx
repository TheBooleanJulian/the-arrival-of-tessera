import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

interface ModalDialogProps {
  /** Id of the heading that names the dialog. */
  labelledBy: string;
  /** Extra class for the panel. */
  className?: string;
  testId: string;
  mode?: string;
  /** While true, Escape and the back gesture do nothing. */
  busy: boolean;
  onCancel: () => void;
  children: ReactNode;
}

/**
 * A native modal dialog, open for as long as it is mounted. The browser keeps focus out of the page
 * behind it and gives focus back when it closes. The shell also sees it as an open dialog, so Escape
 * cannot open the pause menu behind it.
 */
export function ModalDialog({
  labelledBy,
  className = '',
  testId,
  mode,
  busy,
  onCancel,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // A layout effect, so that it closes before React removes it. That is what restores focus.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    panelRef.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  // Buttons come and go or become disabled, which drops focus to the page. Take it back.
  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body) panelRef.current?.focus({ preventScroll: true });
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (!busy) onCancel();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [busy, onCancel]);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        // The Android back gesture arrives here without a key press.
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClose={() => {
        // The browser may close a dialog without asking a second time. Follow it, unless busy.
        const dialog = dialogRef.current;
        if (!dialog || dialog.open) return;
        if (busy) dialog.showModal();
        else onCancel();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`modal__panel ${className}`}
        data-testid={testId}
        data-mode={mode}
      >
        {children}
      </div>
    </dialog>
  );
}
