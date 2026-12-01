# SmartBiz AI — Use Cases and Process Models (Phase 3)

> **Status:** DRAFT v0.1. Diagrams are written in Mermaid, which GitHub draws automatically. Every diagram links back to SRS requirement IDs (`docs/02-srs.md`). For the final report, redraw these in draw.io if the university requires UML notation.

## 1. Actors

| Actor | Type | Description |
|---|---|---|
| Owner | Primary | Owns the business account; full permissions. |
| Manager | Primary | Runs daily operations. |
| Sales employee | Primary | Uses the POS and records customer repayments. |
| Accountant | Primary | Reviews finances; records supplier payments. |
| System administrator | Supporting | Deploys the system, runs backups and creates the first owner. Has no business-data role. |
| AI service | External system | Python service that returns demand forecasts. |
| Language model / intent interpreter | External system | Turns a question into an intent and entities. Never touches the database. |
| Customer, Supplier | Off-stage | Do not log in; their data is recorded by staff. |

## 2. Use case diagram

Mermaid has no UML use case shape, so actors are shown on the left and use cases as rounded boxes grouped by module. Lines mean "can perform" (see the SRS permission matrix for details).

```mermaid
flowchart LR
    Owner([👤 Owner])
    Manager([👤 Manager])
    Sales([👤 Sales employee])
    Acct([👤 Accountant])
    AIS[[AI forecast service]]
    LLM[[Intent interpreter]]

    subgraph SYS["SmartBiz AI"]
      direction TB
      subgraph ACC[Account and setup]
        UC1(UC-01 Log in / log out)
        UC2(UC-02 Manage business profile)
        UC3(UC-03 Manage users and roles)
        UC4(UC-04 Change language)
      end
      subgraph MD[Master data]
        UC5(UC-05 Manage products and categories)
        UC6(UC-06 Manage customers)
        UC7(UC-07 Manage suppliers)
      end
      subgraph OPS[Operations]
        UC8(UC-08 Make cash sale)
        UC9(UC-09 Make credit sale)
        UC10(UC-10 Void sale)
        UC11(UC-11 Record purchase)
        UC12(UC-12 Adjust stock)
      end
      subgraph FIN[Credit and payments]
        UC13(UC-13 Record customer repayment)
        UC14(UC-14 Record supplier payment)
        UC15(UC-15 View balances and overdue)
      end
      subgraph INS[Insight]
        UC16(UC-16 View dashboard and reports)
        UC17(UC-17 Ask the assistant)
        UC18(UC-18 View demand forecast)
        UC19(UC-19 View audit log)
      end
    end

    Owner --- ACC & MD & OPS & FIN & INS
    Manager --- ACC & MD & OPS & FIN & INS
    Sales --- ACC & OPS & FIN & INS
    Acct --- ACC & FIN & INS
    UC18 -.-> AIS
    UC17 -.-> LLM
    UC17 -.->|includes| UC18
```

A line from an actor to a module means the actor can use **some or all** of that module's use cases. The table gives the exact access:

| Use case | Owner | Manager | Sales | Accountant |
|---|:-:|:-:|:-:|:-:|
| UC-01 Log in / out, UC-04 Change language | ✔ | ✔ | ✔ | ✔ |
| UC-02 Business profile, UC-03 Users and roles | ✔ | | | |
| UC-05 Products and categories | ✔ | ✔ | | |
| UC-06 Customers | ✔ | ✔ | create | view |
| UC-07 Suppliers | ✔ | ✔ | | view |
| UC-08 Cash sale, UC-09 Credit sale | ✔ | ✔ | ✔ | |
| UC-10 Void sale, UC-11 Purchase, UC-12 Adjust stock | ✔ | ✔ | | |
| UC-13 Customer repayment | ✔ | ✔ | ✔ | ✔ |
| UC-14 Supplier payment, UC-15 Balances | ✔ | ✔ | | ✔ |
| UC-16 Reports | ✔ | ✔ | own sales | ✔ |
| UC-17 Assistant | ✔ | ✔ | ✔ (limited) | ✔ |
| UC-18 Forecast | ✔ | ✔ | | ✔ |
| UC-19 Audit log | ✔ | | | |

