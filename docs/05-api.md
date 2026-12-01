# SmartBiz AI — API Reference

> Living document: updated as each module is built. Base URL in development: `http://localhost:5173/api` (proxied to the backend on port 4000).

## Conventions

- JSON requests and responses.
- **Authentication:** after register/login the server sets an `sb_token` cookie (httpOnly, SameSite=Lax, Secure in production, 8 h). API tools such as Postman may instead send `Authorization: Bearer <token>`.
- **Business context:** business endpoints act on the business given in the `X-Business-Id` header. If it is missing and the user belongs to exactly one business, that business is used. The business is always checked against the user's memberships; a `businessId` in the body is never trusted.
- **Errors** have one shape. `code` is language-neutral; the frontend translates it.

  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "Invalid request data",
               "details": [{ "field": "password", "code": "PASSWORD_TOO_SHORT" }] } }
  ```

| Status | Typical codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON`, `CANNOT_CHANGE_OWN_ROLE`, `CANNOT_DEACTIVATE_SELF` |
| 401 | `AUTH_REQUIRED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `BUSINESS_ACCESS_DENIED`, `NO_BUSINESS`, `BUSINESS_REQUIRED` |
| 404 | `NOT_FOUND` (also used for records of another business), `ROUTE_NOT_FOUND` |
| 409 | `USER_EXISTS`, `DUPLICATE` |
| 429 | `TOO_MANY_ATTEMPTS` (10 login/register attempts per 15 min per IP) |

## Health

### `GET /api/health` — public
`200 {"status":"ok","database":"ok"}` or `503` if the database is unreachable.

## Authentication

### `POST /api/auth/register` — public
Creates a user, a business and an OWNER membership in one transaction, then logs in.

| Field | Rules |
|---|---|
| `fullName` | 2–120 chars, required |
| `email` | valid email, optional* |
| `phone` | Rwandan mobile (`0788…`, `+250788…`), stored as `+2507XXXXXXXX`, optional* |
| `password` | 8–72 chars, required |
| `businessName` | 2–150 chars, required |
| `preferredLanguage` | `en` or `rw`, default `en` |

\*At least one of `email` / `phone` (`EMAIL_OR_PHONE_REQUIRED`).
**201** → profile (see `/me`). **409** `USER_EXISTS`.

### `POST /api/auth/login` — public
`{ "identifier": "email or phone", "password": "…" }` → **200** profile. Wrong password and unknown account give the same **401** `INVALID_CREDENTIALS`. Audited (`auth.login`, `auth.login_failed`).

### `POST /api/auth/logout` — any
Clears the cookie. **204**.

### `GET /api/auth/me` — logged in

```json
{
  "user": { "id": 1, "fullName": "Demo Owner", "email": "owner@demo.smartbiz", "phone": null, "preferredLanguage": "en" },
  "businesses": [ { "id": 1, "name": "Demo Mini-Market (fictional)", "role": "OWNER", "permissions": ["business.manage", "…"] } ]
}
```

### `PATCH /api/auth/me/language` — logged in
`{ "preferredLanguage": "rw" }` → **200**. (FR-16)

## Businesses

| Method and path | Permission | Description |
|---|---|---|
| `GET /api/businesses` | logged in | Businesses the user belongs to, with role |
| `GET /api/businesses/current` | member | Current business, role and permission list |
| `PATCH /api/businesses/current` | `business.manage` (Owner) | Update `name`, `phone`, `address`, `tin` (9 digits), `allowNegativeStock`. Unknown fields → 400. Audited. |

## Users (staff)

All require `users.manage` (Owner). They only ever see members of the current business.

| Method and path | Body | Notes |
|---|---|---|
| `GET /api/users` | — | Members with role and status |
| `POST /api/users` | `fullName`, `email`/`phone`, `password`, `role`, `preferredLanguage` (default `rw`) | **201**; **409** if the email/phone already has an account. Audited. |
| `PATCH /api/users/:id/role` | `{ "role": "MANAGER" }` | Cannot change own role. **404** if not a member of this business. Audited. |
| `PATCH /api/users/:id/status` | `{ "isActive": false }` | Cannot deactivate self. Deactivated staff lose access immediately. Audited. |

## Permission names

Defined once in `backend/src/permissions.ts` and mirrored from the SRS permission matrix (`docs/02-srs.md` §2).
