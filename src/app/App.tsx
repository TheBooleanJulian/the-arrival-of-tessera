import { useEffect, useRef } from 'react';
import {
  pauseGame,
  pressAction,
  setTouchRun,
  setTouchStick,
  startApp,
  stopApp,
} from '@/app/sessionController';
import { useSessionStore } from '@/app/sessionStore';
import { useDebugStore } from '@/app/debugStore';
import { DevHud } from '@/ui/hud/DevHud';
import { Footer } from '@/ui/hud/Footer';
import { Notice } from '@/ui/hud/Notice';
import { MechanicsHud } from '@/ui/mechanics/MechanicsHud';
import { MenuBackdrop } from '@/ui/menu/MenuBackdrop';
import { PresentationPicker } from '@/ui/menu/PresentationPicker';
import { QuitDialog } from '@/ui/menu/QuitDialog';
import { SlotPanel } from '@/ui/menu/SlotPanel';
import { TouchControls } from '@/ui/touch/TouchControls';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const phase = useSessionStore((state) => state.phase);
  const bootError = useSessionStore((state) => state.bootError);
  const showDevHud = useSessionStore((state) => state.showDevHud);
  const mechanics = useSessionStore((state) => state.mechanics);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const controller = new AbortController();
    void startApp({
      canvas,
      container: stage,
      signal: controller.signal,
      onStats: (stats) => {
        useDebugStore.getState().setStats(stats);
      },
    });

    return () => {
      controller.abort();
      stopApp();
      useDebugStore.getState().setStats(null);
    };
  }, []);

  const playing = phase === 'playing';
  const menuLike = phase === 'menu' || phase === 'presenting';

  return (
    <div className={`app${menuLike ? ' app--menu' : ''}`}>
      {menuLike && <MenuBackdrop />}
      <div className="stage" ref={stageRef}>
        <canvas ref={canvasRef} className="stage__canvas" aria-label="Game view" />
        {bootError !== null && (
          <div className="error-panel" role="alert" data-testid="boot-error">
            <h1 className="error-panel__title">Could not start the game</h1>
            <p>{bootError}</p>
            <p>Check that this browser supports WebGL 2, then reload the page.</p>
          </div>
        )}
        {playing && showDevHud && <DevHud />}
        {playing && <MechanicsHud />}
        {playing && (
          <TouchControls
            onStick={setTouchStick}
            onRun={setTouchRun}
            onPress={pressAction}
            onPause={pauseGame}
            blocked={mechanics !== null && mechanics.blocksMovement}
          />
        )}
      </div>
      {playing && <Footer />}
      {phase === 'presenting' && <PresentationPicker />}
      <SlotPanel />
      <QuitDialog />
      <Notice />
    </div>
  );
}