**Relationships**
- UC-09 *Make credit sale* **extends** UC-08 *Make cash sale* (a credit sale is a sale with an unpaid balance).
- UC-08, UC-09, UC-11, UC-13, UC-14 **include** "Write audit log" and "Update stock / balance in one transaction".
- UC-17 *Ask the assistant* **includes** permission checking, and may include UC-15 or UC-18 depending on the intent.

## 3. Use case descriptions (key cases)

### UC-08 Make cash sale (FR-05, FR-06)
| Field | Content |
|---|---|
| Actors | Sales employee, Manager, Owner |
| Precondition | User is logged in with the `sale.create` permission; products exist with stock. |
| Main flow | 1. Search and add products. 2. Adjust quantities. 3. Choose payment method. 4. Press *Complete*. 5. System validates, saves the sale, reduces stock and shows the receipt. |
| Alternative | 3a. Manager applies a discount. |
| Exceptions | E1 Insufficient stock → message, nothing saved. E2 Product deactivated meanwhile → message. E3 Double click / network retry → the same sale is returned (idempotency key). |
| Postcondition | Sale, items, stock movements, payment and audit entry exist. |

### UC-09 Make credit sale (FR-08)
| Field | Content |
|---|---|
| Precondition | As UC-08; a customer record exists or is created on the spot. |
| Main flow | 1–2 as UC-08. 3. Choose *Credit*, select the customer, enter the initial payment (can be 0) and due date. 4. System checks the credit limit. 5. Saves sale + customer credit. 6. Receipt shows the remaining balance. |
| Exceptions | E4 Credit limit exceeded → blocked for sales employees; a Manager/Owner may override with a reason (audited). E5 Initial payment ≥ total → treated as a cash sale. E6 Due date in the past → validation error. |

### UC-13 Record customer repayment (FR-09, FR-11, FR-12)
| Field | Content |
|---|---|
| Main flow | 1. Open the customer. 2. Select an open credit. 3. Enter amount, method, reference. 4. System saves the payment, recomputes the status and prints a receipt. |
| Exceptions | E7 Amount ≤ 0 or > balance → rejected. E8 Duplicate submit → only one payment is saved. E9 The credit belongs to another business → 404. |

### UC-11 Record purchase (FR-07, FR-10)
| Field | Content |
|---|---|
| Main flow | 1. Choose supplier, enter invoice no. and date. 2. Add products, quantities and unit costs. 3. Enter the amount paid now (0…total) and the due date if not fully paid. 4. System saves the purchase, increases stock, creates a supplier credit for the unpaid part. |
| Exceptions | E10 Duplicate invoice number for the same supplier → warning. E11 Quantity or cost ≤ 0 → rejected. |

### UC-17 Ask the assistant (FR-17, FR-18)
| Field | Content |
|---|---|
| Main flow | 1. User types a question (EN/RW). 2. Interpreter returns intent + entities. 3. System checks permission. 4. Resolves names within the business. 5. Runs the approved query. 6. Replies in the user's language with an "as of" time. |
| Exceptions | E12 Unknown intent → "I can answer questions about…" plus suggestions. E13 Not permitted → refusal, no figures. E14 Several matching names → asks the user to choose. E15 Interpreter offline → suggestion buttons still work. |

## 4. Activity diagrams

### 4.1 Cash sale and credit sale (WF-1, WF-2)

```mermaid
flowchart TD
    A([Start]) --> B[Search and add products to cart]
    B --> C[Set quantities]
    C --> D{Payment type?}
    D -->|Cash / MoMo / bank| E[Select method and reference]
    D -->|Credit| F[Select or create customer]
    F --> G[Enter initial payment and due date]
    G --> H{Within credit limit?}
    H -->|No| I{User may override?}
    I -->|No| J[Show 'limit exceeded'] --> Z1([End – nothing saved])
    I -->|Yes| K[Enter override reason]
    H -->|Yes| L
    K --> L
    E --> L[Press Complete]
    L --> M[Server: load prices, recompute totals]
    M --> N[BEGIN TRANSACTION<br/>lock product rows]
    N --> O{Enough stock for every item?}
    O -->|No| P[ROLLBACK] --> Q[Show 'insufficient stock'] --> Z1
    O -->|Yes| R[Insert sale + sale items]
    R --> S[Insert stock movements OUT<br/>update on-hand quantity]
    S --> T{Credit?}
    T -->|No| U[Insert sale payment = total]
    T -->|Yes| V[Insert initial payment if > 0<br/>Insert customer credit for the unpaid part]
    U --> W[Write audit log]
    V --> W
    W --> X[COMMIT]
    X --> Y[Show receipt; low-stock check → notification]
    Y --> Z2([End])
```

