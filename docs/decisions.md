# Decision Log

Record every decision that affects scope, architecture, database or API. Never delete entries; mark a decision as superseded instead.

| ID | Date | Decision | Reason | Status |
|---|---|---|---|---|
| DEC-001 | 2026-12-01 | Project started from scratch at Phase 1. | Follow the guide's stage gates. | Accepted |
| DEC-002 | 2026-12-01 | Supplier credit = goods received now, paid later. Cash loans excluded. | Keeps the scope controlled (guide §2.2). | Proposed – awaiting supervisor |
| DEC-003 | 2026-12-01 | Version 1 targets retail shops only; the data model is multi-business. | Guide "Project at a glance". | Proposed – awaiting supervisor |
| DEC-004 | 2026-12-01 | Prisma is the ORM / migration tool for MySQL. | Typed access, migrations, works with TypeScript. | Proposed – finalize in Phase 5 |
| DEC-005 | 2026-12-01 | Separate payment tables for customer credits and supplier credits (not one central `payments` table). | Makes it clear which credit each payment belongs to (guide §8 design note). | Proposed – finalize in Phase 5 |
| DEC-006 | 2026-12-01 | The chatbot uses fixed intents and pre-approved backend functions; no AI-written SQL. | Security and correctness (guide §10.3). | Accepted |
| DEC-007 | 2026-12-01 | `products.quantity_on_hand` is a cache of the stock ledger, updated in the same transaction with row locks; a reconciliation query verifies it. | Fast stock checks and safe concurrent sales, while the ledger stays the source of truth. | Proposed – finalize in Phase 5 |
| DEC-008 | 2026-12-01 | Money `DECIMAL(14,2)`, quantities `DECIMAL(12,3)`; `OVERDUE` status is derived, never stored. | Accuracy; avoids stale statuses. | Proposed – finalize in Phase 5 |
