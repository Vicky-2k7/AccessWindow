import {Desk} from "./desk.tsx"
import { inspect } from "./engine.ts";
import { draft, supported } from "./draft.ts";
import React, { useState, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { samples, mockAI, time, clock, parseTime } from "./engine.ts";
import type { Step, Journey } from "./engine.ts";
import "./style.css";
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const nextWeekday = () => {
  const d = new Date(today() + "T12:00:00");
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const defaults: Journey = {
  steps: structuredClone(samples.scholarship.steps),
  docs: [...samples.scholarship.docs],
  date: nextWeekday(),
  start: 595,
  end: 1020,
  extraDelay: 0,
  closed: [],
};
function App() {
  const [journey, setJourney] = useState<Journey>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("accesswindow-v1") || "null") ||
        defaults
      );
    } catch {
      return defaults;
    }
  });
  const [prompt, setPrompt] = useState(
    () =>
      localStorage.getItem("accesswindow-prompt") || samples.scholarship.text,
  );
  const [label, setLabel] = useState(
    () =>
      localStorage.getItem("accesswindow-label") || "Scholarship verification",
  );
  const [busy, setBusy] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [customDoc, setCustomDoc] = useState("");
  const [toast, setToast] = useState("");
  const [confirmData, setConfirmData] = useState(false);
  const allDocs = [...new Set(journey.steps.flatMap((s) => s.documents))];
  useEffect(() => {
    localStorage.setItem("accesswindow-v1", JSON.stringify(journey));
  }, [journey]);
  useEffect(() => {
    localStorage.setItem("accesswindow-prompt", prompt);
    localStorage.setItem("accesswindow-label", label);
  }, [prompt, label]);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(""), 2600);
      return () => clearTimeout(id);
    }
  }, [toast]);
  const update = (patch: Partial<Journey>) => {
    setJourney((j) => ({ ...j, ...patch }));
    setConfirmData(false);
  };
  const updateStep = (id: string, patch: Partial<Step>) => {
    setJourney((j) => ({
      ...j,
      steps: j.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    setConfirmData(false);
  };
  function addStop() {
    if (journey.steps.length >= 7) {
      setToast("Maximum 7 stops per journey");
      return;
    }
    const id = crypto.randomUUID();
    update({
      steps: [
        ...journey.steps,
        {
          id,
          name: "New stop",
          place: "Confirm location",
          open: 540,
          close: 1020,
          duration: 30,
          travel: 20,
          delay: 0,
          requires: [],
          documents: [],
          weekdays: [1, 2, 3, 4, 5],
        },
      ],
    });
    setEditing(id);
  }
  function exportPlan() {
    const summary = [
      "AccessWindow — illustrative journey plan",
      label,
      "Date: " + journey.date,
      "Status: " + plan.verdict,
      "Demo estimates only. Verify each source before travel.",
      ...plan.slots.map((s) => {
        const step = journey.steps.find((x) => x.id === s.id)!;
        return (
          "Day " +
          (s.day + 1) +
          " | " +
          time(s.start) +
          "–" +
          time(s.finish) +
          " | " +
          step.name +
          " | " +
          step.place
        );
      }),
      ...plan.missing.map(
        (s) => "Missing: " + s.step + " — " + s.docs.join(", "),
      ),
      ...plan.blocked,
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([summary], { type: "text/plain" }));
    a.download = "accesswindow-plan.txt";
    a.click();
    URL.revokeObjectURL(a.href);
    setToast("Plan exported");
  }
  const [tab, show] = useState("Route");
  const [ai, setAI] = useState(false);
  useEffect(() => {
    supported().then(setAI);
  }, []);
  const { plan, fix, reason, sameDay } = useMemo(
    () => inspect(journey),
    [journey],
  );
  const step = (id: string) => journey.steps.find((s) => s.id === id)!;
  const day = (n: number) =>
    new Date(
      new Date(journey.date + "T12:00:00").getTime() + n * 86400000,
    ).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  function reset(key: string) {
    const s = samples[key];
    setLabel(s.title);
    setPrompt(s.text);
    update({
      ...defaults,
      date: nextWeekday(),
      steps: structuredClone(s.steps),
      docs: [...s.docs],
      start: key === "scholarship" ? 595 : 540,
    });
    setEditing(null);
    setConfirmData(false);
    show("Route");
    setGenerated(false);
  }
  function go(t: string) {
    show(t);
    requestAnimationFrame(() =>
      document.querySelector("#tools")?.scrollIntoView({ block: "start" }),
    );
  }
  async function create(useModel: boolean) {
    setBusy(true);
    try {
      const r = useModel
        ? { steps: await draft(prompt), docs: [], label: "AI draft" }
        : mockAI(prompt);
      update({ steps: r.steps, docs: r.docs, closed: [], extraDelay: 0 });
      setLabel(r.label);
      setGenerated(true);
      setEditing(null);
      show("Offices");
      window.scrollTo(0, 0);
    } catch {
      setToast("AI draft unavailable. Try the rules-based builder.");
    } finally {
      setBusy(false);
    }
  }
  const finish = plan.slots.at(-1);
  const ready = journey.steps
    .filter(
      (s) =>
        s.documents.some((d) => !journey.docs.includes(d)) ||
        journey.closed.includes(s.id),
    )
    .map((s) => s.id);
  const dependent = new Set(ready);
  for (const _ of journey.steps)
    for (const s of journey.steps)
      if (s.requires.some((r) => dependent.has(r))) dependent.add(s.id);
  const layers: Step[][] = [];
  const left = new Set(journey.steps.map((s) => s.id));
  while (left.size) {
    const group = journey.steps.filter(
      (s) => left.has(s.id) && s.requires.every((id) => !left.has(id)),
    );
    if (!group.length) break;
    layers.push(group);
    group.forEach((s) => left.delete(s.id));
  }
  if (left.size) layers.push([...left].map(step));
  const last = finish && step(finish.id);
  const deadline = last && Math.min(last.close, journey.end);
  return (
    <div className="app">
      <header>
        <a className="brand" href="#top">
          <span className="brandmark">
            <i />
            <i />
            <i />
          </span>
          <span>
            Access<span className="green">Window</span>
            <small>KNOW BEFORE YOU GO</small>
          </span>
        </a>
        <span className="demo">Illustrative office data</span>
        <button className="primary" onClick={() => go("New goal")}>
          + Check my goal
        </button>
      </header>
      <main id="top">
        <div className="opening">
          <div className="eyebrow">
            <span className="dot" /> PUBLIC SERVICES · SAMPLE DATA
          </div>
          <h1>Can I finish every stop in one day?</h1>
          <p>
            Check which documents you need, where to get them and whether you’ll
            reach the last counter before it closes.
          </p>
          <div className="choices">
            {Object.entries(samples).map(([k, s]) => (
              <button
                key={k}
                aria-pressed={label === s.title}
                onClick={() => reset(k)}
              >
                {s.title}
              </button>
            ))}
            <button onClick={() => reset("scholarship")}>↺ Reset demo</button>
          </div>
        </div>
        <div className="overview">
          <section className="panel map">
            <div className="panel-head">
              <h2>{label}</h2>
              <button className="quiet" onClick={() => go("Offices")}>
                Edit stops
              </button>
            </div>
            <p className="sub">
              {left.size
                ? "Circular dependency. Edit the highlighted requirements to break the loop."
                : layers.length > 1
                  ? "Finish each prerequisite before the next counter. Select a stop to inspect its rules."
                  : "Select a stop to inspect its hours and requirements."}
            </p>
            <div className={"flow " + (layers.length > 2 ? "long" : "")}>
              {layers.map((group, i) => (
                <React.Fragment key={i}>
                  {i > 0 && (
                    <span className="arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                  <div className="group">
                    {group.map((s) => (
                      <button
                        key={s.id}
                        className={
                          "node " +
                          (dependent.has(s.id) || left.has(s.id) ? "bad" : "")
                        }
                        onClick={() => {
                          setEditing(s.id);
                          show("Offices");
                          requestAnimationFrame(() =>
                            document
                              .getElementById("edit-" + s.id)
                              ?.scrollIntoView({ block: "start" }),
                          );
                        }}
                      >
                        <small>{s.place}</small>
                        <strong>{s.name}</strong>
                        <span>
                          {time(s.open)} – {time(s.close)}
                        </span>
                        {s.requires.length > 0 && (
                          <small>
                            Needs{" "}
                            {s.requires.map((id) => step(id)?.name).join(" + ")}
                          </small>
                        )}
                        {dependent.has(s.id) && (
                          <small>
                            {ready.includes(s.id)
                              ? "Blocked here"
                              : "Waiting on a blocked step"}
                          </small>
                        )}
                      </button>
                    ))}
                  </div>
                </React.Fragment>
              ))}
            </div>
            <button className="quiet" onClick={() => go("Documents")}>
              Documents to bring ·{" "}
              {allDocs.filter((x) => journey.docs.includes(x)).length}/
              {allDocs.length} ready →
            </button>
          </section>
          <section
            aria-live="polite"
            className={"answer " + (sameDay ? "yes" : "")}
          >
            <small>
              {journey.date ? day(0) : "Choose date"} · LEAVING AT{" "}
              {Number.isFinite(journey.start) ? time(journey.start) : "—"}
            </small>
            <h2>
              {sameDay
                ? "Yes, finish by " + time(finish!.finish)
                : !finish
                  ? "Resolve a blocker"
                  : plan.days > 1
                    ? "You need " + plan.days + " visit days"
                    : "Try " + day(finish.day) + " instead"}
            </h2>
            <p>
              {reason ||
                (sameDay && finish && deadline
                  ? "You have " +
                    (deadline - finish.finish) +
                    " min to spare at the last stop."
                  : "Check your route below.")}
            </p>
            {fix ? (
              <>
                <button
                  className="apply"
                  onClick={() => update({ start: fix.start })}
                >
                  Leave at {time(fix.start)} instead →
                </button>
                <p>
                  Latest same-day start. Finish at{" "}
                  {time(fix.plan.slots.at(-1)!.finish)} on the revised route.
                </p>
              </>
            ) : (
              <button
                className="apply"
                onClick={() =>
                  go(
                    plan.missing.length
                      ? "Documents"
                      : journey.closed.length
                        ? "What if?"
                        : !finish
                          ? "Offices"
                          : "Route",
                  )
                }
              >
                {plan.missing.length
                  ? "Check documents"
                  : !finish
                    ? "Review blockers"
                    : "See visit times"}{" "}
                →
              </button>
            )}
            {finish && (
              <details className="proof">
                <summary>Show the calculation</summary>
                <p>
                  Testing this order on {day(0)} from {time(journey.start)}.
                </p>
                {(() => {
                  let cursor = journey.start;
                  return (fix?.plan.slots ?? plan.slots).map((slot) => {
                    const s = step(slot.id),
                      arrival = cursor + s.travel,
                      start = Math.max(arrival, s.open),
                      wait = s.delay + journey.extraDelay,
                      limit = Math.min(s.close, journey.end);
                    cursor = start + wait + s.duration;
                    const date = new Date(journey.date + "T12:00:00");
                    return (
                      <div key={s.id}>
                        <strong>{s.place}</strong>
                        <br />
                        {s.travel} min travel → {time(arrival)}
                        {start > arrival ? " · opens " + time(start) : ""}
                        <br />
                        {wait} min queue + {s.duration} min service →{" "}
                        {time(cursor)}
                        <br />
                        {!s.weekdays.includes(date.getDay())
                          ? "Closed this day"
                          : cursor > limit
                            ? cursor - limit + " min late"
                            : limit - cursor + " min spare"}{" "}
                        · cutoff {time(limit)}
                      </div>
                    );
                  });
                })()}
              </details>
            )}
          </section>
        </div>
        <section id="tools">
          <div className="choices tabs">
            {["Route", "What if?", "Documents", "Offices", "New goal"].map(
              (t) => (
                <button key={t} aria-pressed={tab === t} onClick={() => go(t)}>
                  {t}
                </button>
              ),
            )}
          </div>
          <div className="workspace">
            <div className="left">
              {tab !== "Route" && tab !== "New goal" && (
                <div className="feedback" role="status">
                  {reason ||
                    (finish
                      ? "Same-day finish at " + time(finish.finish)
                      : "Check office rules")}{" "}
                  <button
                    className="quiet"
                    onClick={() => window.scrollTo(0, 0)}
                  >
                    Review result ↑
                  </button>
                </div>
              )}
              {tab === "Route" && (
                <>
                  <div className="panel" id="timeline">
                    <div className="panel-head">
                      <h2>Recommended timeline</h2>
                      <button
                        className="quiet"
                        disabled={!finish}
                        onClick={exportPlan}
                      >
                        ↓ Export
                      </button>
                    </div>
                    {plan.slots.length ? (
                      <div className="timeline">
                        {plan.slots.map((s, i) => {
                          const step = journey.steps.find(
                            (x) => x.id === s.id,
                          )!;
                          return (
                            <React.Fragment key={s.id}>
                              {(i === 0 || plan.slots[i - 1].day !== s.day) && (
                                <div className="day-label">
                                  VISIT ·{" "}
                                  {new Date(
                                    new Date(
                                      journey.date + "T12:00:00",
                                    ).getTime() +
                                      s.day * 86400000,
                                  ).toLocaleDateString("en-IN", {
                                    weekday: "short",
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </div>
                              )}
                              <div className="timeline-item">
                                <span className="timeline-dot" />
                                <div>
                                  <div className="timeline-time">
                                    {time(s.start)} – {time(s.finish)}
                                  </div>
                                  <strong>{step.name}</strong>
                                  <small>
                                    {step.place} · {s.travel} min travel ·{" "}
                                    {step.delay + journey.extraDelay} min queue
                                    · {step.duration} min service
                                  </small>
                                  {step.requires.length > 0 && (
                                    <small className="dependency">
                                      After{" "}
                                      {step.requires
                                        .map(
                                          (r) =>
                                            journey.steps.find(
                                              (x) => x.id === r,
                                            )?.name,
                                        )
                                        .join(" + ")}
                                    </small>
                                  )}
                                </div>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="empty">
                        <span>!</span>
                        <p>No feasible route yet. Fix the blockers below.</p>
                      </div>
                    )}
                    {(plan.missing.length > 0 || plan.blocked.length > 0) && (
                      <div className="alerts">
                        <h3>Blockers</h3>
                        {plan.missing.map((m) => (
                          <p key={m.step}>
                            Missing {m.docs.join(", ")} for {m.step}
                          </p>
                        ))}
                        {plan.blocked.map((b) => (
                          <p key={b}>{b}</p>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
              {tab === "Documents" && (
                <>
                  <div className="panel">
                    <div className="panel-head">
                      <h2>Document readiness</h2>
                      <span className="pill">
                        {allDocs.filter((x) => journey.docs.includes(x)).length}
                        /{allDocs.length} ready
                      </span>
                    </div>
                    {allDocs.length === 0 ? (
                      <p className="sub">
                        No documents specified. Add requirements in a stop's
                        editor.
                      </p>
                    ) : (
                      allDocs.map((d) => (
                        <label className="checkline doc" key={d}>
                          <input
                            type="checkbox"
                            checked={journey.docs.includes(d)}
                            onChange={(e) =>
                              update({
                                docs: e.target.checked
                                  ? [...journey.docs, d]
                                  : journey.docs.filter((x) => x !== d),
                              })
                            }
                          />
                          <span>{d}</span>
                          <small>
                            {journey.docs.includes(d) ? "Ready" : "Missing"}
                          </small>
                        </label>
                      ))
                    )}
                    <div className="extras">
                      {journey.docs
                        .filter((d) => !allDocs.includes(d))
                        .map((d) => (
                          <div className="checkline doc" key={d}>
                            <span>{d}</span>
                            <small>Extra</small>
                            <button
                              className="quiet"
                              onClick={() =>
                                update({
                                  docs: journey.docs.filter((x) => x !== d),
                                })
                              }
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                    </div>
                    <div className="inline-input">
                      <input
                        aria-label="Additional document"
                        value={customDoc}
                        onChange={(e) => setCustomDoc(e.target.value)}
                        placeholder="Additional document you have"
                      />
                      <button
                        className="quiet"
                        onClick={() => {
                          if (customDoc.trim()) {
                            update({
                              docs: [
                                ...new Set([...journey.docs, customDoc.trim()]),
                              ],
                            });
                            setCustomDoc("");
                            setToast("Added to your document list");
                          }
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </>
              )}
              {tab === "Offices" && (
                <>
                  {generated && (
                    <div className="inline-note">
                      Draft only. Review locations, documents, hours and
                      prerequisites.
                    </div>
                  )}
                  <div className="panel">
                    <div className="panel-head">
                      <h2>Stops & dependencies</h2>
                      <button className="quiet" onClick={addStop}>
                        + Add stop
                      </button>
                    </div>
                    <p className="sub">
                      Illustrative hours and travel estimates — verify and
                      adjust.
                    </p>
                    {journey.steps.map((s, i) => (
                      <div className="step" key={s.id} id={"edit-" + s.id}>
                        <div className="step-top">
                          <span className="step-index">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <div className="step-detail">
                            <strong>{s.name}</strong>
                            <small>
                              {s.place} · {time(s.open)}–{time(s.close)}
                            </small>
                          </div>
                          <button
                            className="iconbtn"
                            aria-label={"Edit " + s.name}
                            onClick={() =>
                              setEditing(editing === s.id ? null : s.id)
                            }
                          >
                            {editing === s.id ? "×" : "✎"}
                          </button>
                        </div>
                        {editing === s.id && (
                          <div className="editor">
                            <label>
                              Task
                              <input
                                value={s.name}
                                onChange={(e) =>
                                  updateStep(s.id, { name: e.target.value })
                                }
                              />
                            </label>
                            <label>
                              Location
                              <input
                                value={s.place}
                                onChange={(e) =>
                                  updateStep(s.id, { place: e.target.value })
                                }
                              />
                            </label>
                            <div className="form-grid">
                              <label>
                                Opens
                                <input
                                  type="time"
                                  value={clock(s.open)}
                                  onChange={(e) =>
                                    updateStep(s.id, {
                                      open: parseTime(e.target.value),
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Closes
                                <input
                                  type="time"
                                  value={clock(s.close)}
                                  onChange={(e) =>
                                    updateStep(s.id, {
                                      close: parseTime(e.target.value),
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Visit (min)
                                <input
                                  type="number"
                                  min="1"
                                  max="600"
                                  value={s.duration}
                                  onChange={(e) =>
                                    updateStep(s.id, {
                                      duration: Number(e.target.value),
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Travel (min)
                                <input
                                  type="number"
                                  min="0"
                                  max="300"
                                  value={s.travel}
                                  onChange={(e) =>
                                    updateStep(s.id, {
                                      travel: Math.max(
                                        0,
                                        Number(e.target.value),
                                      ),
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Wait (min)
                                <input
                                  type="number"
                                  min="0"
                                  max="300"
                                  value={s.delay}
                                  onChange={(e) =>
                                    updateStep(s.id, {
                                      delay: Math.max(
                                        0,
                                        Number(e.target.value),
                                      ),
                                    })
                                  }
                                />
                              </label>
                            </div>
                            <label>
                              Documents (comma separated)
                              <input
                                defaultValue={s.documents.join(", ")}
                                onBlur={(e) =>
                                  updateStep(s.id, {
                                    documents: e.target.value
                                      .split(",")
                                      .map((x) => x.trim())
                                      .filter(Boolean),
                                  })
                                }
                              />
                            </label>
                            <div className="muted">Must complete first</div>
                            {journey.steps
                              .filter((x) => x.id !== s.id)
                              .map((x) => (
                                <label className="checkline" key={x.id}>
                                  <input
                                    type="checkbox"
                                    checked={s.requires.includes(x.id)}
                                    onChange={(e) =>
                                      updateStep(s.id, {
                                        requires: e.target.checked
                                          ? [...s.requires, x.id]
                                          : s.requires.filter(
                                              (y) => y !== x.id,
                                            ),
                                      })
                                    }
                                  />
                                  {x.name}
                                </label>
                              ))}
                            <div className="muted">Open days</div>
                            <div className="days">
                              {["S", "M", "T", "W", "T", "F", "S"].map(
                                (d, i) => (
                                  <button
                                    key={i}
                                    aria-label={"Weekday " + i}
                                    className={
                                      s.weekdays.includes(i) ? "active" : ""
                                    }
                                    onClick={() =>
                                      updateStep(s.id, {
                                        weekdays: s.weekdays.includes(i)
                                          ? s.weekdays.filter((x) => x !== i)
                                          : [...s.weekdays, i],
                                      })
                                    }
                                  >
                                    {d}
                                  </button>
                                ),
                              )}
                            </div>
                            <button
                              className="danger-btn"
                              onClick={() => {
                                update({
                                  steps: journey.steps
                                    .filter((x) => x.id !== s.id)
                                    .map((x) => ({
                                      ...x,
                                      requires: x.requires.filter(
                                        (y) => y !== s.id,
                                      ),
                                    })),
                                  closed: journey.closed.filter(
                                    (x) => x !== s.id,
                                  ),
                                });
                                setEditing(null);
                              }}
                            >
                              Remove stop
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
              {tab === "What if?" && (
                <>
                  <div className="panel">
                    <div className="panel-head">
                      <h2>What if something changes?</h2>
                      <button
                        className="quiet"
                        onClick={() => update({ extraDelay: 0, closed: [] })}
                      >
                        Reset
                      </button>
                    </div>
                    <label className="range-label">
                      Extra waiting per stop{" "}
                      <strong>{journey.extraDelay} min</strong>
                      <input
                        type="range"
                        aria-label="Extra waiting per stop"
                        min="0"
                        max="120"
                        step="15"
                        value={journey.extraDelay}
                        onChange={(e) =>
                          update({ extraDelay: Number(e.target.value) })
                        }
                      />
                    </label>
                    <p className="sub">Simulate an unexpected closure:</p>
                    <div className="closure-list">
                      {journey.steps.map((s) => (
                        <button
                          className={
                            journey.closed.includes(s.id)
                              ? "closed active"
                              : "closed"
                          }
                          key={s.id}
                          onClick={() =>
                            update({
                              closed: journey.closed.includes(s.id)
                                ? journey.closed.filter((x) => x !== s.id)
                                : [...journey.closed, s.id],
                            })
                          }
                        >
                          {journey.closed.includes(s.id) ? "×" : "○"} {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {tab === "New goal" && (
                <section className="panel">
                  <h2>What do you need to do?</h2>
                  <p className="sub">
                    Describe the goal without personal details. A new draft
                    replaces the current route.
                  </p>
                  <textarea
                    aria-label="Describe your goal"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                  <button
                    className="primary"
                    disabled={busy || !prompt.trim()}
                    onClick={() => create(false)}
                  >
                    Build with rules
                  </button>
                  <p className="sub">
                    Matches sample keywords or splits tasks separated by “then”.
                    Review all suggested steps.
                  </p>
                  {ai ? (
                    <button
                      className="primary"
                      disabled={busy || !prompt.trim()}
                      onClick={() => create(true)}
                    >
                      {busy ? "Working…" : "Draft with on-device AI"}
                    </button>
                  ) : (
                    <p className="fine">
                      Generative drafting requires a browser with an installed
                      LanguageModel. Only rules are available here.
                    </p>
                  )}
                </section>
              )}
            </div>
            <div className="right">
              <div className="panel">
                <div className="panel-head">
                  <h2>Your availability</h2>
                  <span className="muted">Local time</span>
                </div>
                <div className="form-grid">
                  <label>
                    Date
                    <input
                      type="date"
                      value={journey.date}
                      onChange={(e) => update({ date: e.target.value })}
                    />
                  </label>
                  <label>
                    Start
                    <input
                      type="time"
                      value={clock(journey.start)}
                      onChange={(e) =>
                        update({ start: parseTime(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Finish by
                    <input
                      type="time"
                      value={clock(journey.end)}
                      onChange={(e) =>
                        update({ end: parseTime(e.target.value) })
                      }
                    />
                  </label>
                </div>
              </div>
              <div className="panel">
                <h2>How the check works</h2>
                <p className="sub">
                  We try permitted visit orders over seven days. Each stop
                  includes travel, waiting and service. A missing document
                  blocks dependent offices. Office hours are examples, so
                  confirm them before travel.
                </p>
                <button className="quiet" onClick={() => go("What if?")}>
                  Test a delay or closure →
                </button>
              </div>
              {tab === "Route" && (
                <>
                  <div className="panel verify">
                    <h2>Before you go</h2>
                    <p>
                      This prototype uses editable assumptions, not verified
                      office data. Confirm working hours, appointments, document
                      requirements and travel with the actual service provider.
                    </p>
                    <label className="checkline">
                      <input
                        type="checkbox"
                        checked={confirmData}
                        onChange={(e) => setConfirmData(e.target.checked)}
                      />{" "}
                      I have checked these assumptions myself.
                    </label>
                    <button
                      className="primary full"
                      disabled={!confirmData || plan.verdict === "blocked"}
                      onClick={exportPlan}
                    >
                      Save checked plan
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
      <footer>
        <span>AccessWindow · Vibe-A-Thon 2026 prototype</span>
        <span>
          Independent demo · not affiliated with any government office
        </span>
      </footer>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
function Root(){const [custom,C]=useState(false);return custom?<><button className="back" onClick={()=>C(false)}>← Service check</button><App/></>:<Desk custom={()=>C(true)}/>}createRoot(document.getElementById("root")!).render(<Root/>);
