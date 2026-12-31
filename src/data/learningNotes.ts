// Learning Mode overlay — now an adapter over the unified content library.
// The why / detection / tags for each step live on its Technique in
// src/lib/techniques.generated.ts (folded in during the content migration), so
// this module derives the LEARNING_NOTES map from there. StepCard consumes it
// unchanged.
import { TECHNIQUES } from '@/lib/techniques.generated';

export interface LearningNote {
  /** Why the technique works — the underlying mechanism. */
  why: string;
  /** What a defender / blue team would observe (telemetry, logs, detection). */
  detection: string;
  /** Short concept tags for quick scanning. */
  tags?: string[];
}

export const LEARNING_NOTES: Record<string, LearningNote> = TECHNIQUES.reduce(
  (acc, t) => {
    if (t.why || t.detection) {
      acc[t.id] = {
        why: t.why || '',
        detection: t.detection || '',
        ...(t.tags && t.tags.length > 0 ? { tags: t.tags } : {}),
      };
    }
    return acc;
  },
  {} as Record<string, LearningNote>
);

export function getLearningNote(stepId: string): LearningNote | undefined {
  return LEARNING_NOTES[stepId];
}
