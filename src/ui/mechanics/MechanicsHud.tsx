import { useSessionStore } from '@/app/sessionStore';
import { PhonePanel } from '@/ui/camera/PhonePanel';
import { DialogueBox } from '@/ui/dialogue/DialogueBox';

/** In-play overlays for interaction prompts, feedback, dialogue and the phone. */
export function MechanicsHud() {
  const view = useSessionStore((state) => state.mechanics);
  if (!view) return null;

  return (
    <>
      {view.phone === 'camera' && (
        <div className="camera-frame" aria-hidden="true" data-testid="camera-frame">
          <span className="camera-frame__corner camera-frame__corner--tl" />
          <span className="camera-frame__corner camera-frame__corner--tr" />
          <span className="camera-frame__corner camera-frame__corner--bl" />
          <span className="camera-frame__corner camera-frame__corner--br" />
          <span className="camera-frame__reticle" />
        </div>
      )}
      {view.phone !== 'closed' && <PhonePanel view={view} />}
      {view.dialogue !== null && <DialogueBox view={view.dialogue} />}
      {view.prompt !== null && view.phone === 'closed' && view.dialogue === null && (
        <p className="prompt" data-testid="interaction-prompt">
          {view.prompt}
        </p>
      )}
      {view.message !== null && view.phone !== 'camera' && view.dialogue === null && (
        <p className="toast-line" role="status" data-testid="mechanics-message">
          {view.message}
        </p>
      )}
    </>
  );
}
