# Oilgate Smart Prioritizer

A local-first Phoenix time planner for Oilgate Realty and life-wide task domains. React + TypeScript + Vite; a pure deterministic scheduling engine; no paid services required.

```powershell
npm ci
npm test
npm run build
npm run dev
node scripts/run-prioritizer-cli.mjs --dry-run
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/scrape-sunshines-gym.ps1 -CheckOnly
npm run test:browser
```

[Operating workflow](docs/WORKFLOW.md) includes configuration, approval gates, verification and blockers. All dates and times use `America/Phoenix`. The UI starts with an empty task queue; no owner tasks or credentials ship in the application. Browser state is stored on the current device. Export JSON for backup.

Tasks use `{id,title,priority:1|2|3|4,estimatedMinutes?,dueDate?,domain?}`. Todoist arrays and `{tasks:[]}` / `{results:[]}` imports are accepted; Todoist numeric priorities are converted (4 → P1). Tasks longer than 30 minutes split; manually entered estimates override learning. Actual-time logging applies bounded EMA calibration (alpha 0.3, multiplier 0.5–2.5).

Calendar busy blocks are imported as `[{id,date:"YYYY-MM-DD",start:540,end:600,title:"Appointment",kind:"calendar"}]` using Phoenix minutes after midnight. Both the UI and CLI protect these blocks. Calendar output is .ics; direct Google Calendar writes are not implemented or claimed.

The [current Todoist API](https://developer.todoist.com/api/v1/) is v1. CLI defaults to that API with cursor pagination. `--todoist-api-version v2` retains the brief's legacy REST v2 contract where an account still supports it. It fetches the Oilgate Realty project and Oilgate AI tasks explicitly linked via a Realty label or the word `realty` in the description. No live provider data is fabricated when a token is absent; an empty queue is reported explicitly. This app is not created by, affiliated with, or supported by Todoist.

Gym data is verified against the [published Sunshine's Gym schedule](https://sunshinesgym.com/schedule/) and its exact source-image hash. Source rows and ambiguities are in `data/sunshines-gym-schedule.json`. All gym sessions are optional and off initially. Toggles apply weekly until changed. Overlapping gym buffers merge.

Optional cloud sync uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; absent values retain local operation. Only public anon keys belong in Vite config. Never use a service-role key. The optional schema in `supabase/schema.sql` confines reads and writes to the signed-in user. No public shared-state fallback exists. Cloud push/pull is manual; no last-writer-wins background overwrite.

GitHub Pages workflow uses relative asset paths and the official Pages artifact/deploy actions. Actual deployment also requires an existing repository enrolled for Pages Actions. No credentials, repository permissions, Supabase schema or Windows scheduler are changed by merely installing this application.
