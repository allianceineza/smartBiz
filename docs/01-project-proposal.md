# SmartBiz AI — Project Proposal and Scope (Phase 1)

> **Status:** DRAFT for supervisor review. Items marked **[CONFIRM]** need a supervisor decision before Phase 2 can be closed.

## 1. Title

**Design and Implementation of an AI-Powered Bilingual Business Management System for Small Businesses in Rwanda** [CONFIRM]

## 2. Background

Many small retail businesses in Rwanda (boutiques, mini-markets, hardware shops, pharmacies) still record sales, stock and credit in notebooks or spreadsheets. Selling to customers on credit ("ideni") and receiving stock from suppliers to be paid later are common, but they are hard to track by hand. Most business software is English-only, which makes it harder to use for owners and staff who prefer Kinyarwanda.

## 3. Problem statement

Small retail businesses do not have one affordable, easy-to-use tool in their own language that records sales and stock together with money owed by customers and to suppliers. As a result they:

- lose track of credit sales and repayments;
- miss supplier payment due dates;
- cannot see reliable stock levels, so they run out of or over-buy products;
- make purchasing decisions without looking at their sales history.

## 4. Aim

To design, build and evaluate a secure, bilingual web application that manages sales, inventory, customer credit and supplier credit for small retail businesses, with a demand-forecasting model and a conversational assistant that answers questions from the business's own records.

## 5. Specific objectives

| # | Objective | How it is measured |
|---|---|---|
| O1 | Build secure management of users, roles, businesses, products, customers and suppliers. | Auth and permission tests pass; tenant-isolation tests pass. |
| O2 | Automate cash sales, credit sales, purchases, stock movements and payments. | Financial test cases (guide §13.1) pass. |
| O3 | Track customer and supplier balances, including partial payments, due dates and overdue status. | Balances reconcile with transaction records. |
| O4 | Provide date-filtered reports and a dashboard. | Report totals match underlying transactions. |
| O5 | Build and evaluate a demand-forecasting model. | MAE/RMSE compared with a naïve baseline on held-out data. |
| O6 | Provide a bilingual assistant that answers authorized business questions in English and Kinyarwanda. | Intent accuracy and answer correctness on a bilingual test set; no restricted data leaked. |
| O7 | Evaluate usability with real users in both languages. | User acceptance test results and feedback. |

## 6. Research questions

1. How do small retail businesses in Rwanda currently record sales, stock and credit, and what problems do they face?
2. Can one integrated bilingual system record these operations accurately and be easy for shop staff to use?
3. How accurately can product-level demand be forecast from small-shop sales history, compared with a simple baseline?
4. Can an intent-based assistant correctly answer business questions asked in English and Kinyarwanda without exposing unauthorized data?

## 7. Scope

### 7.1 In scope (core — Must have)

- Registration, login, business profile, roles (Owner, Manager, Sales employee, Accountant) with backend-enforced permissions.
- Multi-business data model (each business's data is isolated).
- Products and categories, with cost price, selling price, SKU and reorder level.
- Customers (with optional credit limit) and suppliers.
- Point of sale: cart, server-calculated totals, cash / mobile-money (recorded manually) payment, receipt.
- Inventory ledger: opening stock, purchases received, sales, adjustments; low-stock alerts.
- Supplier purchases, including purchases on credit and supplier payments.
- Customer credit sales, partial initial payment, due dates, repayments, overdue status.
- Reports and dashboard: sales, stock, receivables, payables, payments.
- Full English and Kinyarwanda interface, saved per user.
- Audit log for financial and administrative actions.

### 7.2 In scope (AI)

- **Demand forecasting** for products (one well-evaluated model; Must).
- **Bilingual assistant** using fixed intents mapped to pre-approved backend queries (Must). It never writes or runs its own SQL and never changes financial data.

### 7.3 Optional (Could have, only if time and data allow)

- Price recommendation or sales anomaly detection.
- Returns and void/reversal of sales beyond a basic authorized void.

### 7.4 Out of scope

- Mobile app and offline-first operation (the web app will be responsive instead).
- Direct integration with MTN MoMo, Airtel Money, banks or payment gateways.
- Automated SMS (in-app notifications only).
- Full accounting, VAT/EBM tax filing, regulatory reports.
- **Cash loans** (lending/borrowing money with interest). Supplier credit means *goods received now, paid later* only. [CONFIRM]
- AI credit approval or any automatic financial decision.
- Automatic price changes.

## 8. Target users

Small retail shops in [CONFIRM: city/district, e.g. Kigali — Nyarugenge] with 1–10 staff. The first version targets **retail shops only**. [CONFIRM]

## 9. Assumptions

- Shops have at least one smartphone, tablet or computer with internet access during working hours.
- Currency is Rwandan Franc (RWF) with no decimal subunits in display; stored as DECIMAL.
- 3–5 shops will agree to interviews and, if possible, share anonymized historical sales data.
- A fluent Kinyarwanda speaker is available to review translations.

## 10. Limitations

- If real sales history is not available, the forecasting model will be trained on a **clearly labelled synthetic dataset**, and its results will not be presented as evidence from real businesses.
- Kinyarwanda language support depends on the quality of the intent-matching approach; it is evaluated on a fixed test set, not on open conversation.
- The system is a pilot, not a certified accounting product.

## 11. Methodology

SDLC with iterative (incremental) development: requirements → design → phased implementation with tests → user evaluation. Requirements are gathered through interviews and observation with the shops' permission.

## 12. Technology

React + TypeScript, Node.js + Express + TypeScript, MySQL (Prisma ORM), Python + FastAPI + scikit-learn, i18next. Git + GitHub.

## 13. Decisions needed from the supervisor

| # | Question | Proposed answer |
|---|---|---|
| D1 | Is the title above approved? | Yes, as written |
| D2 | Retail shops only for version 1? | Yes |
| D3 | Supplier credit = goods on deferred payment; cash loans excluded? | Yes, exclude cash loans |
| D4 | Is one ML model (demand forecasting) enough for the AI component, with the assistant as the second AI feature? | Yes |
| D5 | Is synthetic data acceptable if real data cannot be obtained? | Yes, clearly labelled |
| D6 | Required report format / chapter structure and submission dates? | — |
| D7 | Is ethical approval / a consent form needed for interviews? | — |
