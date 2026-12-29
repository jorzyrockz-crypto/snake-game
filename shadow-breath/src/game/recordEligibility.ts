import type { RunResult } from './types';

/**
 * Whether a finished run may be recorded as a ranked "best" (peak wave /
 * best time). Extracted from simulation.ts so App's entry chunk does not pull
 * the entire simulation (and, through it, the battle renderer) into the
 * first-load bundle — the battle/menu screens are lazy chunks now.
 * simulation.ts re-exports this symbol so existing importers keep working.
 */
export function isRecordEligible(result: Pick<RunResult, 'entryStage'>): boolean {
  return (result.entryStage ?? 1) <= 1;
}
