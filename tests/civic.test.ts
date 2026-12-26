import test from "node:test";
import assert from "node:assert/strict";
import {
  classify,
  retrieve,
  analyse,
  solveCase,
  defaults,
} from "../src/civic.ts";
test("offline model and grounded retrieval", async () => {
  for (const [id, q] of [
    "educational scholarship",
    "I lost my driving licence",
    "income certificate",
    "register a small business",
  ].entries()) {
    assert.equal(classify(q), id);
    assert.equal((await retrieve(q, true))?.id, id);
  }
  assert.equal(await retrieve("space tourism"), null);
});
test("provider selection bounded, invalid output and outage fall back", async () => {
  for (const response of ["1", "500 rupees", "fail"]) {
    const result = await retrieve("income certificate", false, {
      availability: async () => "available",
      create: async () => ({
        prompt: async () => {
          if (response === "fail") throw Error();
          return response;
        },
        destroy() {},
      }),
    });
    assert.equal(result?.focus, response === "1" ? 1 : 0);
  }
});
test("parallel paths, longest chain and graph errors", () => {
  const nodes = [
    { id: 0, needs: [], minutes: 2 },
    { id: 1, needs: [], minutes: 4 },
    { id: 2, needs: [0, 1], minutes: 3 },
  ];
  assert.deepEqual(analyse(nodes.reverse()).path, [1, 2]);
  assert.equal(analyse(nodes).minutes, 7);
  assert.throws(() => analyse([{ id: 0, needs: [1], minutes: 2 }]), /Missing/);
  assert.throws(() => analyse([{ id: 0, needs: [0], minutes: 2 }]), /Circular/);
});
test("delay changes the best route and budget binds", () => {
  const a = solveCase(0, defaults);
  assert.ok(a.baseline.finish >= 1440);
  assert.ok(a.best[0].finish < 1440);
  assert.ok(
    solveCase(0, { ...defaults, delay: 30 }).best[0].finish > a.best[0].finish,
  );
  assert.equal(solveCase(1, { ...defaults, budget: 0 }).count, 0);
  assert.equal(solveCase(1, { ...defaults, missing: true }).count, 0);
  assert.equal(
    solveCase(1, { ...defaults, holiday: true, deadline: 1 }).count,
    0,
  );
  assert.ok(solveCase(1, { ...defaults, missed: true }).best[0].finish >= 1440);
  assert.equal(
    solveCase(1, { ...defaults, stepFree: true }).best[0].barriers,
    0,
  );
});
import { scan, assess } from "../src/checks.ts";
test("document warnings and limited eligibility", () => {
  const r = scan(
    "Income Certificate Name: Sam Income 1000 Issued 04/08/2024 Expiry 04/08/2023",
    new Date("2026-12-26"),
  );
  assert.equal(r.kind, "Income certificate");
  assert.ok(r.warnings.includes("Possible expiry"));
  assert.ok(r.warnings.includes("Issue date follows expiry"));
  assert.match(assess(1, "yes"), /^Eligible/);
  assert.match(assess(0, "no"), /not satisfied/);
});
test("typed variants and ambiguous goals", () => {
  for (const [q, id] of Object.entries({
    "I need a caste certificate": -1,
    "I want to apply for scholarship with income certificate": 0,
    "An income certificate for my scholarship": 2,
    "passport lost": -1,
    "new driving licence": -1,
    "lost DL": 1,
    "school scholarship": 0,
    "birth certificate": -1,
    "I need a certificate": -1,
    "register my business": 3,
    "Post-matric scholarship": 0,
    "ఆదాయ ధృవీకరణ పత్రం": 2,
    "आय प्रमाण पत्र": 2,
  }))
    assert.equal(classify(q), id, q);
});
