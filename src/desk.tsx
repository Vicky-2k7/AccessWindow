import { Papers, Admin } from "./extras.tsx";
import React, { useState } from "react";
import {
  services,
  reviewed,
  analyse,
  defaults,
  solveCase,
  retrieve,
  modes,
} from "./civic.ts";
import { time, parseTime, clock } from "./engine.ts";
import "./desk.css";
const stamp = (n: number) =>
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][Math.floor(n / 1440)] +
  " " +
  time(n % 1440);
const goals = [
  "I want to apply for an educational scholarship",
  "I lost my driving licence",
  "I need an income certificate",
  "I need to register a small business",
];
export function Desk({ custom }: { custom: () => void }) {
  const [q, Q] = useState(goals[0]),
    [id, I] = useState(0),
    [mode, M] = useState(0),
    [opt, U] = useState(defaults),
    [tab, T] = useState("Journey"),
    [detail, D] = useState(1),
    [note, N] = useState(
      "Sample goal · run the AI check or choose another service",
    ),
    [offline, O] = useState(true),
    [busy, B] = useState(false),
    [focus, F] = useState(0);
  const [lang, L] = useState(0),
    [lite, Light] = useState(false),
    [simple, S] = useState(false),
    [marked, Mark] = useState<string[]>([]),
    [checking, C] = useState(false);
  const [state, change] = useState("sample"),
    [checks, count] = useState(0);
  function edit(value: string) {
    Q(value);
    change("draft");
    N("Choose a service below or submit your own wording.");
  }
  const speech =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;
  function voice() {
    if (!speech) return;
    try {
      const engine = new speech();
      engine.lang = ["en-IN", "hi-IN", "te-IN"][lang];
      engine.onresult = (e: any) => edit(e.results[0][0].transcript);
      engine.onerror = () => N("Microphone unavailable. Type your goal.");
      engine.start();
    } catch {
      N("Voice unavailable. Type your goal.");
    }
  }
  const s = services[id],
    missing = checking && s.docs.some((d) => !marked.includes(d)),
    result = solveCase(id, { ...opt, missing: missing || opt.missing }),
    plan = result.best[mode],
    base = result.baseline;
  const graph = analyse(
    s.tasks.map((_, i) => {
      const e = plan?.events.find((x) => x.i === i);
      return {
        id: i,
        needs: i === 2 ? [0, 1] : [],
        minutes: e ? e.end - e.at + e.travel : 0,
      };
    }),
  );
  function patch(o: Partial<typeof defaults>) {
    U({ ...opt, ...o });
  }
  async function run(value: string) {
    if (busy || !value.trim()) return;
    B(true);
    change("checking");
    N("Checking the four reviewed services…");
    Q(value);
    try {
      const r = await Promise.race([
        retrieve(value, offline),
        new Promise<"timeout">((resolve) =>
          setTimeout(() => resolve("timeout"), 4500),
        ),
      ]).then((v) => (v === "timeout" ? retrieve(value, true) : v));
      if (!r) {
        change("unknown");
        N(
          "No single supported service matched. Choose one of the four options or use Custom route.",
        );
        return;
      }
      change("found");
      count((v) => v + 1);
      requestAnimationFrame(() => document.getElementById("checked")?.focus());
      Mark([]);
      C(false);
      I(r.id);
      F(r.focus);
      N(r.mode + " · " + services[r.id].title);
      U(defaults);
      T("Journey");
      M(0);
      D(1);
    } finally {
      B(false);
    }
  }
  const tabs = [
    "Journey",
    "Compare",
    "What if?",
    "Documents",
    "Official sources",
    "Service analytics",
  ];
  const data = plan && base.events.length === 3;
  const diff = data ? Math.round((base.finish - plan.finish) / 6) / 10 : 0;
  const score = plan
    ? Math.max(
        0,
        100 - 15 - (checking ? 0 : 20) - Math.min(30, plan.conflicts * 10),
      )
    : 0;
  function download() {
    if (!plan) return;
    const content = [
      s.title,
      s.url,
      "Source review " + reviewed,
      "Simulated Mon–Sun. Confirm hours before travel.",
      ...s.facts,
      ...s.docs.map((d) => (marked.includes(d) ? "[x] " : "[ ] ") + d),
      ...plan.events.map(
        (e) =>
          stamp(e.at) +
          " – " +
          time(e.end) +
          " " +
          s.tasks[e.i] +
          " · " +
          e.mode,
      ),
      "Estimated travel ₹" + plan.cost,
    ].join("\n");
    const url = URL.createObjectURL(
        new Blob([content], { type: "text/plain" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = "AccessWindow-plan.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  return (
    <div className={"aw " + (simple ? "simple" : "")}>
      <header>
        <a className="brand" href="#home">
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
        <button onClick={custom}>Custom route ↗</button>
      </header>
      <main id="home">
        <div className="row">
          <select
            aria-label="Guidance language"
            onChange={(e) => L(+e.target.value)}
          >
            <option value="0">English</option>
            <option value="1">हिन्दी</option>
            <option value="2">తెలుగు</option>
          </select>
          <label>
            <input
              type="checkbox"
              checked={simple}
              onChange={() => S(!simple)}
            />{" "}
            Large print & guide
          </label>
          <label>
            <input
              type="checkbox"
              checked={lite}
              onChange={() => {
                Light(!lite);
                if (!lite) O(true);
              }}
            />{" "}
            Low data
          </label>
        </div>
        <div className="hero">
          <small>TELANGANA / PUBLIC SERVICE CHECK</small>
          <h1>
            {
              [
                "What could stop you at the counter?",
                "दफ़्तर जाने से पहले क्या जाँचें?",
                "కార్యాలయానికి వెళ్లే ముందు ఏం చూడాలి?",
              ][lang]
            }
          </h1>
          <p>
            <span lang={["en", "hi", "te"][lang]}>
              {
                [
                  "Describe your goal. Check the paperwork and see whether the trip fits your day.",
                  "अपना काम लिखें। दस्तावेज़ जाँचें और समय चुनें। ये समय केवल उदाहरण हैं।",
                  "మీ పని రాయండి. పత్రాలు తనిఖీ చేసి సమయం ఎంచుకోండి. ఇవి ఊహించిన సమయాలు మాత్రమే.",
                ][lang]
              }
            </span>
          </p>
          {simple && (
            <p>
              1. Pick a service. 2. Open Documents and tick what you have. 3.
              Confirm the office hours using Official sources.
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(q);
            }}
          >
            <input
              maxLength={240}
              aria-label="Public service goal"
              readOnly={busy}
              value={q}
              onChange={(e) => edit(e.target.value)}
            />
            <button className="solid" disabled={busy || !q.trim()}>
              {busy ? "Checking…" : ["Check with AI →", "जाँचें →", "తనిఖీ →"][lang]}
            </button>
          </form>
          {speech && !offline && !lite && (
            <button onClick={voice}>
              Speak goal · browser may send audio online
            </button>
          )}
          <div className="row">
            {services.map((x, i) => (
              <button
                disabled={busy}
                aria-pressed={i === id && ["sample", "found"].includes(state)}
                key={i}
                onClick={() => run(goals[i])}
              >
                {
                  [
                    x.title,
                    ["छात्रवृत्ति", "डुप्लिकेट लाइसेंस", "आय प्रमाण पत्र", "उद्यम पंजीकरण"][
                      i
                    ],
                    ["స్కాలర్‌షిప్", "నకలు లైసెన్స్", "ఆదాయ ధృవీకరణ", "ఉద్యమ నమోదు"][i],
                  ][lang]
                }
              </button>
            ))}
          </div>
          <div className="row">
            <label>
              <input
                type="checkbox"
                disabled={lite}
                checked={offline}
                onChange={() => O(!offline)}
              />{" "}
              Offline demo
            </label>
            <span role="status">{note}</span>
          </div>
        </div>
        {state === "unknown" && (
          <div className="surface" role="alert">
            <h2>We couldn’t verify that goal</h2>
            <p>
              “{q}” needs clarification or falls outside these four services.
              For example, specify a duplicate licence or income certificate. No
              route was generated.
            </p>
            <button onClick={custom}>Build my own route →</button>
          </div>
        )}
        {(state === "sample" || state === "found") && (
          <>
            {state === "found" && (
              <div
                className="live receipt"
                tabIndex={-1}
                role="status"
                id="checked"
                key={checks}
              >
                <strong>
                  ✓ Check {checks} complete · {s.title}
                </strong>
                <p>
                  “{q}” · {result.total} combinations tested.{" "}
                  {s.docs.length
                    ? s.docs.length + " checklist items."
                    : "See portal requirements."}
                </p>
                <button
                  onClick={() => {
                    T("Documents");
                    requestAnimationFrame(() =>
                      document.querySelector("#work")?.scrollIntoView(),
                    );
                  }}
                >
                  Review my documents ↓
                </button>
              </div>
            )}
            <div className="summary">
              <div>
                <small>{s.dept}</small>
                <h2>{s.title}</h2>
                <p>
                  {s.facts[focus]}{" "}
                  <a href={s.url} target="_blank" rel="noreferrer">
                    Official guidance ↗
                  </a>
                </p>
                <div
                  className="steps"
                  role="group"
                  aria-label="Prerequisites flow into filing"
                >
                  {graph.ordered.map(({ id: i, needs }) => (
                    <button
                      aria-pressed={detail === i}
                      onClick={() => D(i)}
                      key={i}
                    >
                      <small>
                        {needs.length ? "AFTER 1 + 2" : "CAN START NOW"}
                      </small>
                      <strong>
                        {i + 1}. {s.tasks[i]}
                      </strong>
                    </button>
                  ))}
                </div>
                <p>
                  <strong>{s.tasks[detail]} · </strong>
                  {detail === 2
                    ? "Both checks must finish before submission in this model."
                    : "Either check can start first. A single traveller does them in sequence."}{" "}
                  {plan && (
                    <>
                      Longest dependency chain by task time:{" "}
                      {graph.path.map((i) => i + 1).join(" → ")} (
                      {graph.minutes} min).
                    </>
                  )}
                </p>
                <button
                  onClick={() => {
                    T("Official sources");
                    requestAnimationFrame(() =>
                      document.querySelector("#work")?.scrollIntoView(),
                    );
                  }}
                >
                  Check requirements ↓
                </button>{" "}
                <span className="fine">
                  {checking
                    ? marked.length + " / " + s.docs.length + " checked"
                    : "Sample assumes documents ready"}
                </span>
              </div>
              <aside aria-live="polite">
                <small>SIMULATED WEEK · {modes[mode]}</small>
                <h2>
                  {plan ? "Finish " + stamp(plan.finish) : "No route fits"}
                </h2>
                {plan ? (
                  <>
                    <p>
                      {id === 0 &&
                      base.events.length === 3 &&
                      base.events[1].at >= 1440
                        ? "The income check misses noon. "
                        : ""}
                      {base.events.length === 3
                        ? base.conflicts
                          ? "Office-first finishes " + stamp(base.finish) + "."
                          : "Office-first finishes " + stamp(base.finish) + "."
                        : "The office-first route cannot finish this week."}{" "}
                      {plan.visits} {plan.visits === 1 ? "trip" : "trips"} · ₹
                      {plan.cost} travel.
                    </p>
                    {data && (
                      <div className="stats">
                        {[
                          [diff + " h", "Earlier"],
                          ["₹" + (base.cost - plan.cost), "Fare saved"],
                          [base.visits - plan.visits, "Trips avoided"],
                        ].map(([v, l]) => (
                          <span key={l}>
                            <b>{v}</b>
                            {l}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p>
                    {result.issues.join(" • ")}.{" "}
                    {missing
                      ? "Complete the Documents checklist."
                      : "Review your limits below."}
                  </p>
                )}
                {id !== 3 && (
                  <button
                    onClick={() => {
                      patch({ delay: opt.delay ? 0 : 30 });
                      T("Journey");
                    }}
                  >
                    {opt.delay
                      ? "Remove queue delay"
                      : "Add 30 min at counter 2"}
                  </button>
                )}{" "}
                <button
                  onClick={() => {
                    U(defaults);
                    C(false);
                    Mark([]);
                    M(0);
                    T("Journey");
                  }}
                >
                  Reset
                </button>
              </aside>
            </div>
            <div className="row menu">
              {tabs.map((t) => (
                <button
                  key={t}
                  aria-pressed={t === tab}
                  onClick={() => {
                    T(t);
                    requestAnimationFrame(() =>
                      document.querySelector("#work")?.scrollIntoView(),
                    );
                  }}
                >
                  {
                    [
                      t,
                      ["यात्रा", "तुलना", "बदलाव", "दस्तावेज़", "स्रोत", "विश्लेषण"][
                        tabs.indexOf(t)
                      ],
                      ["ప్రయాణం", "పోలిక", "మార్పులు", "పత్రాలు", "ఆధారాలు", "విశ్లేషణ"][
                        tabs.indexOf(t)
                      ],
                    ][lang]
                  }
                </button>
              ))}
            </div>
            <section className="surface" id="work">
              {tab === "What if?" && (
                <div role="status" className="live">
                  {plan
                    ? stamp(plan.finish) +
                      " · ₹" +
                      plan.cost +
                      " · " +
                      plan.visits +
                      " physical stops"
                    : result.issues.join(" · ")}{" "}
                  · {result.count} feasible combinations
                </div>
              )}

              {tab === "Documents" && (
                <>
                  <button onClick={() => C(!checking)}>
                    {checking
                      ? "Use sample readiness"
                      : "Require checked documents"}
                  </button>
                  <Papers
                    key={id}
                    id={id}
                    light={lite}
                    marked={marked}
                    toggle={(d) => {
                      C(true);
                      Mark(
                        marked.includes(d)
                          ? marked.filter((x) => x !== d)
                          : [...marked, d],
                      );
                    }}
                  />
                </>
              )}
              {tab === "Service analytics" && <Admin />}
              {tab === "Journey" && (
                <>
                  <h2>Your route · {modes[mode]}</h2>
                  {plan?.events.map((e) => (
                    <div className="event" key={e.i}>
                      <b>
                        {stamp(e.at)} – {time(e.end)}
                      </b>
                      <span>{s.tasks[e.i]}</span>
                      <span>
                        {e.mode} · {e.travel} min travel · {e.wait} min wait ·{" "}
                        {e.end - e.at - e.wait} min work
                      </span>
                    </div>
                  ))}
                  {!plan && (
                    <button onClick={() => T("What if?")}>Adjust limits</button>
                  )}
                  <div className="row">
                    <button disabled={!plan} onClick={download}>
                      Download offline plan ↓
                    </button>
                    <b>Feasibility {score}/100</b>
                  </div>
                  <p>
                    {!plan
                      ? "A blocker sets the score to zero."
                      : "Start at 100. Subtract 15 for estimated hours, 20 for unchecked paperwork and 10 per missed window (up to 30)."}{" "}
                    This is a planning checklist score, not a probability.
                  </p>
                  <p>
                    {result.count} of {result.total} orders and travel
                    combinations fit. Home means preparing or checking records
                    already held. Office hours, accessible rides, travel and
                    queue times are simulated. The route ends at filing, not
                    approval.
                  </p>
                  <details>
                    <summary>Show the original route and assumptions</summary>
                    {base.events.map((e) => (
                      <p key={e.i}>
                        {s.tasks[e.i]} · {stamp(e.at)} to {time(e.end)} ·{" "}
                        {e.mode}
                      </p>
                    ))}
                    <p>
                      The comparison visits both preparation counters in order.
                      Counter 1 closes at 1 PM and counter 2 at noon. An at-home
                      check of record 2 adds three hours for retrieval in this
                      example, except for Udyam. Weekend counters close. The
                      step-free ride costs ₹45 extra per trip and uses 60% of
                      the standard travel time. {base.issues.join(". ")}
                    </p>
                  </details>
                </>
              )}
              {tab === "Compare" && (
                <>
                  <h2>Choose a route</h2>
                  <p>
                    {data
                      ? "Compared with office-first: " +
                        (base.km - plan.km) +
                        " km avoided · " +
                        (base.conflicts - plan.conflicts) +
                        " fewer window conflicts."
                      : "No complete comparison available."}{" "}
                    Equal results mean the same route wins multiple goals.
                  </p>
                  {modes.map((m, i) => {
                    const a = result.best[i];
                    return (
                      <button
                        className="event"
                        key={i}
                        aria-pressed={mode === i}
                        disabled={!a}
                        onClick={() => M(i)}
                      >
                        <strong>{m}</strong>
                        {a ? (
                          <>
                            <span>
                              {stamp(a.finish)} · ₹{a.cost}
                            </span>
                            <span>
                              {a.visits} trips · {a.barriers} standard rides ·{" "}
                              {a.km} km
                            </span>
                          </>
                        ) : (
                          "No route"
                        )}
                      </button>
                    );
                  })}
                  <p>
                    Fastest minimizes completion time. Cost and trips minimize
                    their own totals. Accessible minimizes standard rides.
                    Deadline margin penalizes each missed window by one day
                    before comparing finish times.
                  </p>
                </>
              )}
              {tab === "What if?" && (
                <>
                  <h2>Test a change</h2>
                  <p>
                    Sample week starts Monday. Use the same daily hours each
                    day. The slot applies only to an in-person final submission.
                    Rejection simulates one extra day plus 30 minutes of rework.
                  </p>
                  <div className="fields">
                    {(
                      [
                        "start",
                        "end",
                        "slot",
                        "budget",
                        "deadline",
                        "travel",
                        "km",
                        "fare",
                        "delay",
                      ] as const
                    ).map((k, i) => (
                      <label key={k}>
                        {
                          [
                            "Available from",
                            "Finish by",
                            "Final appointment",
                            "Travel budget ₹",
                            "Deadline day (1–7)",
                            "Standard travel min",
                            "One-way km",
                            "Standard fare ₹",
                            "Counter 2 queue min",
                          ][i]
                        }
                        <input
                          type={i < 3 ? "time" : "number"}
                          value={i < 3 ? clock(opt[k]) : opt[k]}
                          onChange={(e) => {
                            if (i < 3 && !e.target.value) return;
                            patch({
                              [k]:
                                i < 3
                                  ? parseTime(e.target.value)
                                  : Math.min(
                                      k === "deadline" ? 7 : 100000,
                                      Math.max(
                                        k === "deadline" ? 1 : 0,
                                        Math.floor(+e.target.value),
                                      ),
                                    ),
                            });
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="row">
                    {(
                      [
                        "holiday",
                        "closed",
                        "rejected",
                        "missed",
                        "stepFree",
                        "missing",
                      ] as const
                    ).map((k, i) => (
                      <label key={k}>
                        <input
                          type="checkbox"
                          checked={opt[k]}
                          onChange={() => patch({ [k]: !opt[k] })}
                        />
                        {
                          [
                            "Monday holiday",
                            "Monday offices closed",
                            "Submission rejected",
                            "Miss Monday slot",
                            "Step-free travel only",
                            "Missing prerequisite",
                          ][i]
                        }
                      </label>
                    ))}
                  </div>
                </>
              )}
              {tab === "Official sources" && (
                <>
                  <h2>{s.dept}</h2>
                  {s.facts.map((f) => (
                    <p key={f}>{f}</p>
                  ))}
                  <p>
                    Bring or confirm:{" "}
                    {s.docs.join(", ") ||
                      "Check identifiers on the official portal"}
                    . Fees: {s.fee}. Processing time not verified.
                  </p>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    Open official requirements ↗
                  </a>
                  {id === 2 && (
                    <a href="https://ts.meeseva.telangana.gov.in/TSDeptPortal/UserInterface/Services.html">
                      {" "}
                      · MeeSeva list ↗
                    </a>
                  )}
                  <p>
                    Reviewed {reviewed}.{" "}
                    {Date.now() - Date.parse(reviewed) > 90 * 86400000
                      ? "Older than 90 days. Recheck before relying on it."
                      : ""}{" "}
                    This is a partial snapshot. Confirm appointments,
                    exceptions, holidays and current rules directly.
                  </p>
                </>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
