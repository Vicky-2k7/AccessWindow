export const reviewed = "2026-12-26";
export const services = [
  {
    title: "Post-matric scholarship",
    dept: "Telangana ePASS • Fresh 2026–27",
    url: "https://telanganaepass.cgg.gov.in/FreshRegistration202627.do",
    examples: [
      "apply for educational scholarship epass student financial aid",
      "college tuition fee reimbursement post matric scholarship grant",
      "విద్యార్థి ఉపకార వేతనం స్కాలర్‌షిప్ छात्रवृत्ति स्कॉलरशिप",
    ],
    tasks: ["Check study records", "Check income certificate", "File on ePASS"],
    docs: [
      "SSC details",
      "Aadhaar",
      "Photo",
      "Study records",
      "Caste certificate",
      "Income certificate",
      "OTP phone",
    ],
    facts: [
      "Fresh applicants need seven consecutive years of study records and a MeeSeva income certificate issued after 1 April 2025.",
      "Check the bank passbook requirement (EBC exception) and include a CET allotment order for CET courses.",
      "Your college must confirm the application. Check whether your category is open before filing.",
    ],
    fee: "Check with ePASS",
    online: true,
  },
  {
    title: "Duplicate driving licence",
    dept: "Telangana Transport",
    url: "https://www.transport.telangana.gov.in/html/driving-licence-duplicate.html",
    examples: [
      "lost my driving licence replace duplicate license",
      "damaged missing driver card dl photo destroyed torn licence lost",
      "డ్రైవింగ్ లైసెన్స్ పోయింది लाइसेंस खो गया ड्राइविंग",
    ],
    tasks: ["Record the loss", "Prepare Form LLD", "Visit licensing office"],
    docs: ["Form LLD"],
    facts: [
      "Loss, damage or a photo requiring replacement are listed reasons for a duplicate.",
      "For loss, bring attested photocopies if available. Bring the damaged original if available.",
      "The department links online slot booking. Confirm the counter visit directly.",
    ],
    fee: "Prescribed fee and user charges, amount unconfirmed",
    online: false,
  },
  {
    title: "Income certificate",
    dept: "Telangana Revenue • MeeSeva",
    url: "https://www.telangana.gov.in/services/public-utility-forms/",
    examples: [
      "obtain income certificate revenue proof earnings family salary",
      "apply meeseva income certificate",
      "ఆదాయ ధృవీకరణ పత్రం आय प्रमाण पत्र",
    ],
    tasks: [
      "Find the income form",
      "Confirm local requirements",
      "Submit at MeeSeva",
    ],
    docs: ["Income application form"],
    facts: [
      "The state lists the income certificate application form.",
      "MeeSeva lists income certificates under revenue services. Confirm local supporting documents and eligibility before travel.",
      "Only the form is linked here. Online completion is unverified.",
    ],
    fee: "Confirm with MeeSeva",
    online: false,
  },
  {
    title: "Udyam registration",
    dept: "Ministry of MSME • India",
    url: "https://udyamregistration.gov.in/",
    examples: [
      "register a small business msme start company udyam enterprise",
      "udyam registration small industry micro business",
      "చిన్న వ్యాపారం నమోదు उद्योग व्यापार पंजीकरण",
    ],
    tasks: [
      "Check enterprise category",
      "Prepare business details",
      "Register on Udyam",
    ],
    docs: [],
    facts: [
      "Udyam is paperless and uses self-declaration. Use the official portal directly.",
      "Check the current MSME classification and identifier requirements there.",
      "This covers MSME registration only. Other registrations may apply.",
    ],
    fee: "₹0 for Udyam registration",
    online: true,
  },
];
const split = (s: string) =>
  s
    .toLowerCase()
    .match(/[\p{L}\p{M}]+/gu)
    ?.filter(
      (t) =>
        ![
          "i",
          "a",
          "the",
          "apply",
          "need",
          "for",
          "to",
          "my",
          "want",
          "get",
          "an",
          "me",
          "of",
        ].includes(t),
    ) ?? [];
// Multinomial naive Bayes with Laplace smoothing, trained locally.
const train = services.map((s) => s.examples.flatMap(split)),
  vocab = new Set(train.flat());
