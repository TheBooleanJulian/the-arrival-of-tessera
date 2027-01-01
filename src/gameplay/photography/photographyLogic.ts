import type { PhotoCapture, PhotographyGig } from '@/data/schemas/photography';

export interface GigObjectiveProgress {
  objectiveId: string;
  capturedCount: number;
  requiredCount: number;
  complete: boolean;
}

export interface GigProgress {
  gigId: string;
  accepted: boolean;
  completed: boolean;
  processedCaptureIds: string[];
  objectives: GigObjectiveProgress[];
}

export function createGigProgress(gig: PhotographyGig): GigProgress {
  return {
    gigId: gig.id,
    accepted: false,
    completed: false,
    processedCaptureIds: [],
    objectives: gig.objectives.map((objective) => ({
      objectiveId: objective.id,
      capturedCount: 0,
      requiredCount: objective.requiredCount,
      complete: false,
    })),
  };
}

/** Capture matches are idempotent by photo id and subject; unrelated photos never advance a gig. */
export function recordGigCapture(
  gig: PhotographyGig,
  progress: GigProgress,
  capture: PhotoCapture,
): GigProgress {
  if (
    progress.gigId !== gig.id ||
    !progress.accepted ||
    progress.completed ||
    progress.processedCaptureIds.includes(capture.id)
  )
    return progress;
  let changed = false;
  const objectives = progress.objectives.map((item) => {
    const definition = gig.objectives.find((objective) => objective.id === item.objectiveId);
    if (!definition || item.complete || definition.subjectId !== capture.subjectId) return item;
    if (definition.source !== 'either' && definition.source !== capture.source) return item;
    changed = true;
    const capturedCount = Math.min(item.requiredCount, item.capturedCount + 1);
    return { ...item, capturedCount, complete: capturedCount >= item.requiredCount };
  });
  if (!changed) return progress;
  return {
    ...progress,
    objectives,
    processedCaptureIds: [...progress.processedCaptureIds, capture.id],
    completed: objectives.every((item) => item.complete),
  };
}

export function acceptGig(progress: GigProgress): GigProgress {
  if (progress.accepted) return progress;
  return { ...progress, accepted: true };
}