### 4.2 Customer repayment (WF-3)

```mermaid
flowchart TD
    A([Start]) --> B[Open customer → select open credit]
    B --> C[Enter amount, method, reference]
    C --> D[Submit with idempotency key]
    D --> E{Key already used?}
    E -->|Yes| F[Return the existing payment] --> Z([End])
    E -->|No| G[BEGIN TRANSACTION<br/>lock credit row]
    G --> H[Balance = amount − sum of payments]
    H --> I{0 < amount ≤ balance?}
    I -->|No| J[ROLLBACK → show error] --> Z
    I -->|Yes| K[Insert repayment]
    K --> L{New balance = 0?}
    L -->|Yes| M[Status = PAID]
    L -->|No| N[Status = PARTIAL]
    M --> O[Audit log → COMMIT]
    N --> O
    O --> P[Show repayment receipt] --> Z
```

### 4.3 Supplier purchase on credit (WF-4)

```mermaid
flowchart TD
    A([Start]) --> B[Select supplier, invoice no., date]
    B --> C[Add products, quantities, unit costs]
    C --> D[Enter amount paid now and due date]
    D --> E[Server recomputes total]
    E --> F{0 ≤ paid ≤ total?}
    F -->|No| G[Show error] --> Z([End])
    F -->|Yes| H[BEGIN TRANSACTION]
    H --> I[Insert purchase + purchase items]
    I --> J[Insert stock movements IN<br/>update on-hand quantity and latest cost]
    J --> K{Paid now > 0?}
    K -->|Yes| L[Insert purchase payment]
    K -->|No| M
    L --> M{Unpaid = total − paid > 0?}
    M -->|Yes| N[Insert supplier credit with due date]
    M -->|No| O
    N --> O[Audit log → COMMIT]
    O --> Z
```

### 4.4 Supplier payment (WF-5)

Same logic as 4.2, applied to a `supplier_credit`. Permitted roles: Owner, Manager, Accountant.

### 4.5 Assistant question (WF-6)

```mermaid
flowchart TD
    A([User sends question]) --> B[Save user message]
    B --> C[Interpreter: intent, entities, language]
    C --> D{Interpreter available?}
    D -->|No| E[Fallback: keyword rules + suggestion buttons]
    D -->|Yes| F{Known intent?}
    E --> F
    F -->|No| G[Reply: 'I can help with…' + suggestions]
    F -->|Yes| H{User role allows intent?}
    H -->|No| I[Reply: not permitted – no figures]
    H -->|Yes| J[Resolve names within current business]
    J --> K{Matches}
    K -->|0| L[Reply: not found]
    K -->|>1| M[Ask user to choose]
    K -->|1| N[Call approved backend function]
    N --> O[Fill answer template in user's language<br/>with 'as of' time]
    G --> P[Save reply; audit if sensitive]
    I --> P
    L --> P
    M --> P
    O --> P
    P --> Q([Show reply])
```

## 5. Context diagram (DFD Level 0 context)

```mermaid
flowchart LR
    Staff[/Business staff<br/>Owner · Manager · Sales · Accountant/]
    Admin[/System administrator/]
    AI[/AI forecast service/]
    NLP[/Intent interpreter/]
    S((0<br/>SmartBiz AI))

    Staff -- login details, products, sales,<br/>purchases, payments, questions --> S
    S -- receipts, balances, reports,<br/>alerts, answers, forecasts --> Staff
    Admin -- deployment, backups,<br/>first owner account --> S
    S -- logs, backup status --> Admin
    S -- anonymised sales history --> AI
    AI -- demand forecasts --> S
    S -- question text only --> NLP
    NLP -- intent + entities --> S
```

## 6. Level 1 DFD

