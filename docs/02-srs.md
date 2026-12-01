# SmartBiz AI — Software Requirements Specification (Phase 2)

> **Status:** DRAFT v0.1. Validate with shop-owner interviews and supervisor review before closing Phase 2.
> Priority: **M** = Must, **S** = Should, **C** = Could.

## 1. Introduction

### 1.1 Purpose
This document defines what SmartBiz AI must do (functional requirements) and how well it must do it (non-functional requirements). It is the reference for design, testing and the final report.

### 1.2 Definitions

| Term | Meaning |
|---|---|
| Business | A shop that uses the system. All data belongs to exactly one business (the tenant). |
| Cash sale | A sale paid in full at the time of sale (cash or manually recorded mobile money). |
| Credit sale | A sale where some or all of the amount is paid later by a named customer. |
| Customer credit | The amount a customer owes for a credit sale (receivable). |
| Supplier credit | The amount the business owes a supplier for goods received but not fully paid (payable). |
| Stock movement | A ledger entry that increases or decreases a product's quantity. |
| Intent | A fixed question type the assistant can answer, such as "customer balance". |
| RWF | Rwandan Franc. |

### 1.3 Users and roles

| Role | Summary |
|---|---|
| Owner (admin) | Full control of their business. |
| Manager | Daily operations; reports except user management. |
| Sales employee | POS, view products/customers, record customer repayments. |
| Accountant | Read financial data; record supplier payments; reports. |

## 2. Permission matrix (backend-enforced)

| Permission | Owner | Manager | Sales | Accountant |
|---|:-:|:-:|:-:|:-:|
| Manage business settings | ✔ | | | |
| Manage users and roles | ✔ | | | |
| Manage products, categories | ✔ | ✔ | | |
| View products and stock | ✔ | ✔ | ✔ | ✔ |
| Adjust stock | ✔ | ✔ | | |
| Manage customers | ✔ | ✔ | create only | view |
| Manage suppliers | ✔ | ✔ | | view |
| Create sale (POS) | ✔ | ✔ | ✔ | |
| Apply discount | ✔ | ✔ | | |
| Give credit sale | ✔ | ✔ | ✔ (within limit) | |
| Override credit limit | ✔ | ✔ | | |
| Void sale | ✔ | ✔ | | |
| Record customer repayment | ✔ | ✔ | ✔ | ✔ |
| Create purchase | ✔ | ✔ | | |
| Record supplier payment | ✔ | ✔ | | ✔ |
| View sales reports | ✔ | ✔ | own sales | ✔ |
| View receivables / payables / profit | ✔ | ✔ | | ✔ |
| Use assistant | ✔ | ✔ | ✔ | ✔ |
| View forecasts | ✔ | ✔ | | ✔ |
| View audit log | ✔ | | | |

The assistant obeys the same matrix. A sales employee asking "How much do we owe supplier X?" gets a polite refusal.

## 3. Functional requirements

### 3.1 Authentication and business setup
| ID | Requirement | P |
|---|---|---|
| FR-01 | Users register with name, phone or email, and password; and log in securely. | M |
| FR-01.1 | Passwords are hashed (bcrypt/argon2). Sessions use secure, expiring tokens. | M |
| FR-01.2 | Repeated failed logins are rate-limited. | S |
| FR-02 | A registering owner creates a business (name, address, phone, TIN optional). | M |
| FR-02.1 | All business data is isolated: a user can only access businesses they belong to. | M |
| FR-03 | The owner invites/creates staff users and assigns one role per business. | M |
| FR-03.1 | Permissions are checked on every API request, not only in the UI. | M |

### 3.2 Products and categories
| ID | Requirement | P |
|---|---|---|
| FR-04 | Create, view, edit and deactivate products (name, SKU/barcode, category, unit, cost price, selling price, reorder level). | M |
| FR-04.1 | SKU is unique within a business. | M |
| FR-04.2 | Products with history are deactivated, never deleted. | M |
| FR-04.3 | Search and paginate products. | M |

