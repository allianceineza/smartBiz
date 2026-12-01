# SmartBiz AI — Database Design (Phase 5 preview)

> **Status:** DRAFT v0.1 for supervisor review. Finalize after Phase 2 interviews. Target: MySQL 8.4, InnoDB, `utf8mb4`, accessed through Prisma.
> **Note:** ids are implemented as `INT` rather than `BIGINT` (DEC-009). Implemented so far: `users`, `businesses`, `business_users`, `audit_logs`.

## 1. Design principles

1. **Tenant boundary:** every business-owned table has `business_id`. Every query filters by the `business_id` from the logged-in session (NFR-02).
2. **Money** is `DECIMAL(14,2)`; **quantities** are `DECIMAL(12,3)` so goods sold by kg or litre work. No `FLOAT` (NFR-04).
3. **No hard deletes** of financial records. Sales are voided and payments are reversed, always with an audit entry.
4. **Stock ledger:** `inventory_transactions` is the source of truth. `products.quantity_on_hand` is a cache updated **in the same transaction** with a row lock (`SELECT … FOR UPDATE`). A reconciliation query checks that they match (see §5).
5. **Balances are calculated**, never typed in: `balance = credit.amount − SUM(valid payments)`. `status` is stored only as a convenience, recomputed inside the payment transaction. `OVERDUE` is never stored; it is derived from `due_date < today AND balance > 0`.
6. **Separate payment tables** (DEC-005): money taken at the point of sale or purchase goes in `sale_payments` / `purchase_payments`; later repayments go in `customer_credit_payments` / `supplier_credit_payments`. Each payment belongs to exactly one parent.
7. **Idempotency:** sales, purchases and payments carry a client-generated `idempotency_key`, unique per business, so a double-submit cannot post twice.
8. Status and role values are **language-neutral codes** (`PAID`, `SALES`); the frontend translates them.

## 2. Entity relationship diagram

