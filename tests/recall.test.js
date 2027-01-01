import test from "node:test";
import assert from "node:assert/strict";
import { schedule, battle, day, dateString } from "../src/core/recall.js";
test("spacing increases, caps and resets after a miss", () => {
  let state;
  for (const gap of [1, 3, 7, 14, 30, 30]) {
    const today = state?.due ?? 0;
    state = schedule(state, true, today);
    assert.equal(state.due, today + gap);
  }
  assert.deepEqual(schedule(state, false, 100), { level: 0, due: 101 });
});
test("calendar days across November", () => {
  assert.equal(dateString(day(new Date(2027, 9, 31, 23)) + 1), "2027-11-01");
});
test("boss answers preserve both fitted coordinates", () => {
  for (let a = 1; a <= 8; a++)
    for (let b = 1; b <= 8; b++) {
      const [rank, w, error, newW] = battle(a, b, 3, 20).map((row) => row[1]);
      assert.deepEqual([rank, w, error, newW + 20 * b], [2, a, 27, a]);
    }
});
