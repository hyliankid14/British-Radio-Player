import test from "node:test";
import assert from "node:assert/strict";
import {
  SLEEP_TIMER_FADE_DURATION_MS,
  calculateSleepFadeVolume,
  formatSleepTimerPresetLabel,
  formatSleepTimerRemaining,
  getSleepTimerRemainingMs,
  isSleepTimerExpired
} from "../src/audio/sleepTimer.ts";

test("getSleepTimerRemainingMs returns clamped remaining milliseconds", () => {
  assert.equal(getSleepTimerRemainingMs(null, 1000), 0);
  assert.equal(getSleepTimerRemainingMs(10_000, 4_000), 6_000);
  assert.equal(getSleepTimerRemainingMs(10_000, 12_000), 0);
});

test("isSleepTimerExpired checks duration and end_of_show modes only", () => {
  assert.equal(isSleepTimerExpired(null, 1000, 2000), false);
  assert.equal(isSleepTimerExpired("end_of_episode", 1000, 2000), false);
  assert.equal(isSleepTimerExpired("duration", null, 2000), false);
  assert.equal(isSleepTimerExpired("duration", 5000, 4999), false);
  assert.equal(isSleepTimerExpired("duration", 5000, 5000), true);
  assert.equal(isSleepTimerExpired("end_of_show", 5000, 5001), true);
});

test("calculateSleepFadeVolume ramps linearly over fade window when enabled", () => {
  assert.equal(calculateSleepFadeVolume(15_000, true), 1);
  assert.equal(calculateSleepFadeVolume(SLEEP_TIMER_FADE_DURATION_MS, true), 1);
  assert.equal(calculateSleepFadeVolume(5_000, true), 0.5);
  assert.equal(calculateSleepFadeVolume(0, true), 0);
  assert.equal(calculateSleepFadeVolume(-500, true), 0);
  assert.equal(calculateSleepFadeVolume(2_000, false), 1);
});

test("formatSleepTimerRemaining formats minutes and hours cleanly", () => {
  assert.equal(formatSleepTimerRemaining(0), "0:00");
  assert.equal(formatSleepTimerRemaining(9_200), "0:10");
  assert.equal(formatSleepTimerRemaining(14 * 60_000 + 32_000), "14:32");
  assert.equal(formatSleepTimerRemaining(65 * 60_000), "1:05:00");
});

test("formatSleepTimerPresetLabel formats minute chips and 1 hour", () => {
  assert.equal(formatSleepTimerPresetLabel(15), "15 min");
  assert.equal(formatSleepTimerPresetLabel(60), "1 hour");
  assert.equal(formatSleepTimerPresetLabel(90), "90 min");
});
