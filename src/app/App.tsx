import { useEffect, useRef, useState } from 'react';
import { DevHud } from '@/ui/hud/DevHud';
import { Footer } from '@/ui/hud/Footer';
import { TouchControls } from '@/ui/touch/TouchControls';
import type { MissionJournalEntry } from '@/narrative/missions/missionJournal';
import { Game } from './Game';
import { useDebugStore } from './debugStore';

type BootState = { phase: 'booting' } | { phase: 'ready' } | { phase: 'error'; message: string };

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [boot, setBoot] = useState<BootState>({ phase: 'booting' });
  const [splashDone, setSplashDone] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<string | null>(null);
  const [missions, setMissions] = useState<MissionJournalEntry[]>([]);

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
      onStats: (stats) => useDebugStore.getState().setStats(stats),
      onPrompt: setPrompt,
      onDialogue: setDialogue,
      onMissionJournal: setMissions,
      onNotice: setNotice,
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
        setBoot({
          phase: 'error',
          message: error instanceof Error ? error.message : String(error),
        });
      });
    return () => {
      controller.abort();
      gameRef.current?.dispose();
      gameRef.current = null;
      useDebugStore.getState().setStats(null);
    };
  }, []);

  useEffect(() => {
    if (boot.phase === 'ready' && splashDone) gameRef.current?.enableInput();
  }, [boot.phase, splashDone]);

  return (
    <div className="app">
      <div className="stage" ref={stageRef}>
        <canvas
          ref={canvasRef}
          className="stage__canvas"
          aria-label="The Arrival of Tessera — Eastbank greybox"
        />
        {boot.phase === 'error' && (
          <div className="error-panel" role="alert">
            <h1 className="error-panel__title">Could not start the game</h1>
            <p>{boot.message}</p>
            <p>Check that this browser supports WebGL 2, then reload the page.</p>
          </div>
        )}
        {boot.phase === 'ready' && splashDone && (
          <>
            <section className="mission-panel" aria-label="Mission objectives">
              <p className="mission-panel__eyebrow">THE ARRIVAL OF TESSERA · PROLOGUE</p>
              <h1>Proof of Change</h1>
              <p className="mission-panel__description">
                Document the places and details that may disappear as Eastbank changes.
              </p>
              {missions
                .filter((mission) => mission.status === 'active' || mission.status === 'completed')
                .map((mission) => (
                  <ul className="mission-objectives" key={mission.id}>
                    {mission.objectives
                      .filter((objective) => objective.required)
                      .map((objective) => (
                        <li className={objective.completed ? 'is-complete' : ''} key={objective.id}>
                          <span aria-hidden="true">{objective.completed ? '✓' : '○'}</span>
                          {objective.text}
                        </li>
                      ))}
                  </ul>
                ))}
              <p className="mission-panel__hint">Move · Interact · Run · Drag to look · Zoom</p>
            </section>
            {dialogue && (
              <div className="dialogue-panel" role="status">
                {dialogue}
              </div>
            )}
            {prompt && (
              <div className="interaction-prompt" role="status">
                {prompt}
              </div>
            )}
            {notice && (
              <div className="game-notice" role="status">
                {notice}
              </div>
            )}
            <DevHud />
            <TouchControls
              onStick={(x, y) => gameRef.current?.setTouchStick(x, y)}
              onRun={(running) => gameRef.current?.setTouchRun(running)}
              onInteract={(interacting) => gameRef.current?.setTouchInteract(interacting)}
            />
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}
