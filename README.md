# AccessWindow · Know Before You Go

Vibe-A-Thon 2026 • CivicTech • Original problem statement

[Public source](https://github.com/Vicky-2k7/AccessWindow) · [Live demo](https://access-window.vercel.app/)

## Why this exists

A student can visit two open counters and still miss a scholarship check. The first visit runs past the time needed to reach the second. AccessWindow identifies the objective, shows which checks depend on others and compares routes under the same constraints. A map helps with travel, and directories such as [UMANG](https://web.umang.gov.in/) help find services. This prototype tests the whole procedure before departure. It cannot submit applications or confirm current government availability.

## Two-minute walkthrough

1. Leave Offline demo on. Run **Check with AI** for the scholarship. The local model identifies the service and retrieves its reviewed record. Click the two prerequisites and their shared filing step. Follow the ePASS citation.
2. In Journey, open the original route. A 10 AM start plus 35 minutes of travel and 35 minutes at the first counter leaves only 50 minutes before noon. A second 35-minute trip and 45-minute check spill into Tuesday. The optimized example uses a home check and a step-free ride to finish by 11:51 Monday.
3. Add a 30-minute queue. The optimizer changes the order and recalculates completion. Compare the fastest option with the lowest fare. Review the trade-off in time, trips and distance. These are scenario deltas, not observed savings.
4. In Documents tick one item. Unchecked prerequisites block filing. Switch to sample readiness to resume. Try a Monday holiday on the licence example. Service analytics shows synthetic cohorts only.
5. Custom route retains the original editable seven-stop planner, readiness checks, dates, closures, graph, export and latest-departure calculation. It has separate settings and stores drafts in localStorage. Avoid entering personal details.

## Architecture

~~~mermaid
flowchart TD
  A[Goal] --> B[Local intent classifier]
  B --> C[Reviewed service record]
  C --> D[Optional local model selects source fact]
  C --> E[Prerequisite graph]
  E --> F[Route enumeration]
  G[Constraints and checklist] --> F
  F --> H[Timeline and baseline comparison]
  I[Redacted image] --> J[Local OCR and warnings]
  K[Official pages and PDFs] --> L[Offline extraction and human review]
  L --> C
~~~

React and TypeScript run locally. No remote inference endpoint, API key, database or document server is needed. No provider secrets belong in the client. The custom route can send a draft to an installed browser language model locally. Leave voice off for private information, as a browser speech provider may use a network service.

## AI and evidence

- The main button trains and uses a small multinomial naive Bayes classifier with Laplace smoothing over hand-written multilingual examples. It selects one of four records. Ambiguous or unknown terms can fail. Read the selected title before relying on a match.
- In standard mode, when the browser LanguageModel is installed, retrieval feeds the approved facts to the model. The only accepted generated output is an in-range fact index. Outages or unexpected output fall back to the first approved fact. Offline demo uses the classifier and retrieval only. The original free-form draft is an unverified estimate.
- Snapshot reviewed 26 December 2026: [ePASS fresh applications](https://telanganaepass.cgg.gov.in/FreshRegistration202627.do), [duplicate driving licence](https://www.transport.telangana.gov.in/html/driving-licence-duplicate.html), [forms](https://www.telangana.gov.in/services/public-utility-forms/), [MeeSeva](https://ts.meeseva.telangana.gov.in/TSDeptPortal/UserInterface/Services.html), [Udyam](https://udyamregistration.gov.in/). Rules and sample timings are separate. The income form download was unavailable during review. No supporting documents or fees were inferred from it.
- Run `python scripts/review.py` to extract source pages for manual review. Pass local official PDF paths to process downloads with Poppler pdftotext. Each JSON line includes a digest and simple conflicting field flags. Verify changes by hand before updating src/civic.ts. No auto-publication. Review dates older than 90 days trigger a warning.
- Tesseract runs in a browser worker using same-origin assets. No image or OCR text is sent to a server or written into the planner. Use redacted samples. File type, size and image dimensions are bounded. English OCR and heuristic field/date checks can miss issues. They do not establish identity, authenticity or acceptance.

## Algorithms and assumptions

The graph uses topological layers, rejects missing dependencies and cycles and propagates longest incoming task times. The longest chain excludes office gaps and is a lower bound for a single traveller. The service demo tries two prerequisite orders and all modeled combinations of home preparation, normal rides and step-free rides over one Monday–Sunday week. It checks counter hours, a hypothetical final slot, readiness, travel budget, time window, deadline and simulated disruptions. Each in-person step counts as one inbound trip. No return trips or government fees enter travel estimates.

The five rankings prioritize finish, cost, trip count, standard rides or missed-window penalty. Deadline margin adds one day per missed window to the ranking only. The feasibility score gives zero for a blocker. Otherwise deduct 15 for estimated hours, 20 for unchecked documents and up to 30 for failed windows. It is a heuristic, not a probability. The baseline uses the same constraints and the listed order with in-person preparation except Udyam. A missing baseline finish suppresses savings.

## Run and verify

Node 24. No required environment variables. CHROME optionally selects a Chromium binary for browser tests.

~~~sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run preview -- --port 4199
# second terminal
npm run e2e
python scripts/standalone.py
~~~

Use npm run dev for development. Vercel should import the repository root as Vite with npm run build and dist. The build copies OCR assets from npm packages. Keep public/ocr out of Git. The optional standalone HTML supports text inspection but image OCR requires the served app.

## Validation and limits

15 automated cases passed in Node, including calendar constraints, graph errors, model fallback, document warnings and eligibility screening. Chromium checks covered four goals, source links, delay, comparison, budget-related planning logic in unit tests, missing paperwork, local English image OCR on a synthetic certificate, text input, analytics, download, navigation languages, mobile overflow and the custom route. The standalone build was checked separately. The native generative model, microphone, screen reader experience, real appointments, real-world savings and full translations remain unverified.

The four curated services have partial guidance. Screening checks a single condition and cannot decide full eligibility. Language support covers goal terms, introductory guidance and navigation. Detail text remains English. Dates, holiday switches and accessibility features describe simulations. Next steps include reviewed translations, a broader evaluation set, validated processing calendars, department-approved accessible route data and usability testing with citizens.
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

### Engineering upgrade log

- Asked ChatGPT to identify which claims a judge could verify directly. Replaced the default mock action with a trained local intent model and reviewed sources. Retained the manual builder.
- Separated ranked alternatives and deterministic screening from optional model output. Checked conflict arithmetic and impossible cases.
- Added local OCR, temporary field checks, synthetic service metrics, low-data controls and browser tests. Inspected the interface and verified an expired synthetic document.
- Typed-goal review: added service scope checks, visible results on repeated checks and removal of stale routes for unsupported inputs. Browser tests type all four examples and check both Enter and click.
