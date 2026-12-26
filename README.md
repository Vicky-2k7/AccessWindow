# AccessWindow — Know before you go

**Vibe-A-Thon 2026 / Round 1 | Original problem statement**

## Problem

Citizens often need several independent public-service stops to complete one goal. A service can be open and individually accessible, yet the **whole journey** can still fail because an upstream document isn't ready, office hours don't overlap with travel and waiting time, or a counter closes early. A second trip can mean wasted time and lost wages. AccessWindow makes the *feasibility of the whole chain* visible before travel.

## What is new about our approach?

Rather than another government-services directory, appointment booking portal, general chatbot or navigation map, AccessWindow is a dependency-aware **journey preflight**. It proposes a structured sequence, calculates availability windows together, exposes assumptions and flags impossible routes (and missing documents). Citizens can change a delay or closure and immediately see the effect on feasibility.

Related services: [UMANG](https://web.umang.gov.in/) aggregates government services and documents; [MyVisit](https://mha.gov.in/visitors-pass) and [Swagatam](https://mantralayswagatampass.maharashtra.gov.in/public/About.aspx) support appointments/visitor management. These are related rather than identical. We do not claim nobody has ever built a similar tool; our proposed contribution is the specific cross-service preflight and what-if workflow.

## Live functionality

- Goal builder with sample matching and sequential text parsing. An optional browser LanguageModel drafts tasks and dependencies on devices where the model is already available. Review all AI output. Hours and durations are editable estimates.
- Constraint scheduling: evaluates visit windows, available days, travel, expected queues, user time budget, and predecessor dependencies; searches valid visit orders and schedules within seven calendar days.
- Document checklist that blocks recommendations when required items are missing.
- Delay and office closure simulator with immediate recalculation.
- Editable individual tasks and dependency graph, with new stops and removal.
- Local session persistence, exportable plain-text plan and confirmation checklist.
- Responsive layout and keyboard-friendly input controls.

**Data is illustrative**, not scraped or live. Sample timings and document lists are deliberately marked as assumptions. Users must confirm requirements with the real providers. Processing is entirely in the browser. No user accounts or documents are uploaded. No government affiliation. The scheduler uses explicit rules. Only the optional on-device drafting button uses a generative model. No external API keys are used.

## Reviewer walkthrough

1. Reset the scholarship demo. At 9:55 the two required records leave too little time for submission. Open **Show the calculation** to see why the desk would finish ten minutes late.
2. Apply 9:45. The solver checks the latest minute that fits all stops on that date. Finishing exactly at closing leaves zero margin. Change availability to try an earlier departure.
3. In Documents, uncheck Photo ID. See which offices and downstream steps are blocked. Restore it and test a closure in What if?
4. Click a dependency card to edit office assumptions. The map groups independent tasks by depth. Each card lists its exact prerequisites.
5. New goal offers rules-based drafting everywhere and optional local AI where supported. Sample buttons replace the current route.

## Run

Requires Node 22.12+ (Node 24 recommended).
```sh
npm ci
npm run dev
npm run build
npm test
```
The app is Vercel-ready: import this repository in Vercel as a Vite app, run `npm run build`, publish `dist`. No environment variables are needed.

## Architecture

```
Natural language -> mockAI (scenario matching / sequential parse)
                    -> editable sequence + document assumptions
                    -> solve (precedence, hours, duration, travel, queue, date)
                    -> feasible/multi-day/blocked + actionable results
```

The solver enumerates feasible stop orders (maximum seven stops in the UI), accounts for each dependency and chooses earliest finishing schedule. Missing requirements are blockers, not guessed facts. For production, replace simulated assumptions with sourced official service data and evaluate model accuracy on representative goals. Availability is checked for up to seven days.

## Model and solver limits

The browser model is optional and must already be installed. It does not look up real policies. Travel times are per destination, closures apply throughout the search and the solver assumes a completed task makes its output available immediately. This demo cannot verify processing delays or appointment availability.

## Vibe Log

**AI-assisted coding tool:** ChatGPT (coding agent). This is a newly built competition prototype based on the previously chosen AccessWindow problem statement.

| Step | What we asked AI to do | What was reviewed/changed |
|---|---|---|
| Reviewer redesign | Explain the missed cutoff visually | Added an interactive dependency map, minute-by-minute evidence, latest departure search and optional local drafting |
| Research | Check similar government service directories and appointment tools, identify a differentiated workflow | Selected cross-service journey preflight; avoided claiming absolute global novelty |
| Design | Create a simple, responsive civic-service planner | Centered feasibility and editable assumptions; removed need for account and live data |
| Architecture | Separate structured journey extraction from scheduling | Deterministic mock instead of paid or inaccessible model; no secret keys |
| Coding | Implement precedence constraints, date windows, delays, closures, document readiness and exports | Explicit blocked states; prototypes use fictional/illustrative schedules |
| Validation | Test routes, missing docs, closures, weekends, split-day planning, cycles and extraction | 9 scheduling and parsing tests; production TypeScript and Vite build |
| Iteration | Add input editing, persistence, what-if controls and mobile layout | Preserved transparency that all assumptions need verification |

The code was generated with AI assistance. The participant should review and understand it before submission and be ready to explain the scheduling algorithm, data assumptions, and limits to judges. The GitHub and Vercel URLs must be supplied in the competition portal only after actual publication; no fabricated links are included.
