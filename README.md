# Cadence

Workflow, SLA and risk platform for operations teams. Ten Excel trackers became one tracked thread.

Designed by **Ujjawal Agarwal** during an internship at Accenture: he mapped the process, designed the workflow, routing, SLA logic, automation and risk model, and built the product solo with Claude and Copilot in about two months. This public version uses sample data only and contains no client names, systems or procedures.

## What is in the demo

| Page | What it shows |
|---|---|
| `/` | The product in 10 seconds: before/after, how it works, north-star metric, users, product decisions, roadmap, pilot plan |
| `/intake` | Single intake form with a good-order check; one batch creates one request per type per plan |
| `/app` | The platform: intake queue, team queue (table and Kanban), request workflow with gated handoffs, Gantt, analytics, breach-risk model, AI assistant, no-code admin |

Deep links open the app as a persona: `/app?as=leader_tm_l1`, `/app?as=lead_tm_tl1`, `/app?as=member_tm_m1`. Add `&tour=1` to start the guided tour.

## Product decisions

- **Core workflow runs without AI.** AI scores risk and suggests actions; it is never a dependency.
- **Explainable risk model.** Logistic regression trained on completed requests, with its drivers shown.
- **Suggest, then confirm.** Every AI recommendation needs a person to confirm it.
- **No-code admin.** Teams, routes, SLAs per tier and checklists are editable without a release.
- **Gated pilot.** One quarter on real cases before any production build.

## Run locally

```bash
npm start            # http://localhost:3000
```

No dependencies. Node 18 or later.

## AI assistant

The browser never holds an API key. AI requests go to `/api/ai` on this server, which calls Gemini with the key from the environment. Without a key, the assistant says it is switched off and everything else works.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Optional. Turns on the AI assistant. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-2.5-flash-lite`. |

The endpoint is rate-limited to 20 calls per browser per 10 minutes.
