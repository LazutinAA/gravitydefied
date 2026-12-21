import test from "node:test";
import assert from "node:assert/strict";
import { createProgress } from "./progress.js";
import { normalizeSelection } from "./selection.js";

test("restores the selected original group, track and unlocked league", () => {
  const progress = createProgress({ unlockedGroups: 1, unlockedLeagues: 1, unlockedTracks: [5, 3, 0] });
  assert.deepEqual(normalizeSelection({ group: 1, track: 2, league: 1 }, progress), { group: 1, track: 2, league: 1 });
});

test("clamps stale selections to the currently unlocked content", () => {
  const progress = createProgress();
  assert.deepEqual(normalizeSelection({ group: 2, track: 9, league: 3 }, progress), { group: 0, track: 0, league: 0 });
});

test("handles malformed and negative saved values", () => {
  const progress = createProgress({ unlockedGroups: 2, unlockedLeagues: 3, unlockedTracks: [10, 10, 10] });
  assert.deepEqual(normalizeSelection({ group: "bad", track: -8, league: 99 }, progress), { group: 0, track: 0, league: 3 });
});
