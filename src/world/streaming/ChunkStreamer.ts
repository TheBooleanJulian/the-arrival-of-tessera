import type { WorldChunk } from '@/data/schemas/worldSpace';

export interface ChunkHandle {
  readonly id: string;
  unload(): void;
}
export type ChunkLoader = (chunk: WorldChunk, signal: AbortSignal) => Promise<ChunkHandle>;
interface PendingChunk {
  controller: AbortController;
  promise: Promise<ChunkHandle>;
}

/** Bounded asynchronous chunk lifecycle with cancellation and stale-load disposal. */
export class ChunkStreamer {
  private readonly loaded = new Map<string, ChunkHandle>();
  private readonly pending = new Map<string, PendingChunk>();

  constructor(
    private readonly chunks: readonly WorldChunk[],
    private readonly loadChunk: ChunkLoader,
  ) {
    const ids = new Set<string>();
    for (const chunk of chunks) {
      if (ids.has(chunk.id)) throw new Error('Duplicate world chunk id: ' + chunk.id);
      ids.add(chunk.id);
    }
  }

  get loadedIds(): readonly string[] {
    return [...this.loaded.keys()];
  }

  async setActive(activeIds: readonly string[]): Promise<void> {
    const wanted = new Set(activeIds);
    const byId = new Map(this.chunks.map((chunk) => [chunk.id, chunk]));
    for (const id of wanted) if (!byId.has(id)) throw new Error('Unknown world chunk: ' + id);

    for (const [id, pending] of this.pending) {
      if (!wanted.has(id)) {
        pending.controller.abort();
        this.pending.delete(id);
      }
    }
    for (const [id, handle] of this.loaded) {
      if (!wanted.has(id)) {
        handle.unload();
        this.loaded.delete(id);
      }
    }

    await Promise.all(
      [...wanted]
        .filter((id) => !this.loaded.has(id))
        .map(async (id) => {
          const existing = this.pending.get(id);
          if (existing) {
            await existing.promise;
            return;
          }
          const controller = new AbortController();
          const pending: PendingChunk = {
            controller,
            promise: this.loadChunk(byId.get(id)!, controller.signal),
          };
          this.pending.set(id, pending);
          try {
            const handle = await pending.promise;
            if (controller.signal.aborted || this.pending.get(id) !== pending || !wanted.has(id))
              handle.unload();
            else this.loaded.set(id, handle);
          } finally {
            if (this.pending.get(id) === pending) this.pending.delete(id);
          }
        }),
    );
  }

  unloadAll(): void {
    for (const pending of this.pending.values()) pending.controller.abort();
    this.pending.clear();
    for (const handle of this.loaded.values()) handle.unload();
    this.loaded.clear();
  }
}
