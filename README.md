# Daymark

Single-user, self-hosted daily tickets. Node runs the TypeScript server directly using built-in SQLite. React and TypeScript build to local static assets. No external account or AI service is required.

## Start locally

Use Node 24.12+ or 26 and npm. From this directory:

```sh
npm ci
npm run build
TZ=Asia/Kolkata npm start
```

Open http://localhost:4317. Rebuild and restart after source changes. The default host is loopback; `PORT`, `TZ` and `DATA_DIR` override port, calendar timezone and storage. Keep the timezone consistent across restarts. Local mode trusts clients on this machine unless you set `DAYMARK_TOKEN` in the server environment.

Use Settings (inside the menu on narrow screens) to switch between Sample and Personal. The sample database has fictional tickets. A new browser opens Personal unless you visit `/?sample` first. The browser remembers the workspace. Unsent progress drafts stay in that browser's local storage; saved notes live on the server.

## Upgrading an existing installation

Stop the old process and [back up the data directory](#backups) before first launch. Startup upgrades each SQLite file independently, in one transaction per file. Version 1 replaces JSON ticket and routine bodies with relational rows, a ticket event timeline, and workspace-specific areas. It keeps ticket IDs, versions, history, routine cursors and idempotency responses. Inconsistent histories abort the upgrade for that file. To downgrade, stop Daymark and restore the pre-upgrade backup before starting the old version.

## Code layout

Run commands from the repository root. `npm run typecheck` checks three TypeScript projects independently. `npm run build` also bundles the browser app into `dist/`. `npm start` runs `backend/server.ts` directly and serves that bundle and `/api/v1` on the same port.

- `frontend/` — Vite entry point, public assets and React app. `src/api.ts` handles requests; `src/workspace.ts` coordinates UI state.
- `backend/` — `http/` handles transport, authentication and routing; `services/` owns ticket transitions, routine generation and workspace setup; `storage/` owns SQLite and request replay; `ai/` prepares previews and calls the configured provider.
- `shared/` — runtime-independent schemas, types, calendar helpers and report calculations. Both apps can import these modules. Neither app imports the other, and shared code cannot depend on either app. The composite TypeScript projects enforce these source boundaries.

Keep database work synchronous inside a transaction. AI requests take a snapshot first and release the transaction before calling the provider.

Run `npm test` for the migration, workflow and AI preview integration tests. Drizzle uses Node’s built-in SQLite driver. To change persistence, edit `backend/storage/schema.ts`, run `npm run db:generate`, review the SQL and register the next `user_version` step in `backend/storage/migrate.ts`. Commit the migration and snapshot together. Do not run schema push against a live workspace.

## First week

Today opens as a four-column board. Drag a card between stages, use its grip on touch screens, or select a destination from the ticket ID menu. Moving an active ticket to To do pauses it; moving a blocked ticket there clears the blocker; moving a completed ticket there reopens it. Only an active ticket can move to Done. Board and List share the same data, and the browser remembers your choice.

1. In Personal, open Routines → New routine. Pick your gym weekdays and first date. Add the first action, goal and optional resource. Repeat for DSA, meal prep or rest. Add one-off events with New ticket. Lower order comes first, then scheduled time.
2. Start the suggested ticket or choose another. Switching pauses the old ticket. Record a checkpoint with “Use as next step” or capture an unrelated thought in the Inbox. Schedule an Inbox item using Edit.
3. Block requires a reason and explanation. Resume to record what helped. Done and Partial require text evidence (a link, result or log) and a separate reflection. Record output as a number and consistent unit, e.g. `2 problems`. The app does not verify proof or upload binary attachments.
4. Each scheduled ticket keeps its date. If it didn’t happen, choose Skip and record why and whether you tried a small first step. Needs review lists unresolved past tickets so you can record their outcomes in place. To change a series, stop the routine and make its replacement. Stopping cancels only untouched future tickets. Occurrences are generated through the next 35 days when the API is accessed, including intervening dates after downtime.
5. Reports defaults to the last seven calendar days. Summary exports Markdown including personal notes and evidence, JSON exports structured results. Group totals use original schedule dates and current outcomes. “Finished during this period” uses the latest still-closed result by actual local date. Reopening keeps the history. Rest and cancelled tickets do not count toward planned totals; skipped tickets do. The app never treats a status interval as time worked.

## Work patterns

Create additional areas in Settings. One-off tickets do not need a routine. Tick **Unplanned work that came up** for an unexpected task. When switching, you can pick a reason; Daymark links the paused ticket to the new one. Resuming or unblocking offers a place to record what helped. Done and Partial optionally ask about trying a small first step. Skip still requires an answer.

Reports → Work patterns uses the same scheduled tickets as the area totals, including unplanned work. It shows origins, recorded switches, first starts against the schedule at the time of starting, small-step answers and routine outcomes. Answers are self-reported; missing answers are excluded. Reopening resets the current answer without deleting history. Historical planning flags and origins that cannot be recovered are unknown. Switches are grouped by the original date of the interrupted ticket, not the switch timestamp.

## Optional AI weekly review

Set `DAYMARK_AI_MODEL` on the server to enable **Reports → Analyze this week**. Use a chat model that can return JSON text through an OpenAI-compatible `POST /chat/completions` endpoint.

| Server variable | Value |
|---|---|
| `DAYMARK_AI_MODEL` | The exact model ID from your provider. Leave unset to disable AI. |
| `DAYMARK_AI_BASE_URL` | The provider's API base, including any version prefix. Defaults to `https://api.openai.com/v1`. Daymark appends `/chat/completions`. |
| `DAYMARK_AI_API_KEY` | The provider's bearer key. Required for OpenAI. Leave unset for a trusted local server that does not require authentication. |

For a local Ollama server, an example base is `http://localhost:11434/v1` with a model you've already pulled. From Docker on macOS, use `http://host.docker.internal:11434/v1` if your local model server is reachable there. Use HTTPS for remote providers. Export these variables before running `npm start`, or set them in a private `.env` for Compose. Restart Daymark after changing provider settings.

Each review covers up to seven days. Daymark shows the destination and exact ticket payload before sending anything. The default includes dated outcomes, built-in areas, origins, unplanned flags, switch reasons and structured blocker, skip and small-step answers. Custom areas appear as “Custom” unless details are enabled. Titles, evidence, reflections, and relevant notes are opt-in for each review. Inbox captures, general comments, and resource-link fields are excluded. Provider retention depends on the service you choose. Credentials stay on the Daymark server. Generated reviews stay on the current Reports screen until you navigate away or change the dates.

## Docker

Use a different port if the local server is already running. This uses an independent Docker volume. Generate a token once and store it in a password manager. Sign in with that token in each browser session.

```sh
export DAYMARK_TOKEN="$(openssl rand -hex 32)"
docker build -t daymark:local .
docker run -d --name daymark --restart unless-stopped -p 127.0.0.1:4320:4317 -e TZ=Asia/Kolkata -e DAYMARK_TOKEN -v daymark:/app/data daymark:local
```

Open http://localhost:4320. Alternatively, if Compose is installed, put `DAYMARK_TOKEN=your-long-random-token` and `DAYMARK_PORT=4320` in a private `.env` and run `docker compose up -d --build`. Compose creates its own project volume. For remote access use HTTPS through a reverse proxy that preserves the Host header or a private tunnel. Network binding requires a token. Anyone with the token can read and change both workspaces.

## Backups

Settings → Full JSON exports tickets, history and routines for analysis. For a restorable backup stop the process, copy the whole `data/` directory including any SQLite sidecars, then restart. Docker: `docker stop daymark`, `docker cp daymark:/app/data ./daymark-backup`, `docker start daymark`. To restore, stop the server, preserve the existing folder separately, and replace the volume contents with the matching backup including sidecars. Ensure the container's `node` user owns the files. Never run two servers against the same directory. CSV and JSON ticket imports are for new plans, not database restoration.

## API for automation

The `unblock` action moves a Blocked ticket back to Planned without starting it. It closes the blocker in reports and preserves the original explanation in history.

Base `/api/v1`. Use `Authorization: Bearer <token>` when configured. Personal is the default; `X-Workspace: sample` isolates experiments. POST requests take JSON. An optional `Idempotency-Key` caches the exact successful POST response within a workspace; reuse only for an identical route and byte-identical body. A changed payload or stale ticket version returns 409. On conflict read current state and resolve before writing again. Validation returns 400 and an `error` string. Batch errors use zero-based item indices.

| Method and path | Contract |
|---|---|
| GET /areas, POST /areas | List area names or add a workspace area with `{"name":"Music"}` |
| GET /schema | JSON Schema inputs for plans, routines and changes; also follow the transition rules below |
| GET /state, /export | Workspace, timezone, today, tickets including events, and routines |
| GET /tickets | Optional exact `area`, `date`, `status` filters |
| GET /tickets/:id | One ticket including `version` and `history` |
| POST /tickets | One plan. Only `title` required. Omit date for Inbox. Optional `unplanned` boolean also accepted by bulk and validate |
| POST /validate, /bulk | Validate or atomically create 1–1000 plans (array, max 4 million characters). No history/status injection |
| POST /tickets/:id/actions | `version`, `action` and fields below |
| GET /routines | List recurring templates |
| POST /routines | Plan with start `date` and `days` array (Sunday 0 through Saturday 6) |
| POST /routines/:id/stop | `{}` stops future generation |
| GET /reports?from=YYYY-MM-DD&to=YYYY-MM-DD | Inclusive range, grouped metrics, blocker events, skip details, results and ticket IDs |
| GET /reports/ai/config | Whether AI is enabled and the configured destination and model |
| POST /reports/ai/preview | `from`, `to`, optional `includeDetails`. Returns the exact ticket payload, destination, model, and confirmation digest. No provider request. |
| POST /reports/ai/generate | Same fields plus the preview's `digest`. Rechecks the payload before contacting the provider. No idempotency key. |
| GET /csv | CSV with history as JSON per row |

Use `start` for planned, paused or blocked tickets whose day has not passed. Supply `activeId` to confirm a switch and optional `switchNote` for the previous task. `pause` accepts `resume`. `block` requires `reason` from the schema and `note` (8+ trimmed characters). `done` and `partial` require In progress or an open ticket from a past day, `evidence` (4+), a different `note` (8+), and optionally paired `units` and `unit`. `comment` takes `note`; `checkpoint` takes `resume`. `edit` replaces the plan: include its existing date if it has one. `skip` requires a dated ticket, `skipReason`, and `smallStep`. Include a `note` for `Other` and an optional `smallStepNote` for `Yes`. Only `comment` and `reopen` apply to closed tickets.

```sh
base=http://localhost:4317/api/v1
curl -sS "$base/schema"
curl -sS -H 'X-Workspace: sample' -H 'Idempotency-Key: demo-import-01' --json '[{"title":"Trace a graph","area":"DSA","date":"2026-12-14","next":"Draw the first three nodes"}]' "$base/bulk"
curl -sS -H 'X-Workspace: sample' "$base/reports?from=2026-12-07&to=2026-12-13"
```

`start` accepts `switchReason` with a confirmed `activeId`. When leaving Blocked via `start` or `unblock`, send `resolution` for what helped. `smallStep` is optional on `start`, `done` and `partial`. Use `/schema` for the allowed values. `origin` and event `previousStatus`, `newStatus` and `interruptedBy` are server-assigned. `/reports` includes `patterns`; exports keep event history with the ticket.

For an MCP adapter, expose the read routes and narrow action-specific tools. Pass the current version through each mutation, use one idempotency key per intended operation, and ask for real evidence and explanations instead of inventing them. A wrapper is not required for normal use.
