/**
 * Owns cleanup callbacks for a runtime, scene or feature scope.
 *
 * Resources are disposed in reverse registration order. Disposal is idempotent.
 * Adding a cleanup after disposal executes it immediately, preventing late async
 * resource creation from leaking after its owner has been torn down.
 */
export class DisposalScope {
  private cleanups: Array<() => void> = [];
  private disposed = false;

  get isDisposed(): boolean {
    return this.disposed;
  }

  /**
   * Register cleanup and receive an unregister function.
   * If the scope has already been disposed, cleanup runs immediately.
   */
  add(cleanup: () => void): () => void {
    if (this.disposed) {
      cleanup();
      return () => undefined;
    }

    this.cleanups.push(cleanup);
    let registered = true;

    return () => {
      if (!registered) return;
      registered = false;
      const index = this.cleanups.indexOf(cleanup);
      if (index >= 0) this.cleanups.splice(index, 1);
    };
  }

  /** Register an object's dispose method with this scope. */
  own<T extends { dispose: () => void }>(resource: T): T {
    this.add(() => resource.dispose());
    return resource;
  }

  /** Run all registered cleanups once, in reverse registration order. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    const callbacks = this.cleanups.splice(0).reverse();
    const errors: unknown[] = [];

    for (const cleanup of callbacks) {
      try {
        cleanup();
      } catch (error) {
        errors.push(error);
      }
    }

    if (errors.length > 0) {
      throw new AggregateError(errors, 'One or more resources failed to dispose');
    }
  }
}
