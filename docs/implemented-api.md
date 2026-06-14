---
id: implemented-api
title: Implemented API Reference
sidebar_label: Implemented APIs
sidebar_position: 5
---

# Parivar — Implemented API Reference (NestJS)

This page documents the API that is **implemented in the current backend**. It is intentionally separate from the [Module Reference](./modules.md), which remains the target/migration specification for the complete Parivar platform.

Verified against:

- Backend repository: `NTCS-INC/parivar-backend`
- Backend revision: `24e5c2d` (`feat/notifications` at verification time)
- Swagger snapshot: `backend/docs/openapi.json`, generated June 14, 2026
- Runtime module registration: `src/app.module.ts`

## Status legend

| Tag | Meaning |
| --- | --- |
| **[SWAGGER]** | Present in the checked-in OpenAPI document and available in Swagger UI |
| **[SOURCE]** | Registered in controller source but missing from the checked-in OpenAPI snapshot |
| **[INTERNAL]** | System-to-system route; not a browser/mobile client API |
| **[HIDDEN]** | Intentionally excluded from Swagger |

:::info Contract totals
The checked-in Swagger snapshot contains **92 operations**. Current controller source contains **104 routes** when the notification SSE route is included. The 12-route difference is NotificationsModule (11 routes) plus the intentionally hidden Didit webhook.
:::

## Global API contract

| Concern | Current behavior |
| --- | --- |
| Base prefix | `/api/v1` in the generated Swagger document; runtime value comes from `API_PREFIX` |
| Swagger UI | `/<API_PREFIX>/docs` |
| Authentication | JWT bearer authentication is required by default |
| Authorization | `RolesGuard` enforces route/controller role metadata |
| Validation | Global whitelist, unknown-field rejection, and DTO transformation |
| Throttling | Global default: 60 requests/minute; sensitive auth routes are stricter |
| Standard success | `{ "data": <payload>, "timestamp": "<ISO-8601>" }` |
| Raw success | Auth controllers and signed webhooks return their documented payload directly |
| Standard error | `{ statusCode, message, error, path, timestamp }` |
| Internal auth | `x-internal-key` for `/internal/emails/*` and `/webhooks/auth-email` |
| Webhook integrity | Stripe signature and Didit HMAC verification use the raw request body |

All routes below include the `/api/v1` prefix used by the current Swagger snapshot.

---

## Module 1 — AuthModule

Authentication, social identity, password/OTP flows, sessions, onboarding state, and self-service account lifecycle. Auth responses are not wrapped in the standard success envelope.

### 1.1 Public authentication APIs

| Status | Method and route | Request | Success / errors | Behavior |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/auth/signup` | `name`, `email`, `password`, `password_confirmation` | `201`; `409`, `429`, `503` | Creates a role-less account and sends the first 6-digit OTP |
| [SWAGGER] | `POST /api/v1/auth/google` | `credential` | `200`; `401`, `409`, `503` | Verifies a Google ID token; creates or links an identity |
| [SWAGGER] | `POST /api/v1/auth/apple` | `identity_token`, `nonce`, optional `name` | `200`; `401`, `409`, `503` | Verifies Apple identity and nonce; creates or links an identity |
| [SWAGGER] | `POST /api/v1/auth/login` | `email`, `password` | `200`; `400`, `401`, `404` | Password login; rejects unverified and social-only accounts |
| [SWAGGER] | `POST /api/v1/auth/password/forgot` | `email` | `200`; `404`, `429` | Sends a 6-digit password-reset code |
| [SWAGGER] | `POST /api/v1/auth/password/reset` | `email`, `code`, `new_password` | `200`; `400` | Consumes reset code, changes password, revokes sessions |
| [SWAGGER] | `POST /api/v1/auth/email/check` | `email` | `200` | Returns `{ exists, active }` |
| [SWAGGER] | `POST /api/v1/auth/otp/send` | `email`, optional `purpose` | `200`; `404`, `429` | Sends login, 2FA, or password-reset OTP |
| [SWAGGER] | `POST /api/v1/auth/otp/verify` | `email`, `code`, optional `purpose` | `200`; `400` | Consumes OTP and returns `{ session, user }` |
| [SWAGGER] | `POST /api/v1/auth/token/refresh` | `refresh_token` | `200`; `401` | Atomically rotates a one-time refresh token |
| [SWAGGER] | `POST /api/v1/auth/account/reactivate` | `email` | `200`; `403`, `404`, `409`, `422`, `429` | Requests nurse reactivation within the allowed window |

`purpose` is one of `login`, `2fa`, or `password_reset`. Passwords require at least 8 characters with uppercase, lowercase, number, and special-character coverage.

### 1.2 Authenticated account APIs

| Status | Method and route | Access | Request | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/auth/role/select` | Authenticated, no existing role | `role`: `customer`, `nurse`, or `doctor` | `200`; `409` |
| [SWAGGER] | `POST /api/v1/auth/logout` | Authenticated | Optional `refresh_token`; omit to revoke all sessions | `200`; `401` |
| [SWAGGER] | `POST /api/v1/auth/onboarding/complete` | Authenticated | None | `200`; `401` |
| [SWAGGER] | `GET /api/v1/auth/me` | Authenticated | None | `200`; `401` |
| [SWAGGER] | `POST /api/v1/auth/account/deactivate` | Customer, nurse, doctor | None | `200`; `401`, `403`, `409` |
| [SWAGGER] | `POST /api/v1/auth/account/delete` | Customer, nurse, doctor | `confirmation: "DELETE"` | `200`; `400`, `401`, `403`, `422` |