```mermaid
erDiagram
    businesses ||--o{ business_users : has
    users ||--o{ business_users : "member of"
    businesses ||--o{ categories : owns
    businesses ||--o{ products : owns
    businesses ||--o{ customers : owns
    businesses ||--o{ suppliers : owns
    categories |o--o{ products : groups

    businesses ||--o{ sales : records
    users ||--o{ sales : "sold by"
    customers |o--o{ sales : "buys (optional)"
    sales ||--|{ sale_items : contains
    products ||--o{ sale_items : "sold as"
    sales ||--o{ sale_payments : "paid at sale"
    sales ||--o| customer_credits : "unpaid part"
    customers ||--o{ customer_credits : owes
    customer_credits ||--o{ customer_credit_payments : "repaid by"

    suppliers ||--o{ purchases : supplies
    purchases ||--|{ purchase_items : contains
    products ||--o{ purchase_items : "bought as"
    purchases ||--o{ purchase_payments : "paid at receipt"
    purchases ||--o| supplier_credits : "unpaid part"
    suppliers ||--o{ supplier_credits : "is owed"
    supplier_credits ||--o{ supplier_credit_payments : "paid by"

    products ||--o{ inventory_transactions : "moves"
    products ||--o{ predictions : "forecast for"
    businesses ||--o{ notifications : raises
    users ||--o{ chat_sessions : opens
    chat_sessions ||--|{ chat_messages : contains
    businesses ||--o{ audit_logs : logs

    businesses {
        bigint id PK
        varchar name
        varchar phone
        varchar address
        varchar tin "optional"
        char currency "RWF"
        bool allow_negative_stock "default false"
        datetime created_at
    }
    users {
        bigint id PK
        varchar full_name
        varchar email UK "nullable"
        varchar phone UK "nullable"
        varchar password_hash
        enum preferred_language "en | rw"
        bool is_active
        datetime last_login_at
    }
    business_users {
        bigint id PK
        bigint business_id FK
        bigint user_id FK
        enum role "OWNER | MANAGER | SALES | ACCOUNTANT"
        bool is_active
    }
    categories {
        bigint id PK
        bigint business_id FK
        varchar name
    }
    products {
        bigint id PK
        bigint business_id FK
        bigint category_id FK "nullable"
        varchar name
        varchar sku "unique per business"
        varchar unit "piece, kg, litre..."
        decimal cost_price
        decimal selling_price
        decimal reorder_level
        decimal quantity_on_hand "cache of ledger"
        bool is_active
    }
    customers {
        bigint id PK
        bigint business_id FK
        varchar name
        varchar phone
        decimal credit_limit "nullable = no limit"
        text notes
        bool is_active
    }
    suppliers {
        bigint id PK
        bigint business_id FK
        varchar name
        varchar phone
        varchar contact_person
        bool is_active
    }
    sales {
        bigint id PK
        bigint business_id FK
        varchar receipt_no "unique per business"
        bigint customer_id FK "nullable"
        bigint user_id FK
        datetime sold_at
        decimal subtotal
        decimal discount
        decimal total
        enum sale_type "CASH | CREDIT"
        enum status "COMPLETED | VOIDED"
        varchar idempotency_key
        bigint voided_by FK
        datetime voided_at
        varchar void_reason
    }
    sale_items {
        bigint id PK
        bigint sale_id FK
        bigint product_id FK
        decimal quantity
        decimal unit_price
        decimal unit_cost "for profit"
        decimal line_total
    }
    sale_payments {
        bigint id PK
        bigint sale_id FK
        decimal amount
        enum method "CASH | MOMO | AIRTEL | BANK | OTHER"
        varchar reference
    }
    customer_credits {
        bigint id PK
        bigint business_id FK
        bigint sale_id FK "unique"
        bigint customer_id FK
        decimal amount "unpaid part of sale"
        date due_date
        enum status "OPEN | PAID | VOIDED"
        bigint limit_override_by FK
        varchar override_reason
    }
    customer_credit_payments {
        bigint id PK
        bigint business_id FK
        bigint customer_credit_id FK
        decimal amount
        enum method
        varchar reference
        datetime paid_at
        bigint recorded_by FK
        varchar idempotency_key
        datetime reversed_at
    }
    purchases {
        bigint id PK
        bigint business_id FK
        bigint supplier_id FK
        varchar invoice_no
        date purchase_date
        decimal total
        enum status "RECEIVED | CANCELLED"
        bigint recorded_by FK
        varchar idempotency_key
    }
    purchase_items {
        bigint id PK
        bigint purchase_id FK
        bigint product_id FK
        decimal quantity
        decimal unit_cost
        decimal line_total
    }
    purchase_payments {
        bigint id PK
        bigint purchase_id FK
        decimal amount
        enum method
        varchar reference
    }
    supplier_credits {
        bigint id PK
        bigint business_id FK
        bigint purchase_id FK "unique"
        bigint supplier_id FK
        decimal amount
        date due_date
        enum status "OPEN | PAID | VOIDED"
    }
    supplier_credit_payments {
        bigint id PK
        bigint business_id FK
        bigint supplier_credit_id FK
        decimal amount
        enum method
        varchar reference
        datetime paid_at
        bigint recorded_by FK
        varchar idempotency_key
        datetime reversed_at
    }
    inventory_transactions {
        bigint id PK
        bigint business_id FK
        bigint product_id FK
        enum type "OPENING | PURCHASE | SALE | SALE_VOID | ADJUST_IN | ADJUST_OUT"
        decimal quantity "signed: + in, - out"
        decimal unit_cost
        varchar ref_type "sale, purchase, adjustment"
        bigint ref_id
        varchar reason
        bigint created_by FK
        datetime created_at
    }
    notifications {
        bigint id PK
        bigint business_id FK
        bigint user_id FK "nullable = all"
        varchar type
        json data
        datetime read_at
    }
    predictions {
        bigint id PK
        bigint business_id FK
        bigint product_id FK
        date period_start
        date period_end
        decimal predicted_qty
        decimal actual_qty "filled later"
        varchar model_version
        datetime generated_at
    }
    chat_sessions {
        bigint id PK
        bigint business_id FK
        bigint user_id FK
        datetime started_at
    }
    chat_messages {
        bigint id PK
        bigint session_id FK
        enum role "USER | ASSISTANT"
        text content
        char language "en | rw"
        varchar intent
        json entities
        datetime created_at
    }
    audit_logs {
        bigint id PK
        bigint business_id FK
        bigint user_id FK
        varchar action
        varchar entity_type
        bigint entity_id
        json before_data
        json after_data
        varchar ip_address
        datetime created_at
    }
```

## 3. Key constraints and indexes

| Table | Unique | Indexes |
|---|---|---|
| users | `email`, `phone` | — |
| business_users | (`business_id`, `user_id`) | `user_id` |
| categories | (`business_id`, `name`) | — |
| products | (`business_id`, `sku`) | (`business_id`, `name`), (`business_id`, `is_active`) |
| customers | — | (`business_id`, `name`), (`business_id`, `phone`) |
| suppliers | — | (`business_id`, `name`) |
| sales | (`business_id`, `receipt_no`), (`business_id`, `idempotency_key`) | (`business_id`, `sold_at`), `customer_id`, `user_id` |
| customer_credits | `sale_id` | (`business_id`, `status`, `due_date`), `customer_id` |
| customer_credit_payments | (`business_id`, `idempotency_key`) | `customer_credit_id`, (`business_id`, `paid_at`) |
| purchases | (`business_id`, `idempotency_key`), (`supplier_id`, `invoice_no`) | (`business_id`, `purchase_date`) |
| supplier_credits | `purchase_id` | (`business_id`, `status`, `due_date`), `supplier_id` |
| supplier_credit_payments | (`business_id`, `idempotency_key`) | `supplier_credit_id` |
| inventory_transactions | — | (`business_id`, `product_id`, `created_at`) |
| predictions | (`product_id`, `period_start`, `model_version`) | (`business_id`, `generated_at`) |
| audit_logs | — | (`business_id`, `created_at`), (`entity_type`, `entity_id`) |

**CHECK constraints (MySQL 8):** `amount > 0` on all payment tables; `quantity > 0` on sale/purchase items; `selling_price >= 0`, `cost_price >= 0`; `credit_limit IS NULL OR credit_limit >= 0`.

