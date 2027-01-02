import type { SaveStore } from './indexedDbSaveStore';
import { SAVE_SLOT_IDS, type GameSave, type SaveSlotId } from './saveSchema';

/** What the load screen knows about one slot. A corrupt slot reports an error, not an empty slot. */
export interface SlotListing {
  readonly slotId: SaveSlotId;
  readonly save: GameSave | null;
  readonly error: string | null;
}

/** Reads every slot. A slot that fails validation is reported without hiding the others. */
export async function listSlots(store: SaveStore): Promise<SlotListing[]> {
  const listings: SlotListing[] = [];
  for (const slotId of SAVE_SLOT_IDS) {
    try {
      listings.push({ slotId, save: await store.load(slotId), error: null });
    } catch (error) {
      listings.push({
        slotId,
        save: null,
        error: error instanceof Error ? error.message : 'Unknown save error',
      });
    }
  }
  return listings;
}

/**
 * Pure: the most recently written save. Ties on timestamp go to the higher revision, then the
 * earlier slot in SAVE_SLOT_IDS order, so the result is deterministic.
 */
export function pickLatestSave(saves: readonly GameSave[]): GameSave | null {
  let best: GameSave | null = null;
  for (const save of saves) {
    if (!best) {
      best = save;
      continue;
    }
    if (save.updatedAt > best.updatedAt) {
      best = save;
    } else if (save.updatedAt === best.updatedAt && save.revision > best.revision) {
      best = save;
    }
  }
  return best;
}

/** The most recent save across all slots, for Continue. Null when nothing has been saved. */
export async function findLatestSave(store: SaveStore): Promise<GameSave | null> {
  const listings = await listSlots(store);
  const saves = listings.flatMap((listing) => (listing.save ? [listing.save] : []));
  return pickLatestSave(saves);
}

/**
 * The first empty manual slot, or autosave when there is none. A damaged slot is not empty: its
 * contents may still be recoverable, so a new game never takes it.
 */
export function chooseNewGameSlot(listings: readonly SlotListing[]): SaveSlotId {
  for (const slotId of ['slot-1', 'slot-2', 'slot-3'] as const) {
    const listing = listings.find((candidate) => candidate.slotId === slotId);
    if (!listing || (listing.save === null && listing.error === null)) return slotId;
  }
  return 'autosave';
}