The session payload is `{ access_token, refresh_token }`. User payloads include `id`, `profile_id`, `name`, `email`, `role`, `roles`, `role_selected`, and `onboarded`.

---

## Module 2 — UsersModule

Admin customer directory, admin account suspension, and token-based admin invitations.

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `GET /api/v1/admin/customers` | Admin | Query: `page`, `limit`, `search` | `200`; `401`, `403` |
| [SWAGGER] | `PATCH /api/v1/admin/users/:id/suspend` | Admin | UUID path; `{ suspend }` | `200`; `401`, `403`, `404`, `409`, `422` |
| [SWAGGER] | `POST /api/v1/admin/invites` | Admin | `email`, optional `admin_level` | `201`; `401`, `403`, `409` |
| [SWAGGER] | `POST /api/v1/admin/invites/accept` | Public invite holder | `token`, optional `name` | `200`; `400`, `403`, `409`, `429` |

`admin_level` is `admin` or `super_admin`. Invite acceptance is public because authorization comes from the signed one-time token.

---

## Module 3 — ParentsModule

Customer-owned parent/patient records and admission intake. Services enforce ownership on every route.

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `GET /api/v1/parents` | Authenticated owner | None | `200` |
| [SWAGGER] | `POST /api/v1/parents` | Authenticated owner | `name`, `date_of_birth`, `relationship`, `city`; optional location/contact fields | `201` |
| [SWAGGER] | `GET /api/v1/parents/:parentId/admission-form` | Authenticated owner | UUID `parentId` | `200`; `404` |
| [SWAGGER] | `PUT /api/v1/parents/:parentId/admission-form` | Authenticated owner | `full_name` plus health, contact, next-of-kin, and home-context fields | `200`; `404` |

The admission upsert supports allergy status/details, known conditions, medications, health flags, preferred hospital, next-of-kin details, smoking/alcohol flags, mental-health context, and pets at home.

---

## Module 4 — VisitsModule

