import { useState } from 'react';
import { useDebugStore } from '@/app/debugStore';
import type { RuntimeStats } from '@/app/runtimeStats';
import { isTouchPrimary } from '@/ui/touch/isTouchPrimary';

function formatVector(position: RuntimeStats['playerPosition']): string {
  if (!position) return 'n/a';
  return `${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)}`;
}

function formatYesNo(value: boolean | null): string {
  if (value === null) return 'n/a';
  return value ? 'yes' : 'no';
}

interface RowProps {
  label: string;
  value: string;
  testId: string;
}

function Row({ label, value, testId }: RowProps) {
  return (
    <>
      <dt className="hud__term">{label}</dt>
      <dd className="hud__value" data-testid={testId}>
        {value}
      </dd>
    </>
  );
}

/** Development runtime panel. It is not part of the game's player-facing UI. */
export function DevHud() {
  const stats = useDebugStore((state) => state.stats);
  const [touch] = useState(isTouchPrimary);
  if (!stats) return null;

  return (
    <section className="hud" aria-label="Development information" data-testid="dev-hud">
      <p className="hud__label">Dev build</p>
      <h1 className="hud__title">Technical test scene</h1>
      <p className="hud__note">Placeholder environment. Not the Eastbank slice.</p>
      <dl className="hud__stats">
        <Row label="Frame rate" value={`${stats.fps.toFixed(0)} fps`} testId="hud-fps" />
        <Row label="Frame time" value={`${stats.frameMs.toFixed(1)} ms`} testId="hud-frame-ms" />
        <Row
          label="Simulation"
          value={`${stats.fixedStepsPerSecond.toFixed(0)} steps/s`}
          testId="hud-steps"
        />
        <Row label="Draw calls" value={String(stats.drawCalls)} testId="hud-draw-calls" />
        <Row label="Triangles" value={String(stats.triangles)} testId="hud-triangles" />
        <Row
          label="Geometries / textures"
          value={`${stats.geometries} / ${stats.textures}`}
          testId="hud-resources"
        />
        <Row label="Player (m)" value={formatVector(stats.playerPosition)} testId="hud-position" />
        <Row label="Grounded" value={formatYesNo(stats.grounded)} testId="hud-grounded" />
        <Row
          label="Camera"
          value={
            stats.cameraYawDeg === null
              ? 'n/a'
              : `yaw ${stats.cameraYawDeg.toFixed(0)}° · pitch ${(stats.cameraPitchDeg ?? 0).toFixed(0)}° · ${(stats.cameraDistance ?? 0).toFixed(1)} m`
          }
          testId="hud-camera"
        />
      </dl>
      <p className="hud__controls">
        {touch
          ? 'Left stick move · Run to sprint · Drag to look · Pinch to zoom'
          : 'W A S D move · Shift run · Arrow keys or drag to look · Wheel to zoom'}
      </p>
    </section>
  );
}
