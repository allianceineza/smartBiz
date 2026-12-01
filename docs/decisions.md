# Decision Log

Record every decision that affects scope, architecture, database or API. Never delete entries; mark a decision as superseded instead.

| ID | Date | Decision | Reason | Status |
|---|---|---|---|---|
| DEC-001 | 2026-12-01 | Project started from scratch at Phase 1. | Follow the guide's stage gates. | Accepted |
| DEC-002 | 2026-12-01 | Supplier credit = goods received now, paid later. Cash loans excluded. | Keeps the scope controlled (guide §2.2). | Proposed – awaiting supervisor |
| DEC-003 | 2026-12-01 | Version 1 targets retail shops only; the data model is multi-business. | Guide "Project at a glance". | Proposed – awaiting supervisor |
| DEC-004 | 2026-12-01 | Prisma is the ORM / migration tool for MySQL. | Typed access, migrations, works with TypeScript. | Accepted |
| DEC-005 | 2026-12-01 | Separate payment tables for customer credits and supplier credits (not one central `payments` table). | Makes it clear which credit each payment belongs to (guide §8 design note). | Proposed – finalize in Phase 5 |
| DEC-006 | 2026-12-01 | The chatbot uses fixed intents and pre-approved backend functions; no AI-written SQL. | Security and correctness (guide §10.3). | Accepted |
| DEC-007 | 2026-12-01 | `products.quantity_on_hand` is a cache of the stock ledger, updated in the same transaction with row locks; a reconciliation query verifies it. | Fast stock checks and safe concurrent sales, while the ledger stays the source of truth. | Proposed – finalize in Phase 5 |
| DEC-008 | 2026-12-01 | Money `DECIMAL(14,2)`, quantities `DECIMAL(12,3)`; `OVERDUE` status is derived, never stored. | Accuracy; avoids stale statuses. | Proposed – finalize in Phase 5 |
| DEC-009 | 2026-12-01 | Primary keys are `INT` (not `BIGINT`) for now. | Prisma returns BIGINT as JavaScript `bigint`, which breaks JSON responses; INT allows over 2 billion rows per table, far beyond the project's needs. | Accepted |
| DEC-010 | 2026-12-01 | Login session = signed JWT (8 h) in an httpOnly, SameSite=Lax cookie; Bearer header also accepted for API tools. | JavaScript cannot read the token (XSS protection); simple to test. Refresh tokens/revocation can be added later if needed. | Accepted |
| DEC-011 | 2026-12-01 | Business context comes from the `X-Business-Id` header, always checked against the user's memberships; never from the request body. | Enforces tenant isolation (NFR-02) in one middleware. | Accepted |
| DEC-012 | 2026-12-01 | API errors return language-neutral codes; the frontend translates them. | Keeps the backend language-independent and makes every message available in EN and RW. | Accepted |
| DEC-013 | 2026-12-01 | Development MySQL runs in Docker (MySQL 8.4 LTS) via `docker-compose.yml`. | Same database version for every developer and CI; one command to start. | Accepted |
| DEC-014 | 2026-12-01 | Phases 6 and 8 started before formal approval of Phases 1–5. | They don't depend on open scope questions; sales, credit and stock modules still wait for approval. | Accepted (user decision) |
