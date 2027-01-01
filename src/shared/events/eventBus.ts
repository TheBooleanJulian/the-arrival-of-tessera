export type EventListener<Payload> = (payload: Payload) => void;

export interface EventBus<Events extends Record<string, unknown>> {
  /** Subscribes to an event. Returns a function that removes the subscription. */
  on<Type extends keyof Events & string>(
    type: Type,
    listener: EventListener<Events[Type]>,
  ): () => void;
  emit<Type extends keyof Events & string>(type: Type, payload: Events[Type]): void;
  /** Removes every subscription. Used when the game is disposed. */
  clear(): void;
}

/**
 * A small typed publish/subscribe bus. A listener that throws is reported and does not stop the
 * other listeners from running.
 */
export function createEventBus<Events extends Record<string, unknown>>(): EventBus<Events> {
  const listeners = new Map<string, Set<(payload: unknown) => void>>();

  return {
    on(type, listener) {
      const wrapped = (payload: unknown): void => {
        listener(payload as Events[typeof type]);
      };
      const set = listeners.get(type) ?? new Set<(payload: unknown) => void>();
      set.add(wrapped);
      listeners.set(type, set);
      return () => {
        set.delete(wrapped);
      };
    },
    emit(type, payload) {
      const set = listeners.get(type);
      if (!set) return;
      for (const listener of [...set]) {
        try {
          listener(payload);
        } catch (error) {
          console.error(`Listener for "${type}" failed`, error);
        }
      }
    },
    clear() {
      listeners.clear();
    },
  };
}
