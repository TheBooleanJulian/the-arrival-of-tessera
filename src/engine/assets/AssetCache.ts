interface CacheEntry {
  readonly controller: AbortController;
  promise: Promise<unknown>;
  resolved: { value: unknown; dispose: ((value: unknown) => void) | undefined } | null;
}

/**
 * Loads each asset key once and shares the result. `clear` cancels loads in progress and disposes
 * finished assets, so a district or scene that unloads frees its memory.
 */
export class AssetCache {
  private readonly entries = new Map<string, CacheEntry>();

  load<T>(
    key: string,
    loader: (signal: AbortSignal) => Promise<T>,
    dispose?: (asset: T) => void,
  ): Promise<T> {
    const existing = this.entries.get(key);
    if (existing) return existing.promise as Promise<T>;

    const controller = new AbortController();
    const disposer = dispose ? (value: unknown) => dispose(value as T) : undefined;
    const entry: CacheEntry = { controller, promise: Promise.resolve(), resolved: null };

    entry.promise = loader(controller.signal).then(
      (value) => {
        if (controller.signal.aborted) {
          disposer?.(value);
          throw new DOMException(`Asset load cancelled: ${key}`, 'AbortError');
        }
        entry.resolved = { value, dispose: disposer };
        return value;
      },
      (error: unknown) => {
        if (this.entries.get(key) === entry) this.entries.delete(key);
        throw error;
      },
    );
    // Callers may not await a load that is later cancelled. Handling it here avoids unhandled rejections.
    entry.promise.catch(() => undefined);

    this.entries.set(key, entry);
    return entry.promise as Promise<T>;
  }

  has(key: string): boolean {
    return this.entries.has(key);
  }

  clear(): void {
    for (const entry of this.entries.values()) {
      entry.controller.abort();
      if (entry.resolved) {
        entry.resolved.dispose?.(entry.resolved.value);
      }
    }
    this.entries.clear();
  }
}
