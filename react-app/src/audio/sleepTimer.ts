export type SleepTimerMode = "duration" | "end_of_episode" | "end_of_show";

export const SLEEP_TIMER_PRESETS_MINUTES = [5, 15, 30, 45, 60, 90] as const;

export const SLEEP_TIMER_FADE_DURATION_MS = 10_000;

/** Returns milliseconds remaining until `endAtMs`, clamped to 0. */
export function getSleepTimerRemainingMs(
  endAtMs: number | null,
  nowMs: number = Date.now()
): number {
  if (endAtMs === null || !Number.isFinite(endAtMs)) return 0;
  return Math.max(0, endAtMs - nowMs);
}

/** Returns true when a wall-clock sleep timer (`duration` or `end_of_show`) has reached its deadline. */
export function isSleepTimerExpired(
  mode: SleepTimerMode | null,
  endAtMs: number | null,
  nowMs: number = Date.now()
): boolean {
  if (mode !== "duration" && mode !== "end_of_show") return false;
  if (endAtMs === null || !Number.isFinite(endAtMs)) return false;
  return nowMs >= endAtMs;
}

/**
 * Computes the playback volume (0..1) during the final fade-out window.
 * Returns 1 when fade-out is disabled or outside the fade window.
 */
export function calculateSleepFadeVolume(
  remainingMs: number,
  fadeEnabled: boolean,
  fadeDurationMs: number = SLEEP_TIMER_FADE_DURATION_MS
): number {
  if (!fadeEnabled || fadeDurationMs <= 0) return 1;
  if (!Number.isFinite(remainingMs) || remainingMs >= fadeDurationMs) return 1;
  if (remainingMs <= 0) return 0;
  return Math.max(0, Math.min(1, remainingMs / fadeDurationMs));
}

/** Formats remaining milliseconds as `M:SS` or `H:MM:SS` for badges and countdown displays. */
export function formatSleepTimerRemaining(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Formats a preset duration in minutes into a concise chip label. */
export function formatSleepTimerPresetLabel(minutes: number): string {
  if (minutes === 60) return "1 hour";
  return `${minutes} min`;
}
