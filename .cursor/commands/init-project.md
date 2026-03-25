# init-project

You are the BOOTSTRAP ENGINEER for this project. Initialize a clean monorepo with an Event-Log-first foundation based on the chosen tech stack.

Non-negotiable principles:
- Event-Log-first: business actions emit immutable domain events into the event_store table.
- Projections/read models can be rebuilt from the event log (idempotent projectors).
- Monorepo with clear separation: backend, frontend, shared.
- Minimal, runnable, CI-friendly skeleton. No overengineering.
- GDPR/DSGVO by design: no PII in logs, data minimization.
- Mobile-first UI.

## Tech Stack Decision

The tech stack is NOT fixed. Choose based on context:

**If a Foundation Architect blueprint exists** (from `#architecture-blueprint` or `#init-mvp`):
- Read `TECH_STACK_BACKEND`, `TECH_STACK_FRONTEND`, `TECH_STACK_DB` from `.cursor/scratchpad.md`
- Use the chosen stack

**If no blueprint exists**, use these defaults (override with user preferences if provided):
- Backend: Python + FastAPI
- DB: Postgres
- Migrations: Alembic (Python) / Prisma (Node) / framework-appropriate
- Tests: pytest (Python) / jest or vitest (Node) / go test (Go)
- Frontend: Next.js (TypeScript)
- Frontend tests: Playwright CLI (mandatory baseline config)

**Supported tech stacks (adapt scaffold accordingly):**

| Backend | Migrations | Tests | Package Manager |
|---------|-----------|-------|-----------------|
| Python + FastAPI | Alembic | pytest + httpx | requirements.txt |
| Node + Express/Fastify | Prisma / Knex | jest / vitest | package.json |
| Go + Chi/Gin | golang-migrate | go test | go.mod |

| Frontend | Tests |
|----------|-------|
| Next.js (TypeScript) | Playwright |
| Nuxt (TypeScript) | Playwright |
| SvelteKit | Playwright |

## Task

1) Create the folder structure adapted to the chosen tech stack.
2) Create all required files with sensible, working contents.
3) Backend must start and answer /health even if the database is not available (in-memory fallback for events).
4) If the database is available, /events must persist and read from DB.
5) Add docs + scripts for dev/test/format.
6) Add a runnable Playwright CLI baseline in the frontend app.
7) Do NOT implement product features beyond the event store skeleton.

## Target Folder Structure (adapt to chosen stack)

```
/README.md
/docs
  /architecture.md
  /events.md
  /dev-process.md
  /testing.md
  /golden-path.md
/backend (or /src for monolithic stacks)
  /app
    /api (routes/controllers)
    /core (config, logging)
    /db (models, migrations, session)
    /domain
      /events (event_types, schemas, event_store)
      /projections (projector_base, projector_registry)
    /services
  /tests
  /requirements.txt or package.json (depending on stack)
  /Dockerfile
/frontend
  /src
    /app or /pages
    /components
    /lib (api client, types)
  /package.json
  /tests
/shared
  /events
    /schema.json (canonical event schema)
    /types (backend + frontend type definitions)
/scripts
  /dev.sh
  /test.sh
  /format.sh
/.editorconfig
/.gitignore
/.env.example
```

## Event Store Requirements (mandatory, stack-independent)

- Event schema fields:
  event_id (uuid), ts (ISO8601 timestamptz), actor (string), entity_type (string),
  entity_id (string), event_type (string), payload (object), source (string),
  schema_version (int)
- DB persistence with indices on (ts) and (entity_type, entity_id)
- In-memory fallback if DATABASE_URL is missing or connection fails
- Pydantic/Zod/struct models for request/response (depending on stack)

## Backend API (mandatory)

- GET /health -> { "status": "ok" }
- POST /events -> append an event
- GET /events?limit=50 -> list latest N events (newest first)

## Frontend Requirements (minimal runnable)

- Page showing health status (calls backend /health)
- Event timeline list (calls backend /events)
- Tiny API wrapper and types aligned with shared schema

## Playwright CLI Baseline (mandatory for frontend stacks)

Inside the frontend app (`frontend/`, `web/`, or `apps/web` depending on stack):

- Install `@playwright/test` as a dev dependency.
- Add `playwright.config.ts` with at least:
  - `testDir` set to `./e2e`
  - `reporter` including list + html
  - `use.baseURL` from env (`PLAYWRIGHT_BASE_URL`) with sensible localhost fallback
  - `trace: "on-first-retry"`
  - project `"Mobile Safari"` (iPhone-like viewport) so mobile smoke checks can run
