import { describe, expect, it, vi } from 'vitest';
import { DistrictWorldSchema, type WorldChunk } from '@/data/schemas/worldSpace';
import { DISTRICT_WORLDS } from '@/data/content/districtWorlds';
import { ChunkStreamer } from '@/world/streaming/ChunkStreamer';

const chunk = (id: string): WorldChunk => ({
  id,
  districtId: 'eastbank',
  label: id,
  origin: [0, 0, 0],
  bounds: [20, 10, 20],
  assetKeys: [],
  neighbours: [],
});

describe('district world definitions', () => {
  it('defines one validated starter space for every canonical district', () => {
    expect(DISTRICT_WORLDS.map((district) => district.id)).toEqual([
      'eastbank',
      'meridian-central',
      'foundry',
      'northpoint',
      'old-harbour',
    ]);
  });
  it('rejects chunks that reference an unknown neighbour', () => {
    expect(() =>
      DistrictWorldSchema.parse({
        id: 'eastbank',
        displayName: 'Eastbank',
        description: 'Neighbourhood',
        visualKit: 'residential',
        chunks: [{ ...chunk('block-a'), neighbours: ['missing-block'] }],
      }),
    ).toThrow();
  });
});

describe('ChunkStreamer', () => {
  it('loads requested chunks and unloads chunks outside the active set', async () => {
    const unloadA = vi.fn();
    const unloadB = vi.fn();
    const streamer = new ChunkStreamer([chunk('block-a'), chunk('block-b')], (entry) =>
      Promise.resolve({ id: entry.id, unload: entry.id === 'block-a' ? unloadA : unloadB }),
    );
    await streamer.setActive(['block-a', 'block-b']);
    expect(streamer.loadedIds).toEqual(['block-a', 'block-b']);
    await streamer.setActive(['block-b']);
    expect(streamer.loadedIds).toEqual(['block-b']);
    expect(unloadA).toHaveBeenCalledOnce();
    streamer.unloadAll();
    expect(unloadB).toHaveBeenCalledOnce();
  });
  it('rejects unknown chunk ids', async () => {
    const streamer = new ChunkStreamer([chunk('block-a')], (entry) =>
      Promise.resolve({ id: entry.id, unload: vi.fn() }),
    );
    await expect(streamer.setActive(['missing'])).rejects.toThrow(/Unknown world chunk/);
  });
  it('unloads a chunk that completes after its request was superseded', async () => {
    let finish!: (handle: { id: string; unload: () => void }) => void;
    const unload = vi.fn();
    const streamer = new ChunkStreamer(
      [chunk('block-a')],
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const loading = streamer.setActive(['block-a']);
    await streamer.setActive([]);
    finish({ id: 'block-a', unload });
    await loading;
    expect(unload).toHaveBeenCalledOnce();
    expect(streamer.loadedIds).toEqual([]);
  });
});