Customer booking, role-scoped visit lists, visit events, nurse start, and admin scheduling.

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/visits` | Customer | `parent_id`, `scheduled_date`, `visit_type`, `time_window`, optional `notes` | `201` |
| [SWAGGER] | `GET /api/v1/visits` | Authenticated; role-scoped | None | `200` |
| [SWAGGER] | `POST /api/v1/visits/:id/reschedule` | Customer owner | UUID `id`; `new_date`, `new_time_window` | `200`; `422` |
| [SWAGGER] | `GET /api/v1/visits/:id/events` | Authenticated; visit-scoped | UUID `id` | `200`; `404` |
| [SWAGGER] | `PATCH /api/v1/visits/:id/start` | Assigned nurse | UUID `id` | `200` |
| [SWAGGER] | `PATCH /api/v1/admin/visits/:id/assign` | Admin | UUID `id`; `nurse_id`, optional schedule overrides | `200` |
| [SWAGGER] | `GET /api/v1/admin/schedule` | Admin | Query: `from`, `to` | `200` |

`visit_type` is `routine` or `follow_up`. Time windows are `morning_early`, `morning_late`, `afternoon_early`, `afternoon_late`, or `evening`.

---

## Module 5 — ClinicalModule

Nurse assessment drafting/submission, clinical media, admin/doctor decisions, and customer reports.

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `PUT /api/v1/visits/:visitId/assessment/draft` | Nurse | UUID `visitId`; vitals and assessment fields | `200`; `422` |
| [SWAGGER] | `POST /api/v1/assessments/:id/photos` | Nurse | UUID `id`; multipart `photo`, max 10 MB, max 5/assessment | `200`; `422` |
| [SWAGGER] | `POST /api/v1/assessments/:id/submit` | Nurse | Optional `doctor_review_required`, `emergency_escalation` | `200`; `422` |
| [SWAGGER] | `POST /api/v1/admin/assessments/:id/approve` | Admin or doctor | UUID `id` | `200` |
| [SWAGGER] | `POST /api/v1/admin/assessments/:id/reject` | Admin or doctor | UUID `id`; `reason` (max 2,000 chars) | `200` |
| [SWAGGER] | `GET /api/v1/parents/:parentId/reports` | Customer owner | UUID `parentId` | `200`; `404` |

Draft vitals include blood pressure readings, pulse, respiratory rate, temperature, SpO2, blood sugar/type, general condition, appetite, mobility, notes, progress, and concerns.

---

## Module 6 — EscalationsModule

Nurse-created escalation cases, doctor claiming/review, admin visibility, responses, and closure.

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/escalations` | Nurse | `parent_id`, optional `visit_id`, `escalation_type`, `severity`, `reason`, optional `nurse_notes` | `201`; `404` |
| [SWAGGER] | `POST /api/v1/escalations/:id/claim` | Doctor | UUID `id` | `200`; `404`, `409` |
| [SWAGGER] | `GET /api/v1/escalations/:id/responses` | Doctor or admin | UUID `id` | `200` |
| [SWAGGER] | `POST /api/v1/escalations/:id/responses` | Doctor or admin | `response_text`, `recommended_next_step` | `201`; `403`, `422` |
| [SWAGGER] | `PATCH /api/v1/escalations/:id/close` | Doctor or admin | Optional `admin_notes` | `200`; `409` |
| [SWAGGER] | `GET /api/v1/doctor/escalations` | Doctor | None | `200` |
| [SWAGGER] | `GET /api/v1/admin/escalations` | Admin | None | `200` |
| [SWAGGER] | `GET /api/v1/nurses/me/escalations` | Nurse | None | `200` |

Escalation types: `doctor_review`, `urgent_health`, `medication_issue`, `fall_risk`, `hospital_support`, `family_followup`, `admin_support`. Severity: `low`, `medium`, `high`, `critical`.

---

## Module 8 — NursesModule

Professional application, KYC, onboarding documents, shifts, leave, SOS/location, earnings, banking, and nurse self-service reads.

