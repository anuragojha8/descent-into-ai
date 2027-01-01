import test from "node:test";
import assert from "node:assert/strict";
import { courses, extra } from "../src/render/mathLessons.js";
import { challenge } from "../src/core/recall.js";
for (const [id, groups] of Object.entries(courses)) {
  test(id + " has complete study and review material", () => {
    assert.deepEqual(
      groups.map((row) => row.length),
      [3, 3, 3, 3],
    );
    for (const row of groups.flat()) {
      assert.equal(row.length, 10);
      assert.ok(row.every((v) => v.trim()));
    }
    for (const [kind, k] of [
      ["pre", 0],
      ["coding", 0],
      ["coding", 1],
      ["written", 2],
      ["written", 3],
      ["gate", 0],
    ]) {
      const html = extra(id, { kind, k }, (q, a) => q + a);
      assert.ok(html.length > 80 && !html.includes("undefined"));
    }
  });
  test(id + " boss has four finite answers", () => {
    for (const n of [1, 4, 8]) {
      const qs = challenge(id, [n, n, n, n * 10])[2];
      assert.equal(qs.length, 4);
      assert.ok(qs.every(([q, a, why]) => q && Number.isFinite(a) && why));
    }
  });
}
