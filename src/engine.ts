export type Step = {
  id: string;
  name: string;
  place: string;
  open: number;
  close: number;
  duration: number;
  travel: number;
  delay: number;
  requires: string[];
  documents: string[];
  weekdays: number[];
};
export type Journey = {
  steps: Step[];
  docs: string[];
  date: string;
  start: number;
  end: number;
  extraDelay: number;
  closed: string[];
};
export type Slot = {
  id: string;
  day: number;
  start: number;
  finish: number;
  travel: number;
};
export type Plan = {
  slots: Slot[];
  missing: { step: string; docs: string[] }[];
  blocked: string[];
  days: number;
  totalMinutes: number;
  verdict: "feasible" | "multi-day" | "blocked";
};
export const time = (n: number) => {
  const h = Math.floor(n / 60) % 24;
  return `${h % 12 || 12}:${String(n % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
export const parseTime = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
export const clock = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const weekdays = [1, 2, 3, 4, 5];
export const samples: Record<
  string,
  { title: string; text: string; steps: Step[]; docs: string[] }
> = {
  scholarship: {
    title: "Scholarship verification",
    text: "I need to complete a scholarship document verification: get my college enrollment letter, get my income certificate verified, then submit the scholarship file.",
    docs: ["Photo ID", "Application form"],
    steps: [
      {
        id: "college",
        name: "Collect enrollment letter",
        place: "College administration",
        open: 540,
        close: 750,
        duration: 25,
        travel: 20,
        delay: 0,
        requires: [],
        documents: ["Photo ID"],
        weekdays,
      },
      {
        id: "income",
        name: "Verify income certificate",
        place: "Verification counter",
        open: 600,
        close: 780,
        duration: 35,
        travel: 45,
        delay: 60,
        requires: [],
        documents: ["Photo ID"],
        weekdays,
      },
      {
        id: "submit",
        name: "Submit scholarship file",
        place: "Scholarship desk",
        open: 660,
        close: 840,
        duration: 30,
        travel: 40,
        delay: 0,
        requires: ["college", "income"],
        documents: ["Application form"],
        weekdays,
      },
    ],
  },
  permit: {
    title: "Community event permit",
    text: "I need an event venue confirmation, a local permit and a final event submission.",
    docs: ["Photo ID", "Event plan"],
    steps: [
      {
        id: "venue",
        name: "Confirm venue availability",
        place: "Venue administration",
        open: 540,
        close: 720,
        duration: 25,
        travel: 20,
        delay: 0,
        requires: [],
        documents: ["Event plan"],
        weekdays,
      },
      {
        id: "permit",
        name: "Collect local permit",
        place: "Permit counter",
        open: 600,
        close: 780,
        duration: 40,
        travel: 35,
        delay: 60,
        requires: ["venue"],
        documents: ["Photo ID"],
        weekdays,
      },
      {
        id: "file",
        name: "File event permit",
        place: "Community office",
        open: 780,
        close: 960,
        duration: 20,
        travel: 30,
        delay: 0,
        requires: ["permit"],
        documents: ["Event plan"],
        weekdays,
      },
    ],
  },
  academic: {
    title: "Academic document chain",
    text: "I need my college transcript, document copies and university verification before submitting my application.",
    docs: ["Photo ID", "Student ID"],
    steps: [
      {
        id: "transcript",
        name: "Collect transcript",
        place: "College records office",
        open: 540,
        close: 720,
        duration: 30,
        travel: 25,
        delay: 0,
        requires: [],
        documents: ["Student ID"],
        weekdays,
      },
      {
        id: "copy",
        name: "Prepare document copies",
        place: "Document center",
        open: 540,
        close: 1020,
        duration: 15,
        travel: 15,
        delay: 0,
        requires: ["transcript"],
        documents: [],
        weekdays,
      },
      {
        id: "verify",
        name: "Get documents verified",
        place: "University counter",
        open: 600,
        close: 780,
        duration: 35,
        travel: 45,
        delay: 0,
        requires: ["copy"],
        documents: ["Photo ID"],
        weekdays,
      },
    ],
  },
};
export function mockAI(text: string): {
  steps: Step[];
  docs: string[];
  label: string;
} {
  const t = text.toLowerCase();
  let key =
    t.includes("scholarship") || t.includes("income certificate")
      ? "scholarship"
      : t.includes("permit") || t.includes("event")
        ? "permit"
        : t.includes("transcript") ||
            t.includes("academic") ||
            t.includes("university")
          ? "academic"
          : "";
  if (key)
    return {
      steps: structuredClone(samples[key].steps),
      docs: [...samples[key].docs],
      label: samples[key].title,
    };
  const parts = text
    .split(/\n|;|,\s*then\s+|\s+then\s+|\s*→\s*/i)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 6);
  return {
    label: "Custom journey",
    docs: [],
    steps: parts.map((p, i) => ({
      id: "custom" + i,
      name: p.replace(/^i need to\s+/i, "").slice(0, 100),
      place: "Confirm location",
      open: 540,
      close: 1020,
      duration: 30,
      travel: 20,
      delay: 0,
      requires: i ? ["custom" + (i - 1)] : [],
      documents: [],
      weekdays,
    })),
  };
}
function weekday(date: string, day: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + day);
  return d.getDay();
}
export function solve(j: Journey): Plan {
  const missing = j.steps.flatMap((s) => {
    const docs = s.documents.filter((x) => !j.docs.includes(x));
    return docs.length ? [{ step: s.name, docs }] : [];
  });
  const ids = new Set(j.steps.map((s) => s.id));
  const invalid = j.steps.filter(
    (s) =>
      s.requires.some((r) => !ids.has(r)) ||
      !Number.isFinite(s.open + s.close + s.travel + s.delay) ||
      s.close <= s.open ||
      s.duration <= 0 ||
      !Number.isFinite(s.duration) ||
      s.duration + s.delay + j.extraDelay > s.close - s.open,
  );
  const closed = j.steps.filter((s) => j.closed.includes(s.id));
  if (!Number.isFinite(j.start) || !Number.isFinite(j.end) || !j.date)
    return {
      slots: [],
      missing,
      blocked: ["Enter a date, start and finish time."],
      days: 0,
      totalMinutes: 0,
      verdict: "blocked",
    };
  if (
    !j.steps.length ||
    missing.length ||
    invalid.length ||
    closed.length ||
    j.end <= j.start ||
    !Number.isFinite(Date.parse(j.date))
  )
    return {
      slots: [],
      missing,
      blocked: [
        ...invalid.map(
          (s) => s.name + ": check hours, queue length and prerequisites",
        ),
        ...closed.map((s) => s.name + ": marked unavailable"),
        ...(j.end <= j.start ? ["Invalid availability window"] : []),
        ...(!j.steps.length ? ["Add at least one stop"] : []),
      ],
      days: 0,
      totalMinutes: 0,
      verdict: "blocked",
    };
  let best: Slot[] | null = null;
  let bestScore = Infinity;
  function walk(done: Slot[], day: number, cursor: number) {
    if (done.length === j.steps.length) {
      const score = day * 1440 + cursor;
      if (score < bestScore) {
        best = done;
        bestScore = score;
      }
      return;
    }
    if (day > 6 || day * 1440 + cursor >= bestScore) return;
    for (const s of j.steps) {
      if (
        done.some((x) => x.id === s.id) ||
        !s.requires.every((r) => done.some((x) => x.id === r))
      )
        continue;
      for (let d = day; d < 7; d++) {
        if (!s.weekdays.includes(weekday(j.date, d))) continue;
        let start = Math.max(
          s.open,
          (d === day ? cursor : j.start) + s.travel,
          j.start,
        );
        let finish = start + s.duration + s.delay + j.extraDelay;
        if (finish <= Math.min(s.close, j.end)) {
          walk(
            [...done, { id: s.id, day: d, start, finish, travel: s.travel }],
            d,
            finish,
          );
          break;
        }
      }
    }
  }
  walk([], 0, j.start);
  const slots: Slot[] = best ?? [];
  if (!slots.length)
    return {
      slots,
      missing,
      blocked: [
        "No valid schedule in the next seven days. Check dependencies, opening hours, visit duration and travel.",
      ],
      days: 0,
      totalMinutes: 0,
      verdict: "blocked",
    };
  const days = new Set(slots.map((s) => s.day)).size;
  return {
    slots,
    missing,
    blocked: [],
    days,
    totalMinutes: slots.reduce((n, s) => n + s.finish - s.start + s.travel, 0),
    verdict: days === 1 ? "feasible" : "multi-day",
  };
}

// Earlier departure cannot hurt: a visitor can wait for any counter to open.
export function inspect(j: Journey) {
  const plan = solve(j);
  const fits = (p: Plan) => p.slots.at(-1)?.day === 0;
  const repair = (k: Journey) => {
    if (fits(plan) && j.start === k.start) return null;
    let low = 0,
      high = k.start - 1,
      answer = null;
    while (low <= high) {
      const start = Math.floor((low + high) / 2),
        candidate = solve({ ...k, start });
      if (fits(candidate)) {
        answer = { start, plan: candidate };
        low = start + 1;
      } else high = start - 1;
    }
    return answer;
  };
  const fix =
    plan.verdict === "blocked" || !Number.isInteger(j.start) ? null : repair(j);
  let reason = "";
  if (plan.missing.length)
    reason = plan.missing
      .map((m) => m.step + " needs " + m.docs.join(", "))
      .join(". ");
  else if (plan.blocked.length) reason = plan.blocked.join(" ");
  else {
    let cursor = j.start;
    for (const slot of fix?.plan.slots ?? plan.slots) {
      const s = j.steps.find((x) => x.id === slot.id)!;
      const start = Math.max(cursor + s.travel, s.open),
        finish = start + s.delay + j.extraDelay + s.duration,
        limit = Math.min(s.close, j.end);
      if (!s.weekdays.includes(weekday(j.date, 0))) {
        reason = s.place + " is closed on the selected day.";
        break;
      }
      if (finish > limit) {
        reason =
          s.place +
          " would finish at " +
          time(finish) +
          " on this route, " +
          (finish - limit) +
          " min after " +
          (limit === j.end ? "your cutoff" : "closing") +
          " at " +
          time(limit) +
          ".";
        break;
      }
      cursor = finish;
    }
  }
  return { plan, fix, reason, sameDay: fits(plan) };
}