### 3.3 Customers and suppliers
| ID | Requirement | P |
|---|---|---|
| FR-21 | Manage customers: name, phone, optional credit limit, notes. | M |
| FR-22 | Customer page shows credit sales, repayments and outstanding balance. | M |
| FR-23 | Manage suppliers: name, phone, contact person. | M |
| FR-24 | Supplier page shows purchases, payments and outstanding payable. | M |
| FR-25 | Warn about possible duplicate customers/suppliers (same phone). | S |

### 3.4 Point of sale
| ID | Requirement | P |
|---|---|---|
| FR-05 | Build a cart by searching products; set quantities; record payment method (cash, MoMo, Airtel Money, bank, other) and reference. | M |
| FR-05.1 | The server recalculates prices and totals; browser totals are ignored. | M |
| FR-05.2 | Discounts only for permitted roles. | S |
| FR-05.3 | Generate a printable/shareable receipt with a receipt number. | M |
| FR-06 | A completed sale creates one stock movement per item, in the same database transaction. | M |
| FR-06.1 | A sale is rejected if stock would go negative (unless the business enables it). | M |
| FR-26 | Authorized users can void a sale; this restores stock through reversing movements and is audited. | S |

### 3.5 Inventory and purchases
| ID | Requirement | P |
|---|---|---|
| FR-07 | Record supplier purchases with items, quantities and unit costs; receiving goods increases stock. | M |
| FR-07.1 | Record opening stock and stock adjustments with a reason (damage, loss, count correction). | M |
| FR-07.2 | Stock on hand = sum of stock movements (the ledger is the source of truth). | M |
| FR-14 | Show low-stock alerts when on-hand ≤ reorder level. | M |

### 3.6 Customer credit
| ID | Requirement | P |
|---|---|---|
| FR-08 | A sale can be marked credit (full or partly paid) for a named customer, with a due date. | M |
| FR-08.1 | If the new balance would exceed the customer's credit limit, block it unless a permitted user overrides; the override is audited. | M |
| FR-09 | Record partial and full repayments as separate records (amount, date, method, reference, recorded by). | M |
| FR-09.1 | Reject zero, negative and overpayments. | M |
| FR-09.2 | Prevent duplicate submissions (idempotency key). | M |
| FR-11 | Balance = credit amount − sum of valid repayments. | M |
| FR-12 | Status: `PAID` (balance 0), `OVERDUE` (past due and balance > 0), `PARTIAL` (some paid), `UNPAID`. | M |
| FR-27 | Issue a receipt for each repayment. | S |

### 3.7 Supplier credit
| ID | Requirement | P |
|---|---|---|
| FR-10 | A purchase can be paid, partly paid or on credit, with supplier invoice number and due date. | M |
| FR-10.1 | Record partial/full supplier payments with the same safety rules as FR-09.1/09.2. | M |
| FR-10.2 | Supplier balance = invoice total − sum of valid payments. Same status rules as FR-12. | M |
| FR-10.3 | Receiving goods on credit increases stock but records no cash outflow. | M |

### 3.8 Reports and dashboard
| ID | Requirement | P |
|---|---|---|
| FR-13 | Date-filtered reports: sales (by day/product/employee), inventory, receivables, payables, payments. | M |
| FR-13.1 | Dashboard: today's sales, cash received, outstanding receivables, payables, low stock, overdue counts. | M |
| FR-13.2 | Reports clearly define revenue vs. cash received vs. receivables vs. payables. | M |
| FR-13.3 | Estimated gross profit (sales − cost of goods sold). | S |
| FR-13.4 | Export reports to CSV/PDF. | C |

### 3.9 Bilingual interface
| ID | Requirement | P |
|---|---|---|
| FR-15 | All interface text (menus, forms, validation, statuses, notifications) is available in English and Kinyarwanda. | M |
| FR-16 | Users choose a language (`en`/`rw`); it is saved to their profile and loaded after login. | M |
| FR-16.1 | Amounts are formatted as `12,500 RWF`; dates are formatted consistently in both languages. | M |