Processes are numbered circles, data stores are `D#`. Data stores map to the database tables in `docs/04-database-design.md`.

```mermaid
flowchart TB
    Staff[/Staff/]
    AI[/AI service/]
    NLP[/Intent interpreter/]

    P1((1.0<br/>Authenticate<br/>and authorise))
    P2((2.0<br/>Manage<br/>master data))
    P3((3.0<br/>Process<br/>sales))
    P4((4.0<br/>Process<br/>purchases))
    P5((5.0<br/>Manage<br/>inventory))
    P6((6.0<br/>Manage credit<br/>and payments))
    P7((7.0<br/>Produce<br/>reports))
    P8((8.0<br/>Answer<br/>questions))
    P9((9.0<br/>Forecast<br/>demand))

    D1[(D1 Users and businesses)]
    D2[(D2 Products, customers, suppliers)]
    D3[(D3 Sales)]
    D4[(D4 Purchases)]
    D5[(D5 Stock movements)]
    D6[(D6 Credits and payments)]
    D7[(D7 Audit log)]
    D8[(D8 Chat history)]
    D9[(D9 Predictions)]

    Staff -- credentials --> P1
    P1 <--> D1
    P1 -- session + role --> Staff

    Staff -- product/customer/supplier data --> P2
    P2 <--> D2

    Staff -- cart, payment --> P3
    D2 -- prices --> P3
    P3 --> D3
    P3 -- items sold --> P5
    P3 -- unpaid amount --> P6
    P3 -- receipt --> Staff

    Staff -- invoice, items --> P4
    P4 --> D4
    P4 -- items received --> P5
    P4 -- unpaid amount --> P6

    Staff -- adjustments --> P5
    P5 <--> D5
    P5 -- low-stock alert --> Staff

    Staff -- repayments, supplier payments --> P6
    P6 <--> D6
    P6 -- balances, overdue --> Staff

    D3 & D4 & D5 & D6 --> P7
    P7 -- reports, dashboard --> Staff

    Staff -- question --> P8
    P8 -- question text --> NLP
    NLP -- intent --> P8
    D2 & D3 & D5 & D6 & D9 -- query results --> P8
    P8 <--> D8
    P8 -- answer --> Staff

    D3 -- sales history --> P9
    P9 <--> AI
    P9 --> D9
    D9 -- forecasts --> Staff

    P3 & P4 & P5 & P6 & P1 -- events --> D7
```

## 7. Exception catalogue

| Code | Situation | System response | Requirement |
|---|---|---|---|
| E1 | Insufficient stock at sale | Reject whole sale, nothing saved | FR-06.1 |
| E3/E8 | Duplicate sale or payment submission | Return the original record; no second posting | FR-09.2 |
| E4 | Credit limit exceeded | Block; permitted override with reason, audited | FR-08.1 |
| E7 | Payment zero, negative or more than the balance | Reject with translated message | FR-09.1 |
| E9 | Record of another business requested | 404 Not Found, no data, security log entry | FR-02.1 |
| E13 | Assistant question not permitted for role | Polite refusal, no figures | FR-18.4 |
| E15 | AI / interpreter unavailable | Core features continue; fallback message | NFR-08 |
| E16 | Credit past due with balance > 0 | Shown as OVERDUE; notification | FR-12, FR-28 |

## 8. Traceability (use case → requirements)

| Use case | Requirements |
|---|---|
| UC-01 | FR-01, FR-01.1, FR-01.2 |
| UC-02, UC-03 | FR-02, FR-03, FR-03.1 |
| UC-04 | FR-15, FR-16 |
| UC-05 | FR-04 |
| UC-06, UC-07 | FR-21 – FR-25 |
| UC-08 | FR-05, FR-06 |
| UC-09 | FR-08 |
| UC-10 | FR-26 |
| UC-11 | FR-07, FR-10 |
| UC-12 | FR-07.1, FR-14 |
| UC-13 | FR-09, FR-11, FR-12, FR-27 |
| UC-14 | FR-10.1, FR-10.2 |
| UC-15 | FR-11, FR-12 |
| UC-16 | FR-13 |
| UC-17 | FR-17, FR-18 |
| UC-18 | FR-19 |
| UC-19 | FR-20 |
