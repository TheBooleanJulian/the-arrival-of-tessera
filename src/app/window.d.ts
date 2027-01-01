export {};

declare global {
  interface Window {
    /** Set by the TBJ splash script in index.html. Resolves when the splash is gone. Never rejects. */
    splashDone?: Promise<void>;
  }
}