### 8.1 Application and onboarding

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/nurse/applications` | Nurse or doctor | Multipart profile/application fields and credential files | `201`; `409` |
| [SWAGGER] | `GET /api/v1/staff/me/application` | Nurse or doctor | None | `200` |
| [SWAGGER] | `POST /api/v1/nurse/kyc/session` | Nurse | None | `201`; `422` |
| [SWAGGER] | `POST /api/v1/nurse/documents/sign` | Nurse | `document_type`, `signature_data`, optional `signature_name` | `200`; `422` |
| [SWAGGER] | `GET /api/v1/nurses/me` | Nurse | None | `200`; `404` |
| [SWAGGER] | `GET /api/v1/nurses/me/kyc` | Nurse | None | `200` |
| [SWAGGER] | `GET /api/v1/nurses/me/signed-documents` | Nurse | None | `200` |

Application fields are `full_name`, `professional_role`, `city`, and `license_number`. Files are `profile_photo`, `government_id`, and `license_document`, each limited to 10 MB. All three are required on first submission; a `requires_more_info` resubmission may replace a subset.

### 8.2 Availability, leave, monitoring, and payouts

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `PATCH /api/v1/nurse/availability` | Nurse | `is_available` | `200`; `409`, `422` |
| [SWAGGER] | `PUT /api/v1/nurse/working-hours` | Nurse | Array of `{ day_of_week, start_time, end_time }` | `200` |
| [SWAGGER] | `GET /api/v1/nurses/me/working-hours` | Nurse | None | `200` |
| [SWAGGER] | `POST /api/v1/nurse/leave` | Nurse | `leave_date`, `leave_type`, optional times/reason | `201`; `409` |
| [SWAGGER] | `GET /api/v1/nurses/me/leave-requests` | Nurse | None | `200` |
| [SWAGGER] | `POST /api/v1/admin/nurses/:id/leave` | Admin | Nurse UUID; leave request body | `201`; `404`, `409` |
| [SWAGGER] | `POST /api/v1/nurse/sos` | Nurse | `lat`, `lng`, optional `note` | `201` |
| [SWAGGER] | `POST /api/v1/nurse/location` | Nurse | `lat`, `lng`, optional battery/accuracy | `200` |
| [SWAGGER] | `GET /api/v1/nurse/earnings` | Nurse | None | `200` |
| [SWAGGER] | `PUT /api/v1/nurse/bank-details` | Nurse | Account name, bank, account number, optional ConnectIPS ID | `200` |

### 8.3 Didit webhook

| Status | Method and route | Access | Contract |
| --- | --- | --- | --- |
| [HIDDEN] | `POST /api/v1/webhooks/didit` | Public transport; HMAC verified | Requires `x-signature` and `x-timestamp`; raw response `{ received }` |

This route is intentionally excluded from Swagger because it is a provider callback, not a client API.

---

## Module 10 — AdminModule

Staff lifecycle, leave decisions, alerts, live monitoring, SOS resolution, subscription oversight, and customer deletion. All routes require the `admin` role; purge applies an additional super-admin rule in the service.

### 10.1 Staff and leave operations

| Status | Method and route | Request / parameters | Success / errors |
| --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/admin/applications/:id/decision` | UUID; `decision`, optional `notes` | `200`; `400`, `409` |
| [SWAGGER] | `POST /api/v1/admin/staff` | `email`, `name`, `role`, optional professional/profile fields | `201`; `409` |
| [SWAGGER] | `GET /api/v1/admin/staff` | None | `200` |
| [SWAGGER] | `GET /api/v1/admin/staff/applications` | None | `200` |
| [SWAGGER] | `POST /api/v1/admin/staff/:id/deactivate` | UUID; `reason` | `200`; `404`, `409` |
| [SWAGGER] | `POST /api/v1/admin/staff/purge` | None | `200`; `403` |
| [SWAGGER] | `GET /api/v1/admin/leave-requests` | None | `200` |
| [SWAGGER] | `PATCH /api/v1/admin/leave-requests/:id/decision` | UUID; `decision`, optional note | `200`; `404`, `409` |

Application decisions are `approve`, `reject`, or `requires_more_info`. Leave decisions are `approve` or `reject`.

### 10.2 Alerts and monitoring

| Status | Method and route | Request / parameters | Success / errors |
| --- | --- | --- | --- |
| [SWAGGER] | `GET /api/v1/admin/alerts` | Query: optional `status`, `limit` | `200` |
| [SWAGGER] | `GET /api/v1/admin/alerts/all` | Query: optional `status`, `limit` | `200` |
| [SWAGGER] | `PATCH /api/v1/admin/alerts/:id/resolve` | UUID | `200`; `404`, `409` |
| [SWAGGER] | `GET /api/v1/admin/live-nurses` | None | `200` |
| [SWAGGER] | `GET /api/v1/admin/monitored-nurses` | None | `200` |
| [SWAGGER] | `GET /api/v1/admin/sos-log` | None | `200` |
| [SWAGGER] | `PATCH /api/v1/admin/sos-log/:id/resolve` | UUID | `200`; `404`, `409` |

### 10.3 Customer and subscription operations

| Status | Method and route | Request / parameters | Success / errors |
| --- | --- | --- | --- |
| [SWAGGER] | `GET /api/v1/admin/subscriptions` | None | `200` |
| [SWAGGER] | `POST /api/v1/admin/customers/:id/delete` | UUID; `reason` | `200`; `403`, `404` |

---

## Module 13 — BillingModule

Stripe subscriptions, plan/payment reads, on-demand visit payments, and the Stripe webhook.

| Status | Method and route | Access | Request / parameters | Success / errors |
| --- | --- | --- | --- | --- |
| [SWAGGER] | `POST /api/v1/billing/checkout` | Customer | `quantity`, optional `billing_type` | `201`; `409`, `503` |
| [SWAGGER] | `POST /api/v1/billing/portal` | Customer | None | `200`; `503` |
| [SWAGGER] | `GET /api/v1/billing/subscription` | Customer or admin | Optional admin `user_id` query | `200`; `403`, `503` |
| [SWAGGER] | `GET /api/v1/billing/plans` | Authenticated | None | `200`; `503` |
| [SWAGGER] | `GET /api/v1/billing/payments` | Customer | None | `200`; `503` |
| [SWAGGER] | `PATCH /api/v1/billing/subscription/quantity` | Customer | `quantity` | `200`; `422`, `503` |
| [SWAGGER] | `POST /api/v1/billing/subscription/cancel` | Customer | None | `200`; `422`, `503` |
| [SWAGGER] | `POST /api/v1/billing/subscription/reactivate` | Customer | None | `200`; `422`, `503` |
| [SWAGGER] | `POST /api/v1/billing/ondemand/checkout` | Customer | `parent_id`, `slot_start`, optional `notes` | `201`; `400`, `404`, `422`, `503` |
| [SWAGGER] | `POST /api/v1/billing/ondemand/verify` | Customer | `session_id` | `200`; `404`, `503` |
| [SWAGGER] | `POST /api/v1/webhooks/stripe` | Public transport; Stripe-signed | Header `stripe-signature`; raw body | `200` |

