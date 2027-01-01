import { useEffect, useRef, useState } from 'react';
import { DevHud } from '@/ui/hud/DevHud';
import { Footer } from '@/ui/hud/Footer';
import { TouchControls } from '@/ui/touch/TouchControls';
import { Game } from './Game';
import { useDebugStore } from './debugStore';

type BootState = { phase: 'booting' } | { phase: 'ready' } | { phase: 'error'; message: string };

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [boot, setBoot] = useState<BootState>({ phase: 'booting' });
  const [splashDone, setSplashDone] = useState(false);

  // The TBJ splash is the first thing on screen. The game loads behind it. A failed splash must not
  // block play, so both outcomes count as done.
  useEffect(() => {
    let active = true;
    const finish = () => {
      if (active) setSplashDone(true);
    };
    Promise.resolve(window.splashDone).then(finish, finish);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const controller = new AbortController();
    Game.create({
      canvas,
      container: stage,
      signal: controller.signal,
      onStats: (stats) => {
        useDebugStore.getState().setStats(stats);
      },
    })
      .then((game) => {
        if (controller.signal.aborted) {
          game.dispose();
          return;
        }
        gameRef.current = game;
        game.start();
        setBoot({ phase: 'ready' });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : String(error);
        setBoot({ phase: 'error', message });
      });

    return () => {
      controller.abort();
      gameRef.current?.dispose();
      gameRef.current = null;
      useDebugStore.getState().setStats(null);
    };
  }, []);

  // Input stays off until the splash is gone, so keys and drags during the splash do nothing.
  useEffect(() => {
    if (boot.phase === 'ready' && splashDone) {
      gameRef.current?.enableInput();
    }
  }, [boot.phase, splashDone]);

  return (
    <div className="app">
      <div className="stage" ref={stageRef}>
        <canvas ref={canvasRef} className="stage__canvas" aria-label="Game view" />
        {boot.phase === 'error' && (
          <div className="error-panel" role="alert">
            <h1 className="error-panel__title">Could not start the game</h1>
            <p>{boot.message}</p>
            <p>Check that this browser supports WebGL 2, then reload the page.</p>
          </div>
        )}
        {boot.phase === 'ready' && splashDone && <DevHud />}
        {boot.phase === 'ready' && splashDone && (
          <TouchControls
            onStick={(x, y) => gameRef.current?.setTouchStick(x, y)}
            onRun={(running) => gameRef.current?.setTouchRun(running)}
          />
        )}
      </div>
      <Footer />
    </div>
  );
}