### 3.10 Assistant (chatbot)
| ID | Requirement | P |
|---|---|---|
| FR-17 | Accept questions in English or Kinyarwanda and reply in the user's selected language. | M |
| FR-18 | Map each question to one supported intent; call a pre-approved backend function. The AI never writes SQL. | M |
| FR-18.1 | Supported intents (v1): customer balance, supplier balance, overdue customers, overdue suppliers, sales summary (today/week/month/range), low-stock products, customer last payment / payment history, product stock level, demand forecast. | M |
| FR-18.2 | Names are matched only within the current business; if several match, the assistant asks the user to choose. | M |
| FR-18.3 | Financial answers include an "as of" time and date range. | M |
| FR-18.4 | Unknown or unauthorized questions get a clear message; no amounts are invented. | M |
| FR-18.5 | Keep chat history and support simple follow-ups ("and last month?"). | S |
| FR-18.6 | If the AI provider is unavailable, show suggested-question buttons that still work. | S |

### 3.11 Machine learning
| ID | Requirement | P |
|---|---|---|
| FR-19 | Weekly demand forecast per product (next 1–4 weeks), shown with horizon, model version and last-updated time. | M |
| FR-19.1 | Suggested reorder quantity = forecast demand over lead time − current stock (owner decides). | S |
| FR-19.2 | Predictions are stored and later compared with actual sales. | S |

### 3.12 Audit and notifications
| ID | Requirement | P |
|---|---|---|
| FR-20 | Audit log for: login, user/role changes, price changes, stock adjustments, voids, credit overrides, all payments. | M |
| FR-28 | In-app notifications: low stock, customer credit due/overdue, supplier payment due. | M |

## 4. Non-functional requirements

| ID | Category | Requirement | P |
|---|---|---|---|
| NFR-01 | Security | OWASP Top-10 protections: input validation, parameterized queries (ORM), hashed passwords, HTTPS, secure cookies/tokens, CORS restricted. | M |
| NFR-02 | Security | Every query on business data is filtered by `business_id` from the authenticated session, never from the request body. | M |
| NFR-03 | Reliability | Sales, purchases, stock movements and payments use database transactions (all or nothing). | M |
| NFR-04 | Accuracy | Money stored as `DECIMAL(14,2)`; no floating-point money arithmetic. | M |
| NFR-05 | Performance | Common pages and API calls respond in < 2 s at the project test load (≈10 concurrent users, 10k sales). | S |
| NFR-06 | Usability | A new employee can complete a cash sale in either language without help after a 5-minute demo (verified in UAT). | M |
| NFR-07 | Responsiveness | Usable at 360 px phone width, tablet and desktop. | M |
| NFR-08 | Availability | If the AI service is down, all core operations still work and the UI shows a clear message. | M |
| NFR-09 | Privacy | Only necessary personal data is collected; customer names/phones are not sent to external AI providers unless required, and then only the minimum. | M |
| NFR-10 | Maintainability | Modular code, TypeScript strict mode, linting, migrations under version control, documented API. | M |
| NFR-11 | Backup | Database backups can be restored (tested once before handover). | M |
| NFR-12 | Localization | No hardcoded UI strings; translation coverage 100% for EN and RW. | M |

## 5. Main workflows

### WF-1 Cash sale
1. Employee searches/adds products to the cart → 2. Server validates stock and recalculates totals → 3. Employee selects a payment method → 4. In one transaction: create sale + items + stock movements (OUT) + payment record → 5. Show the receipt.
**Exceptions:** insufficient stock → error; product inactive → error; duplicate submit → the same sale is returned.

### WF-2 Customer credit sale
1–2 as WF-1 → 3. Select customer, initial payment (0…total), due date → 4. Check credit limit (override if permitted) → 5. One transaction: sale + items + stock movements + customer_credit (amount = total − initial payment) + initial payment record if > 0 → 6. Receipt shows the balance.