Stripe-dependent routes return `503` when billing is not configured. `billing_type` is `monthly` or `yearly`.

---

## Module 15 — NotificationsModule

Per-user notification feed, realtime SSE, transactional email handlers, and the auth-email webhook.

:::warning Swagger regeneration required
NotificationsModule is registered and committed, but these 11 routes are missing from the checked-in OpenAPI snapshot. Run `npm run docs:openapi` in the backend with a reachable database before treating generated SDKs or Swagger UI as complete.
:::

### 15.1 User notification APIs

All routes are **[SOURCE]**, require a bearer token, are available to every role, and are scoped to the authenticated user's own notification rows.

| Method and route | Request / parameters | Response / behavior |
| --- | --- | --- |
| `GET /api/v1/notifications` | Query: `page`, `limit`, optional `unread`, `category` | `{ items, total, unreadCount, page, limit }` |
| `GET /api/v1/notifications/unread-count` | None | `{ count }` |
| `GET /api/v1/notifications/stream` | SSE; `access_token` query supported for EventSource | Streams `notification.created` events |
| `PATCH /api/v1/notifications/read-all` | None | `{ updated }` |
| `PATCH /api/v1/notifications/:id/read` | UUID `id` | Updated notification; `404` if not owned/found |
| `PATCH /api/v1/notifications/:id/archive` | UUID `id` | `{ archived: true }`; `404` if not owned/found |

### 15.2 Internal email APIs

These **[SOURCE] [INTERNAL]** routes are public only to the JWT guard. `InternalAuthGuard` requires the `x-internal-key` header, and throttling is skipped for trusted workers.

| Method and route | Request | Response |
| --- | --- | --- |
| `POST /api/v1/internal/emails/notification` | `to`, `subject`, `body` | `{ data: { sent }, timestamp }` |
| `POST /api/v1/internal/emails/purchase` | `to`, `customerName`, `parentName`, `reportUrl` | `{ data: { sent }, timestamp }` |
| `POST /api/v1/internal/emails/sos` | `alertId`, `nurseName`, `lat`, `lng`, optional `note` | `{ data: { sent }, timestamp }` |
| `POST /api/v1/internal/emails/admin-alert` | `title`, `message`, `severity`, `category`, optional `recipients[]` | `{ data: { sent }, timestamp }` |
| `POST /api/v1/webhooks/auth-email` | `{ user: { email }, email_data: { email_action_type?, token?, token_hash?, redirect_to? } }` | `{ data: { sent }, timestamp }` |

The auth-email hook supports `signup`, `recovery`, `magiclink`, `email_change`, and `invite` templates.

---

## Module 18 — HealthModule

| Status | Method and route | Access | Response |
| --- | --- | --- | --- |
| [SWAGGER] | `GET /api/v1/health` | Public | `{ data: { status, database, uptime }, timestamp }` |

The database readiness probe executes `SELECT 1`. `database` is `"up"` or `"down"`; `uptime` is process uptime in seconds.

---

## Platform modules

These modules support the implemented API but do not expose a standalone client route.

| Module/provider | Responsibility |
| --- | --- |
| DatabaseModule | Shared TypeORM data source and repositories |
| StorageModule / StorageService | Clinical and staff-document object storage |
| Realtime notification stream | Per-user SSE fan-out owned by NotificationsModule |
| Global guards | Throttling, JWT authentication, and role authorization |
| Global filters/interceptors | Stable success envelope, error envelope, and request logging |

## Source-of-truth order

Use this order when contracts disagree:

1. Current controller, DTO, guard, and service source.
2. Live Swagger UI generated from the same deployment.
3. Checked-in `backend/docs/openapi.json`.
4. This implemented reference.
5. The target [Module Reference](./modules.md) for APIs that have not been built yet.
