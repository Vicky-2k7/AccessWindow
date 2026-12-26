import React, { useState } from "react";
import { services, solveCase, defaults } from "./civic.ts";
import { scan, assess } from "./checks.ts";
export function Papers({
  id,
  light,
  marked,
  toggle,
}: {
  id: number;
  light: boolean;
  marked: string[];
  toggle: (v: string) => void;
}) {
  const [answer, A] = useState(""),
    [report, R] = useState(""),
    [working, W] = useState(false);
  const s = services[id];
  async function check(file: File) {
    W(true);
    R("Checking locally…");
    let worker: import("tesseract.js").Worker | undefined;
    try {
      if (file.size > 4 * 1024 * 1024) throw Error("Limit files to 4 MB.");
      let text = "";
      if (file.type === "text/plain") text = await file.text();
      else {
        if (light || location.protocol === "file:")
          throw Error(
            "Image OCR needs the hosted app in standard mode. Plain text works here.",
          );
        if (!["image/png", "image/jpeg"].includes(file.type))
          throw Error("Choose PNG, JPEG or plain text.");
        const img = await createImageBitmap(file);
        const large = img.width * img.height > 12000000;
        img.close();
        if (large) throw Error("Use an image below 12 megapixels.");
        const { createWorker } = await import("tesseract.js");
        const path = location.origin + "/ocr";
        worker = await createWorker("eng", 1, {
          workerPath: path + "/worker.min.js",
          corePath: path + "/tesseract-core-lstm.wasm.js",
          langPath: path,
          cacheMethod: "none",
        });
        text = (await worker.recognize(file)).data.text;
      }
      const res = scan(text);
      R(
        [
          res.kind,
          s.docs.includes(res.kind)
            ? "Matches a checklist category. Verify it yourself."
            : "No matching category on this checklist.",
          ...res.warnings,
        ].join(" · "),
      );
    } catch (e) {
      R(e instanceof Error ? e.message : "OCR unavailable. Check manually.");
    } finally {
      await worker?.terminate();
      W(false);
    }
  }
  return (
    <>
      <h2>Check before leaving</h2>
      <p>
        Only tick items you have checked. These are selected requirements.
        Missing or inconsistent information may delay filing.
      </p>
      <div className="row">
        {s.docs.map((d) => (
          <label key={d}>
            <input
              type="checkbox"
              checked={marked.includes(d)}
              onChange={() => toggle(d)}
            />
            {d}
          </label>
        ))}
      </div>
      <h3>Check one eligibility condition</h3>
      {id !== 2 && (
        <label>
          {
            [
              "Do you have a MeeSeva income certificate issued after 1 April 2025?",
              "Was the licence lost, destroyed, damaged or in need of a replacement photo?",
              "",
              "Are you seeking MSME registration for an enterprise?",
            ][id]
          }{" "}
          <select value={answer} onChange={(e) => A(e.target.value)}>
            <option value="">Unsure</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
      )}
      <p role="status">
        {assess(id, answer)} <a href={s.url}>See official guidance ↗</a>
      </p>
      <h3>Local document check</h3>
      <p>
        Use a redacted sample. English PNG / JPEG or text, up to 4 MB. Checks
        labels and DD/MM/YYYY dates. No authentication, upload or retention. The
        first image loads the OCR model.
      </p>
      <input
        aria-label="Redacted document"
        disabled={working}
        type="file"
        accept="image/png,image/jpeg,text/plain"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) check(f);
          e.target.value = "";
        }}
      />
      <p role="status">{report}</p>
    </>
  );
}
export function Admin() {
  const [filter, F] = useState("-1");
  const rows = services
    .flatMap((s, id) =>
      [
        {},
        { holiday: true },
        { missing: true },
        { delay: 30 },
        { missed: true },
        { budget: 0 },
      ].map((change) => ({
        id,
        s,
        change,
        r: solveCase(id, { ...defaults, ...change }),
      })),
    )
    .filter((x) => filter === "-1" || x.id === +filter);
  const valid = rows.flatMap((x) => (x.r.best[0] ? [x.r.best[0]] : []));
  const metrics: [string, number][] = [
    [
      "Office-first window conflicts (cases)",
      rows.filter((x) => x.r.baseline.conflicts).length,
    ],
    [
      "Multiple counter trips",
      rows.filter((x) => x.r.baseline.visits > 1).length,
    ],
    [
      "Routes needing standard rides in fastest plan",
      valid.filter((x) => x.barriers).length,
    ],
    ["Missing paperwork", rows.filter((x) => x.change.missing).length],
    ["No viable route", rows.length - valid.length],
  ];
  return (
    <>
      <h2>Service coordination · synthetic cases</h2>
      <p>
        Six simulations per service, including a holiday, missing paperwork,
        queue, missed slot and zero budget. These are scenarios, not citizen
        records.
      </p>
      <select
        aria-label="Filter service"
        value={filter}
        onChange={(e) => F(e.target.value)}
      >
        <option value="-1">All services</option>
        {services.map((s, i) => (
          <option key={i} value={i}>
            {s.title}
          </option>
        ))}
      </select>
      <p>
        {valid.length} of {rows.length} feasible ·{" "}
        {(
          valid.reduce((n, x) => n + x.finish - defaults.start, 0) /
          valid.length /
          60
        ).toFixed(1)}{" "}
        h mean elapsed time to simulated filing for feasible cases.
      </p>
      {metrics.map(([name, n]) => (
        <div key={name} className="event">
          <span>{name}</span>
          <meter min={0} max={rows.length} value={n} />
          <b>
            {n} / {rows.length}
          </b>
        </div>
      ))}
      <h3>Where to intervene</h3>
      {services.map((s, i) => {
        const items = rows.filter((x) => x.id === i);
        return items.length ? (
          <p key={i}>
            {s.title} · {items.filter((x) => x.r.baseline.conflicts).length}{" "}
            cases with time conflicts.{" "}
            {s.docs.length
              ? "Test reminders for " + s.docs[0] + " before booking."
              : "Keep self-service guidance available."}
          </p>
        ) : null;
      })}
      <p>
        Test staggered counter hours and step-free alternatives before changing
        staffing. No personal data feeds this view.
      </p>
    </>
  );
}