### WF-3 Customer repayment
1. Open a customer's credit → 2. Enter amount (≤ balance), method, reference → 3. One transaction: insert repayment, recompute status → 4. Repayment receipt; audit entry.

### WF-4 Supplier purchase (paid / partial / credit)
1. Choose supplier, enter invoice no., items, quantities, unit costs → 2. Choose amount paid now and due date → 3. One transaction: purchase + items + stock movements (IN) + supplier_credit (if unpaid balance) + payment (if > 0).

### WF-5 Supplier payment
Same as WF-3 against a supplier credit.

### WF-6 Assistant question
1. User types a question → 2. Interpreter returns {intent, entities, language} → 3. Backend checks permission → 4. Resolve entities within the business (ask if ambiguous) → 5. Call the approved function → 6. Build the answer from a template in the user's language, with an "as of" time → 7. Save message and audit if sensitive.

## 6. User stories and acceptance criteria (core)

**US-01 Login** — *As a staff member, I want to log in so that I can use my shop's system.*
- Given valid credentials, I see the dashboard in my saved language.
- Given a wrong password 5 times, further attempts are delayed.

**US-02 Tenant isolation** — *As an owner, I want my data hidden from other businesses.*
- Requesting `/api/customers/{id}` for another business's customer returns 404 and no data.

**US-03 Cash sale** — *As a sales employee, I want to sell quickly and print a receipt.*
- Selling 2 × product A (1,500 RWF) gives a total of 3,000 RWF, computed by the server.
- Stock of A drops by exactly 2; double-clicking "Complete" does not create two sales.
- Selling more than the stock on hand is rejected with a translated message.

**US-04 Credit sale** — *As an employee, I want to sell on credit to a known customer.*
- Credit sale of 11,600 RWF with 5,000 RWF paid → balance 6,600 RWF, status PARTIAL.
- If the customer's limit is exceeded, a sales employee is blocked and a manager can override (audited).

**US-05 Repayment** — *As an employee, I want to record a repayment.*
- Repaying 3,000 → balance 3,600; repaying 3,600 → balance 0, status PAID.
- Repaying 4,000 when 3,600 is due → rejected.

**US-06 Overdue** — *As an owner, I want to see who is late.*
- A credit with balance > 0 and a due date before today appears as OVERDUE in lists, the dashboard and the assistant.

**US-07 Purchase on credit** — *As a manager, I want to record goods received on credit.*
- Invoice 325,000, paid 100,000 → payable 225,000; stock increases by the received quantities; cash outflow = 100,000 only.

**US-08 Supplier payment** — paying 225,000 later → payable 0, status PAID.

**US-09 Language** — *As a user, I want the system in Kinyarwanda.*
- Switching to Ikinyarwanda translates all visible labels; after logout/login it stays Ikinyarwanda.

**US-10 Assistant balance** — *As an owner, I ask "Jean adufitiye umwenda ungana iki?"*
- I get Jean's correct balance in Kinyarwanda with an "as of" time; if there are two Jeans, I am asked to choose.

**US-11 Assistant permission** — *As a sales employee, I ask for a supplier balance.*
- I get a refusal and no amount.

**US-12 Forecast** — *As an owner, I see next week's expected sales of rice with a suggested reorder quantity, the forecast horizon and the model's limitations.*

## 7. Constraints
- Stack fixed by the project guide (React/TS, Express/TS, MySQL, Python/FastAPI).
- Budget: free or low-cost hosting.
- Single developer [CONFIRM], about 16 weeks.

## 8. Open questions (to answer in interviews)
1. Do shops need multiple units per product (e.g. sell rice per kg and per 25 kg bag)?
2. Is VAT shown on receipts? (Tax filing remains out of scope.)
3. Do shops accept returns? How are they handled today?
4. Typical credit period for customers and suppliers?
5. Which assistant questions do owners actually ask (exact words in Kinyarwanda)?
