# Prioritizer operation

## STATUS
27 engine/provider tests, production build, CLI dry-run, native Windows OCR checker and three browser workflows (390px and 1280px) tested 2026-11-30.

## Steps
1. Run `npm ci`, then `npm test` and `npm run build` after changes.
2. Open the app; add tasks or import JSON. Estimates auto-round to five minutes; long tasks split at 30. Set due dates for same-day P1 evening eligibility.
3. Enable only the gym sessions wanted this week. Adjust meals, school buffers, underwriting and bedtime in Schedule rules. Gym choices recur by weekday until disabled.
4. Start the next task timer, enter actual minutes, and Complete & log each block. Export JSON for a portable backup; export .ics for manual Oilgate Realty calendar import. Repeated manual calendar import can duplicate events depending on the calendar client; UIDs remain stable per task part/date anchor.
5. Run `node scripts/run-prioritizer-cli.mjs --dry-run` or pass `--tasks <file>`, `--config <file>`, `--calendar-blocks <file>`, `--date YYYY-MM-DD`, `--now YYYY-MM-DDTHH:mm`, `--days 7`, `--roll-now`. Outputs stay local and ignored by git.
6. Run `node scripts/run-monthly-schedule-checks.mjs` monthly (or `--force`). Add `--notify-whis` only for the authorized internal change notification. This runner deduplicates successful checks per month in LocalAppData; no Windows scheduled task is installed by this build.

## Approval gates
- No payments, credentials or permission changes. Token use is read-only and local via `TODOIST_API_TOKEN`.
- CLI defaults to dry-run and never writes Todoist or Google Calendar. .ics is the calendar handoff.
- Optional cloud setup is documented in `supabase/schema.sql`; enabling cloud requires an existing approved project with auth and own-user RLS. No schema was applied or credentials configured by this build.
- Release destination is the brief's designated GitHub Pages repository. Publish only code and public-safe baseline/rules, never imported tasks, generated plans, .env, source images, screenshots or job evidence.

## Verify / done criteria
- Engine suite and production bundle succeed; browser task add/import, rolling, actual-time calibration, gym toggles, persisted edits, exports and 390px/1280px overflow checks succeed.
- Live gym checker reports `verified: true`, `changed: false`, `ocrVerified: true` and the baseline hash. Changed image exits 2 and requires human interpretation; never silently replace the approved structured classes from OCR.
- CLI generates parseable plan JSON and CRLF .ics with no task outside authorized windows.
- Publication is complete only after the exact GitHub Actions revision deploys and the live app is checked.

## BLOCKERS
- Supabase cloud and live Todoist access are optional and unverified without approved configuration.
- Gym source has a Saturday Open Gym row labeled `11 PM - 1 PM`; it is recorded as ambiguous and omitted from schedulable classes. Existing verified adult class presets remain available.
- Fresh GitHub repository/Pages enrollment must fit the owner's explicit no-permission-change boundary.