export function classify(q: string) {
  const normalized = q
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[-_]/g, " ")
    .replace(/\bschol[ae]r\s*ship(s)?\b/g, "scholarship")
    .replace(/\blicen[cs]e(s)?\b/g, "licence")
    .replace(/\binc[o0]me\b/g, "income");
  const signals = [
    /\b(scholarship|epass|post matric|tuition|financial aid|fee reimbursement)\b|వేతనం|స్కాలర్|छात्रवृत्ति|स्कॉलरशिप/,
    /\b(dl|driving|driver|licence)\b|డ్రైవింగ్|లైసెన్స్|लाइसेंस|ड्राइविंग/,
    /\b(income|earnings|salary)\b|ఆదాయ|आय\s*प्रमाण/,
    /\b(udyam|msme|small business|micro enterprise|register (a |my )?business)\b|వ్యాపారం|उद्योग|व्यापार/,
  ].map((pattern) => pattern.test(normalized));
  if (
    /\b(birth|death|caste|marriage|domicile|residence) certificate\b|\bpassport\b/.test(
      normalized,
    ) &&
    !signals[0]
  )
    return -1;
  if (
    signals[1] &&
    /\b(renew|renewal|new|first|learner|international)\b/.test(normalized) &&
    !/lost|damaged|duplicate/.test(normalized)
  )
    return -1;
  if (signals[0] && signals[2] && !signals[1] && !signals[3]) {
    if (
      /income (certificate|proof) for (a |my )?(scholarship|epass)/.test(
        normalized,
      )
    )
      return 2;
    if (
      /(scholarship|epass).*\b(with|using|without)\b.*income/.test(normalized)
    )
      return 0;
    return -1;
  }
  if (signals.filter(Boolean).length !== 1) return -1;
  const terms = split(normalized).filter((t) => vocab.has(t));
  if (!terms.length) return -1;
  const scores = train.map((doc) =>
    terms.reduce(
      (n, t) =>
        n +
        Math.log(
          (1 + doc.filter((x) => x === t).length) / (doc.length + vocab.size),
        ),
      0,
    ),
  );
  scores[signals.indexOf(true)] += Math.log(64);
  const high = Math.max(...scores);
  return scores.filter((s) => high - s < 0.15).length === 1
    ? scores.indexOf(high)
    : -1;
}
export async function retrieve(
  goal: string,
  offline = false,
  model = (globalThis as any).LanguageModel,
) {
  const id = classify(goal);
  if (id < 0) return null;
  const s = services[id],
    fallback = {
      id,
      focus: 0,
      mode: "Local AI · Naive Bayes + reviewed records",
    };
  if (offline || !model) return fallback;
  try {
    if ((await model.availability()) !== "available") return fallback;
    const session = await model.create();
    try {
      const result = await session.prompt(
        "Rank the most relevant verified fact for this goal. Return only its zero-based integer index. Facts: " +
          JSON.stringify(s.facts) +
          " Goal: " +
          goal,
      );
      if (/^[012]$/.test(result.trim()))
        return {
          id,
          focus: Number(result),
          mode: "Local AI + on-device generative retrieval",
        };
    } finally {
      session.destroy();
    }
  } catch {}
  return fallback;
}
export type Node = { id: number; needs: number[]; minutes: number };
export function analyse(nodes: Node[]) {
  const ordered: Node[] = [],
    depth: number[] = [],
    cost: number[] = [],
    prev: number[] = [];
  if (nodes.some((n) => n.needs.some((x) => !nodes.some((a) => a.id === x))))
    throw Error("Missing prerequisite");
  while (ordered.length < nodes.length) {
    const ready = nodes.filter(
      (n) => !ordered.includes(n) && n.needs.every((x) => cost[x] != null),
    );
    if (!ready.length) throw Error("Circular dependency");
    for (const n of ready) {
      const p = [...n.needs].sort((a, b) => cost[b] - cost[a])[0];
      depth[n.id] = (depth[p] ?? -1) + 1;
      cost[n.id] = (cost[p] ?? 0) + n.minutes;
      prev[n.id] = p;
      ordered.push(n);
    }
  }
  const path: number[] = [];
  let cursor = ordered.slice().sort((a, b) => cost[b.id] - cost[a.id])[0]?.id;
  while (cursor != null) {
    path.unshift(cursor);
    cursor = prev[cursor];
  }
  return { ordered, depth, path, minutes: cost[path.at(-1)!] ?? 0 };
}
export const defaults = {
  start: 600,
  end: 1020,
  deadline: 2,
  budget: 400,
  travel: 35,
  delay: 0,
  holiday: false,
  closed: false,
  rejected: false,
  missed: false,
  stepFree: false,
  missing: false,
  km: 6,
  fare: 60,
  slot: 780,
};
export type Options = typeof defaults;
export const modes = [
  "Fastest",
  "Lowest cost",
  "Fewest visits",
  "Accessible",
  "Deadline margin",
];
export function solveCase(id: number, o: Options) {
  const service = services[id],
    allWeb = id === 3;
  const choices = (i: number) =>
    allWeb ? [0] : i === 2 ? (service.online ? [0] : [1, 2]) : [1, 2, 0];
  // 0 = at home, 1 = counter, 2 = accessible express trip. All timing is hypothetical.
  function evaluate(routes: number[], order: number[]) {
    let cursor = o.start,
      cost = 0,
      visits = 0,
      km = 0,
      barriers = 0,
      effort = 0,
      conflicts = 0;
    const events = [] as {
      i: number;
      at: number;
      end: number;
      mode: string;
      wait: number;
      travel: number;
    }[];
    const issues: string[] = [];
    if (o.missing) issues.push("Missing prerequisite");
    if (o.end <= o.start) issues.push("Check your available hours");
    for (const i of order) {
      const r = routes[i],
        inPerson = r !== 0;
      if (inPerson) {
        visits++;
        cost += o.fare + (r === 2 ? 45 : 0);
        km += o.km;
        if (r === 1) barriers++;
      }
      const travel =
        r === 1 ? o.travel : r === 2 ? Math.ceil(o.travel * 0.6) : 0;
      const work =
        (inPerson ? [35, 45, 30][i] : [25, 30, 20][i]) +
        (i === 2 && o.rejected ? 30 : 0);
      const wait =
        (inPerson && i === 1 ? o.delay : 0) +
        (i === 1 && !inPerson && !allWeb ? 180 : 0);
      const opening = inPerson ? (i === 2 ? o.slot : 540) : 0,
        closing = inPerson ? [780, 720, 960][i] : 1440;
      let found = false;
      const earliest = cursor + (i === 2 && o.rejected ? 1440 : 0);
      for (let d = Math.floor(earliest / 1440); d < 7; d++) {
        const day = d * 1440;
        const at = Math.max(
          day + opening,
          Math.max(day + o.start, earliest) + travel,
        );
        const finish = at + work + wait;
        if (
          (inPerson &&
            ((d === 0 && (o.holiday || o.closed || (o.missed && i === 2))) ||
              d === 5 ||
              d === 6)) ||
          finish > day + Math.min(closing, o.end) ||
          (i === 2 && inPerson && at > day + o.slot)
        ) {
          conflicts++;
          continue;
        }
        events.push({
          i,
          at,
          end: finish,
          mode: ["Home", "Counter", "Step-free ride"][r],
          travel,
          wait,
        });
        cursor = finish;
        effort += travel + work + (inPerson ? wait : 0);
        found = true;
        break;
      }
      if (!found) {
        issues.push("No usable window for " + service.tasks[i]);
        break;
      }
    }
    if (cost > o.budget) issues.push("Over travel budget");
    if (o.stepFree && barriers) issues.push("Step-free access required");
    if (cursor > (o.deadline - 1) * 1440 + o.end) issues.push("Past deadline");
    return {
      routes,
      events,
      cost,
      km,
      barriers,
      visits,
      effort,
      conflicts,
      issues,
      finish: cursor,
    };
  }
  const baseline = evaluate(
    [allWeb ? 0 : 1, allWeb ? 0 : 1, service.online ? 0 : 1],
    [0, 1, 2],
  );
  const plans = [];
  for (const a of choices(0))
    for (const b of choices(1))
      for (const c of choices(2))
        for (const order of [
          [0, 1, 2],
          [1, 0, 2],
        ])
          plans.push(evaluate([a, b, c], order));
  const viable = plans.filter((p) => !p.issues.length);
  const best = modes.map(
    (_, m) =>
      viable.slice().sort((a, b) => {
        const key = (p: typeof baseline) =>
          [
            p.finish,
            p.cost,
            p.visits,
            p.barriers,
            p.finish + p.conflicts * 1440,
          ][m];
        return key(a) - key(b) || a.finish - b.finish || a.cost - b.cost;
      })[0],
  );
  return {
    baseline,
    best,
    count: viable.length,
    total: plans.length,
    issues: [...new Set(plans.flatMap((p) => p.issues))],
  };
}
