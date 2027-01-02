import { useEffect, useRef, useState } from 'react';
import type { Presentation } from '@/data/schemas/character';
import { cancelPresentation, startNewGame } from '@/app/sessionController';

const OPTIONS: { value: Presentation; label: string; note: string }[] = [
  { value: 'female', label: 'Female', note: 'Joey Tan is portrayed as a woman.' },
  { value: 'male', label: 'Male', note: 'Joey Tan is portrayed as a man.' },
];

/**
 * Asked once per new game, before play starts. Both presentations are the same person with the same
 * story; the choice only changes how Joey is portrayed.
 */
export function PresentationPicker() {
  const [chosen, setChosen] = useState<Presentation | null>(null);
  const firstRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  // Escape goes back, but only until a choice is made: by then the new game is being created.
  useEffect(() => {
    if (chosen !== null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      cancelPresentation();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chosen]);

  const choose = (value: Presentation) => {
    if (chosen !== null) return;
    setChosen(value);
    startNewGame(value);
  };

  return (
    <div className="modal" role="presentation">
      <div
        className="modal__panel presentation"
        role="dialog"
        aria-modal="true"
        aria-labelledby="presentation-title"
        data-testid="presentation-picker"
      >
        <p className="modal__eyebrow">New game</p>
        <h2 className="modal__title" id="presentation-title">
          Choose Joey&rsquo;s presentation
        </h2>
        <p className="modal__text">
          Joey Tan is the same person, with the same story and choices, whichever you pick.
        </p>
        <div className="presentation__options">
          {OPTIONS.map((option, index) => (
            <button
              key={option.value}
              ref={index === 0 ? firstRef : undefined}
              type="button"
              className="button button--accent presentation__option"
              data-testid={`presentation-${option.value}`}
              disabled={chosen !== null}
              onClick={() => choose(option.value)}
            >
              <span className="presentation__label">{option.label}</span>
              <span className="presentation__note">{option.note}</span>
            </button>
          ))}
        </div>
        <div className="modal__actions">
          <button
            type="button"
            className="button"
            data-testid="presentation-cancel"
            disabled={chosen !== null}
            onClick={cancelPresentation}
          >
            Back
          </button>
        </div>
        <p className="ui-credit">Built by TheBooleanJulian</p>
      </div>
    </div>
  );
}