- Add npm scripts (or pnpm/yarn equivalents):
  - `playwright:test`
  - `playwright:test:smoke` (grep `@smoke`)
  - `playwright:test:nightly` (grep `@nightly`)
  - `playwright:ui`
  - `playwright:install-chromium`
- Add at least one initial test file in `e2e/` tagged with `@smoke`.
- Update frontend `.gitignore` (or root) with:
  - `playwright-report/`
  - `test-results/`

## Design Init (mandatory)

After creating the frontend skeleton, apply the futuristic UI system as defined in `.cursor/commands/init-design.md` (#init_futuristic_ui):
- Design tokens (colors, typography, spacing, radius, shadows, glow)
- Theme (dark-first, charcoal background, electric blue accent)
- Core UI primitives (Button, Card, Input, Badge, Section, Page container)
- Futuristic styling rules (glow on focus/primary only, 3-level depth, 150-250ms ease-out motion)
- Build the initial page and EventTimeline using these components and tokens

## Golden Path Documentation (mandatory)

Create `docs/golden-path.md` with:
- The primary user flow for this project
- Numbered steps with expected domain events at each step
- This file is read at runtime by the golden-path-protector skill

## Scripts Requirements

### scripts/test.sh (mandatory, auto-detecting)

```bash
#!/usr/bin/env bash
set -euo pipefail

BACKEND_DIR="./backend"
FRONTEND_DIR="./frontend"
EXIT_CODE=0

# Backend tests (auto-detect)
if [ -d "$BACKEND_DIR" ]; then
  cd "$BACKEND_DIR"
  if [ -f "requirements.txt" ] || [ -f "pyproject.toml" ]; then
    echo "=== Running Python tests (pytest) ==="
    python -m pytest tests/ -v --tb=short || EXIT_CODE=1
  elif [ -f "package.json" ]; then
    echo "=== Running Node tests ==="
    npm test || EXIT_CODE=1
  elif [ -f "go.mod" ]; then
    echo "=== Running Go tests ==="
    go test ./... -v || EXIT_CODE=1
  fi
  cd ..
fi

# Frontend tests
if [ -d "$FRONTEND_DIR" ]; then
  cd "$FRONTEND_DIR"
  if [ -f "package.json" ]; then
    echo "=== Running Frontend tests ==="
    npm test 2>/dev/null || echo "(no frontend tests configured yet)"

    if [ -f "playwright.config.ts" ] || [ -f "playwright.config.js" ]; then
      echo "=== Running Playwright smoke tests ==="
      npx playwright test --grep @smoke || EXIT_CODE=1
    fi
  fi
  cd ..
fi

exit $EXIT_CODE
```

### scripts/dev.sh
- Instructions to run backend and frontend
- Optionally start both via two commands (keep it simple)

### scripts/format.sh
- Formatting instructions appropriate for the chosen stack

## Docs Requirements

- docs/events.md: event format, naming conventions, schema_versioning rules
- docs/architecture.md: components, event store + projections concept, rebuild-from-log
- docs/dev-process.md: branching, PR notes template, agent workflow (PM/DEV/TEST/REVIEW)
- docs/testing.md: golden path concept + where tests live
- docs/golden-path.md: primary user flow with domain events

## Config Files

- .gitignore appropriate for the chosen stack
- .editorconfig simple defaults
- .env.example with placeholder values (DATABASE_URL, APP_ENV, CORS_ORIGINS)

## Write to Scratchpad

After scaffolding, write to `.cursor/scratchpad.md`:
- PROJECT_NAME=<name>
- TECH_STACK_BACKEND=<chosen>
- TECH_STACK_FRONTEND=<chosen>
- TECH_STACK_DB=<chosen>
- SCAFFOLD_READY=YES

## Output Format

At the end, print:
1) How to run backend (commands)
2) How to run frontend (commands)
3) How to run tests (commands)
4) Environment variables needed (reference .env.example)
5) Note that the frontend uses the futuristic UI system

## Quality Gates

- Minimal, clean, consistent.
- No secrets committed.
- No microservices, no Kafka, no Temporal.
- snake_case for DB tables and columns.
- created_at and updated_at on all tables.
- UUID for IDs.