## 4. Transaction rules

| Operation | Rows written in ONE transaction | Locks |
|---|---|---|
| Cash sale | sales, sale_items, inventory_transactions (−), products.quantity_on_hand, sale_payments, audit_logs | `products` rows `FOR UPDATE`, in id order (avoids deadlocks) |
| Credit sale | as cash sale + customer_credits (+ sale_payments if initial payment > 0) | + `customers` row (for the limit check) |
| Void sale | sales.status, inventory_transactions (SALE_VOID +), products, customer_credits.status = VOIDED, audit_logs | sale row + products |
| Purchase | purchases, purchase_items, inventory_transactions (+), products (qty, cost), purchase_payments?, supplier_credits?, audit_logs | products rows |
| Customer repayment | customer_credit_payments, customer_credits.status, audit_logs | customer_credits row |
| Supplier payment | supplier_credit_payments, supplier_credits.status, audit_logs | supplier_credits row |
| Stock adjustment | inventory_transactions, products, audit_logs | product row |

## 5. Calculations (reference queries)

```sql
-- Customer credit balance
SELECT cc.amount - COALESCE(SUM(p.amount), 0) AS balance
FROM customer_credits cc
LEFT JOIN customer_credit_payments p
       ON p.customer_credit_id = cc.id AND p.reversed_at IS NULL
WHERE cc.id = ? AND cc.business_id = ?
GROUP BY cc.id;

-- Display status (OVERDUE is derived, never stored)
-- PAID     if balance = 0
-- OVERDUE  if balance > 0 AND due_date < CURRENT_DATE
-- PARTIAL  if balance > 0 AND some payment exists
-- UNPAID   otherwise

-- Stock reconciliation (should return zero rows)
SELECT p.id, p.quantity_on_hand, COALESCE(SUM(t.quantity), 0) AS ledger_qty
FROM products p
LEFT JOIN inventory_transactions t ON t.product_id = p.id
WHERE p.business_id = ?
GROUP BY p.id
HAVING p.quantity_on_hand <> ledger_qty;
```

**Worked check against guide §13.1:** credit sale of 11,600 with 5,000 paid at sale → `sale_payments` 5,000; `customer_credits.amount` = 6,600; repay 3,000 → balance 3,600; repay 3,600 → balance 0 → `PAID`. Purchase 325,000, paid 0 → `supplier_credits.amount` 325,000; pay 100,000 → 225,000; pay 225,000 → 0 → `PAID`. Stock rises at receipt whatever the payment state.

## 6. Data dictionary (summary)

| Table | Purpose | Personal data? | Retention |
|---|---|---|---|
| businesses | Tenant profile | Business phone | Life of account |
| users | Login identity, language | Name, email, phone | Life of account; deactivate, never delete if linked to transactions |
| business_users | Role in a business | — | — |
| categories, products | Catalogue | — | Deactivate, don't delete |
| customers | Credit customers | Name, phone | Keep while balances exist; anonymize on request after settlement |
| suppliers | Suppliers | Name, phone | As customers |
| sales, sale_items, sale_payments | Sales records | — | Keep (financial record) |
| customer_credits, customer_credit_payments | Receivables | — | Keep (financial record) |
| purchases, purchase_items, purchase_payments | Purchases | — | Keep |
| supplier_credits, supplier_credit_payments | Payables | — | Keep |
| inventory_transactions | Stock ledger | — | Keep |
| notifications | In-app alerts | — | 90 days |
| predictions | ML outputs + actuals | — | Keep for evaluation |
| chat_sessions, chat_messages | Assistant history | May contain names | 90 days [CONFIRM] |
| audit_logs | Security and financial trail | IP address | 1 year minimum [CONFIRM] |

A full column-level data dictionary (type, null, default, description) will be generated from the Prisma schema in Phase 7.

## 7. Requirements coverage check

| Requirement | Table(s) |
|---|---|
| FR-01–03 | users, businesses, business_users |
| FR-04 | categories, products |
| FR-05, FR-06 | sales, sale_items, sale_payments, inventory_transactions |
| FR-07 | purchases, purchase_items, inventory_transactions |
| FR-08, FR-09, FR-11, FR-12 | customer_credits, customer_credit_payments |
| FR-10 | supplier_credits, supplier_credit_payments, purchase_payments |
| FR-13 | all transaction tables (reports are queries, no extra tables) |
| FR-14, FR-28 | products.reorder_level, notifications |
| FR-16 | users.preferred_language |
| FR-17, FR-18 | chat_sessions, chat_messages |
| FR-19 | predictions |
| FR-20 | audit_logs |
| FR-26 | sales.status/voided_*, inventory_transactions SALE_VOID |

## 8. Open design questions

1. Multiple units per product (kg vs 25 kg bag)? If yes, add a `product_units` table with a conversion factor. Waiting on interview answer.
2. Login tokens: a stateless JWT plus a `refresh_tokens` table, or server sessions? To decide in Phase 8.
3. Customer advance payments (paying before buying) are **not supported** in v1 (overpayment is rejected).
