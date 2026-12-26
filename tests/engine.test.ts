import test from "node:test";
import assert from "node:assert/strict";
import { solve, mockAI, samples } from "../src/engine.ts";
import type { Journey } from "../src/engine.ts";
const base: Journey = {
  steps: samples.scholarship.steps,
  docs: samples.scholarship.docs,
  date: "2026-12-28",
  start: 540,
  end: 1020,
  extraDelay: 0,
  closed: [],
};
test("orders prerequisites and fits visit window", () => {
  const p = solve(base);
  assert.equal(p.verdict, "feasible");
  assert.equal(p.slots.at(-1)?.id, "submit");
  for (const x of p.slots) {
    const s = base.steps.find((y) => y.id === x.id)!;
    assert.ok(x.start >= s.open && x.finish <= s.close);
  }
});
test("missing docs block plan", () =>
  assert.equal(solve({ ...base, docs: [] }).verdict, "blocked"));
test("closure blocks plan", () =>
  assert.equal(solve({ ...base, closed: ["income"] }).verdict, "blocked"));
test("weekend moves all stops to Monday", () =>
  assert.equal(solve({ ...base, date: "2026-12-26" }).slots[0].day, 2));
test("limited window forces split", () => {
  const p = solve({ ...base, end: 780 });
  assert.equal(p.verdict, "multi-day");
});
test("cycle blocked", () =>
  assert.equal(
    solve({
      ...base,
      steps: base.steps.map((s) => ({ ...s, requires: ["submit"] })),
    }).verdict,
    "blocked",
  ));
test("mock extracts custom sequence and supports known scenario", () => {
  assert.equal(mockAI("get letter then verify then submit").steps.length, 3);
  assert.equal(mockAI("scholarship").steps.at(-1)?.id, "submit");
});
import { inspect } from "../src/engine.ts";
test("shows deadline miss and latest possible correction", () => {
  const j = { ...base, start: 595 },
    a = inspect(j);
  assert.equal(a.fix?.start, 585);
  assert.match(a.reason, /10 min/);
  assert.equal(a.sameDay, false);
  assert.equal(inspect({ ...j, start: 585 }).sameDay, true);
  assert.equal(inspect({ ...j, start: 586 }).sameDay, false);
  assert.equal(inspect({ ...j, docs: [] }).fix, null);
});
test("weekend is not a same-day success", () =>
  assert.equal(inspect({ ...base, date: "2026-12-26" }).sameDay, false));
