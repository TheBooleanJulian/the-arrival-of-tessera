import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ActionId } from '@/data/schemas/input';
import { stickVector } from '@/engine/input/touchStick';
import { isTouchPrimary } from './isTouchPrimary';

/** Radius of the stick's travel, in CSS pixels. Deflection is measured against this. */
const STICK_RADIUS_PX = 56;

interface TouchControlsProps {
  /** Receives the stick vector in the unit circle. (0, 0) means released. */
  onStick: (x: number, y: number) => void;
  /** Receives the run hold state. */
  onRun: (running: boolean) => void;
  /** One-shot action buttons (interact, photograph, phone). */
  onPress: (action: ActionId) => void;
  /** Opens the shell's pause menu. */
  onPause: () => void;
  /** True while a conversation or the phone is open: movement controls step aside, pause stays. */
  blocked?: boolean;
}

/**
 * On-screen controls for touch devices: a virtual stick, a Run hold, one-shot buttons for the
 * mechanics and a pause button. It reports to the engine and holds no gameplay logic. Renders
 * nothing on pointer devices such as desktops.
 */
export function TouchControls({
  onStick,
  onRun,
  onPress,
  onPause,
  blocked = false,
}: TouchControlsProps) {
  const [enabled] = useState(isTouchPrimary);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [running, setRunning] = useState(false);
  const baseRef = useRef<HTMLDivElement>(null);
  const stickPointer = useRef<number | null>(null);

  if (!enabled) return null;

  const moveStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const vector = stickVector(
      event.clientX - (rect.left + rect.width / 2),
      event.clientY - (rect.top + rect.height / 2),
      STICK_RADIUS_PX,
    );
    setKnob(vector);
    onStick(vector.x, vector.y);
  };

  const onStickDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointer.current !== null) return;
    stickPointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveStick(event);
  };

  const onStickMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== stickPointer.current) return;
    moveStick(event);
  };

  const releaseStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== stickPointer.current) return;
    stickPointer.current = null;
    setKnob({ x: 0, y: 0 });
    onStick(0, 0);
  };

  const setRun = (next: boolean) => {
    setRunning(next);
    onRun(next);
  };

  return (
    <div
      className={`touch-controls${blocked ? ' touch-controls--blocked' : ''}`}
      role="group"
      aria-label="Touch controls"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        ref={baseRef}
        className="touch-stick"
        data-testid="touch-stick"
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={releaseStick}
        onPointerCancel={releaseStick}
        onLostPointerCapture={releaseStick}
      >
        <div
          className="touch-stick__knob"
          style={{
            transform: `translate(${knob.x * STICK_RADIUS_PX}px, ${-knob.y * STICK_RADIUS_PX}px)`,
          }}
        />
      </div>

      <div className="touch-actions">
        <button
          type="button"
          className="touch-action"
          data-testid="touch-interact"
          onClick={() => onPress('interact')}
        >
          Use
        </button>
        <button
          type="button"
          className="touch-action"
          data-testid="touch-photo"
          onClick={() => onPress('capturePhoto')}
        >
          Photo
        </button>
        <button
          type="button"
          className="touch-action"
          data-testid="touch-phone"
          onClick={() => onPress('openPhone')}
        >
          Phone
        </button>
      </div>

      <button
        type="button"
        className="touch-run"
        data-testid="touch-run"
        aria-pressed={running}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setRun(true);
        }}
        onPointerUp={() => setRun(false)}
        onPointerCancel={() => setRun(false)}
        onLostPointerCapture={() => setRun(false)}
      >
        Run
      </button>

      <button
        type="button"
        className="touch-action touch-pause"
        data-testid="touch-pause"
        aria-label="Pause"
        onClick={onPause}
      >
        Pause
      </button>
    </div>
  );
}
