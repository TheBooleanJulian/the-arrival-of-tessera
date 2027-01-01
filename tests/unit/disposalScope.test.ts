import { describe, expect, it, vi } from 'vitest';
import { DisposalScope } from '@/shared/lifecycle/DisposalScope';

describe('DisposalScope', () => {
  it('disposes resources in reverse registration order', () => {
    const scope = new DisposalScope();
    const order: number[] = [];
    scope.add(() => order.push(1));
    scope.add(() => order.push(2));
    scope.add(() => order.push(3));

    scope.dispose();

    expect(order).toEqual([3, 2, 1]);
    expect(scope.isDisposed).toBe(true);
  });

  it('is idempotent', () => {
    const scope = new DisposalScope();
    const cleanup = vi.fn();
    scope.add(cleanup);

    scope.dispose();
    scope.dispose();

    expect(cleanup).toHaveBeenCalledOnce();
  });

  it('runs late cleanup immediately after disposal', () => {
    const scope = new DisposalScope();
    const cleanup = vi.fn();
    scope.dispose();

    const unregister = scope.add(cleanup);
    unregister();

    expect(cleanup).toHaveBeenCalledOnce();
  });

  it('allows a cleanup to be unregistered before disposal', () => {
    const scope = new DisposalScope();
    const cleanup = vi.fn();
    const unregister = scope.add(cleanup);
    unregister();
    scope.dispose();

    expect(cleanup).not.toHaveBeenCalled();
  });

  it('continues disposing after a cleanup throws and reports aggregate errors', () => {
    const scope = new DisposalScope();
    const laterCleanup = vi.fn();
    scope.add(laterCleanup);
    scope.add(() => {
      throw new Error('cleanup failed');
    });

    expect(() => scope.dispose()).toThrow(AggregateError);
    expect(laterCleanup).toHaveBeenCalledOnce();
    expect(scope.isDisposed).toBe(true);
  });

  it('owns disposable resources and returns the original resource', () => {
    const scope = new DisposalScope();
    const dispose = vi.fn();
    const resource = { dispose };

    expect(scope.own(resource)).toBe(resource);
    scope.dispose();

    expect(dispose).toHaveBeenCalledOnce();
  });
});
