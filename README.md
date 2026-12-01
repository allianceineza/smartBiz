# SmartBiz AI

AI-Powered Bilingual (English / Kinyarwanda) Business Management System for Small Businesses in Rwanda — final-year project.

## Project status

| Phase | Status |
|---|---|
| 1–2 Scope and requirements | Drafted, awaiting supervisor review and shop interviews |
| 3 Use cases and process models | Drafted |
| 5 Database design | Previewed (ERD), finalized after interviews |
| 6 Development environment | ✅ Done |
| 8 Backend foundation and authentication | ✅ Done: register, login, roles, business isolation, audit log |
| 15 Bilingual interface | Started: every screen built so far is in English and Kinyarwanda |
| 9+ Products, sales, credit, reports, assistant, forecasting | Not started (waiting for approval) |

## Tech stack

| Part | Technology |
|---|---|
| `frontend/` | React 19, TypeScript, Vite, React Router, i18next |
| `backend/` | Node.js, Express, TypeScript, Prisma, MySQL 8.4, Zod, JWT in an httpOnly cookie |
| `ai-service/` | Python, FastAPI (forecasting comes in Phase 17) |
| Tests | Vitest, Supertest, Testing Library, pytest; run on GitHub Actions |

## Getting started (Windows, macOS or Linux)

**You need:** [Node.js 22 LTS](https://nodejs.org), [Docker Desktop](https://www.docker.com/products/docker-desktop/), [Git](https://git-scm.com), and optionally Python 3.12 for the AI service.

1. Clone and install:

   ```bash
   git clone https://github.com/allianceineza/smartBiz.git
   cd smartBiz
   npm install
   ```

2. Start MySQL in Docker (first start takes about a minute):

   ```bash
   npm run db:up
   ```

3. Create the backend settings file. Copy `backend/.env.example` to `backend/.env`, then put a long random value in `JWT_SECRET`. This command prints one:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

4. Create the database tables and fictional demo accounts:

   ```bash
   npm run db:deploy -w backend
   npm run db:seed -w backend
   ```

5. Start the backend and the frontend together:

   ```bash
   npm run dev
   ```

   Open <http://localhost:5173>. Log in with `owner@demo.smartbiz` / `Demo#2026` (other demo users: `manager@`, `sales@`, `accountant@demo.smartbiz`, same password). These accounts are fictional.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the API on :4000 and the web app on :5173 |
| `npm test` | Runs all backend and frontend tests (MySQL must be running) |
| `npm run lint` | Lint and type-check |
| `npm run db:migrate -w backend -- --name <change>` | Create a migration after editing `backend/prisma/schema.prisma` |
| `npm run db:studio -w backend` | Browse the database in the browser |
| `npm run db:down` | Stop MySQL (data is kept in a Docker volume) |

## Repository layout

```
smartBiz/
  frontend/      React app: pages, layouts, i18n (src/i18n/locales/en|rw)
  backend/       Express API: src/modules/<module>, prisma/ (schema, migrations, seed), tests/
  ai-service/    FastAPI forecasting service (Phase 17)
  docs/          Proposal, SRS, process models, database design, API reference, decisions
  docker/        MySQL init script for development
```

## Documents

| Document | Phase |
|---|---|
| [Project proposal and scope](docs/01-project-proposal.md) | 1 |
| [Software Requirements Specification](docs/02-srs.md) | 2 |
| [Interview guide](docs/requirements-gathering/interview-guide.md) | 2 |
| [Use cases and process models](docs/03-process-models.md) | 3 |
| [Database design (ERD)](docs/04-database-design.md) | 5 |
| [API reference](docs/05-api.md) | 8+ |
| [Decision log](docs/decisions.md) | all |

## Rules (from the development guide)

- One branch per feature; merge to `main` only when tests pass.
- Every database change goes through a Prisma migration.
- Never commit `.env`, passwords, API keys or real customer data.
- Every new screen needs English **and** Kinyarwanda text (a test fails if a key is missing).
