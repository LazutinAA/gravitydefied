import test from "node:test";
import assert from "node:assert/strict";
import {
  createProgress, isGroupUnlocked, isLeagueUnlocked, isTrackUnlocked,
  completeOriginalTrack
} from "./progress.js";

test("new save unlocks only the first track and first league", () => {
  const p = createProgress();
  assert.equal(isGroupUnlocked(p, 0), true);
  assert.equal(isGroupUnlocked(p, 1), false);
  assert.equal(isTrackUnlocked(p, 0, 0), true);
  assert.equal(isTrackUnlocked(p, 0, 1), false);
  assert.equal(isLeagueUnlocked(p, 0), true);
  assert.equal(isLeagueUnlocked(p, 1), false);
});

test("finishing a track unlocks the next track", () => {
  const p = createProgress();
  const result = completeOriginalTrack(p, 0, 0, 10);
  assert.deepEqual(result.nextTarget, { group: 0, track: 1 });
  assert.equal(isTrackUnlocked(result.progress, 0, 1), true);
  assert.equal(result.progress.unlockedLeagues, 0);
});

test("finishing a difficulty group unlocks the next group and league", () => {
  const p = createProgress({ unlockedGroups: 0, unlockedLeagues: 0, unlockedTracks: [10, 0, 0] });
  const result = completeOriginalTrack(p, 0, 9, 10);
  assert.deepEqual(result.nextTarget, { group: 1, track: 0 });
  assert.equal(isGroupUnlocked(result.progress, 1), true);
  assert.equal(isTrackUnlocked(result.progress, 1, 0), true);
  assert.equal(isLeagueUnlocked(result.progress, 1), true);
});

test("finishing the final group unlocks the fourth physics league", () => {
  const p = createProgress({ unlockedGroups: 2, unlockedLeagues: 2, unlockedTracks: [10, 10, 10] });
  const result = completeOriginalTrack(p, 2, 9, 10);
  assert.equal(isLeagueUnlocked(result.progress, 3), true);
  assert.equal(result.nextTarget, null);
});
