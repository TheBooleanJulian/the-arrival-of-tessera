import { useEffect, useRef } from 'react';
import { chooseDialogueReply, continueDialogue } from '@/app/sessionController';
import { CHARACTERS } from '@/data/content/characters';
import type { DialogueView } from '@/narrative/dialogue/dialogueRunner';

function speakerName(speaker: string | null): string | null {
  if (!speaker) return null;
  return CHARACTERS.find((character) => character.id === speaker)?.name ?? speaker;
}

/**
 * Conversation overlay. It only draws the view published by the mechanics; replies and advancing
 * go through the controller. Options are buttons, so they work with mouse, touch and keyboard.
 */
export function DialogueBox({ view }: { view: DialogueView }) {
  /** The first reply, or Continue when the line has no replies. */
  const nextActionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    nextActionRef.current?.focus({ preventScroll: true });
  }, [view.nodeId]);

  const name = speakerName(view.speaker);

  return (
    <section className="dialogue" data-testid="dialogue-box" role="group" aria-label="Conversation">
      {name !== null && <p className="dialogue__speaker">{name}</p>}
      <p className="dialogue__text">{view.text}</p>
      {view.options.length > 0 ? (
        <div className="dialogue__options">
          {view.options.map((option, index) => (
            <button
              key={option.id}
              ref={index === 0 ? nextActionRef : undefined}
              type="button"
              className="button dialogue__option"
              data-testid={`dialogue-option-${option.id}`}
              onClick={() => chooseDialogueReply(option.id)}
            >
              {option.text}
            </button>
          ))}
        </div>
      ) : view.canAdvance ? (
        <div className="dialogue__actions">
          <button
            ref={nextActionRef}
            type="button"
            className="button button--accent"
            data-testid="dialogue-continue"
            onClick={() => continueDialogue()}
          >
            Continue
          </button>
        </div>
      ) : null}
    </section>
  );
}
