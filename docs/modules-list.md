---
id: modules-list
title: Module Index
sidebar_label: Module Index
sidebar_position: 3
---
# Parivar — Module Index

A one-line directory of the 17 NestJS modules. Each row links to its full endpoint specification in the [Module Reference](./modules.md), and to the tables it owns in the [Data Model](./data-model.md).

:::info Implemented APIs
This index describes the complete target architecture. For the modules and routes currently registered in the backend, including source-only and internal APIs, see the [Implemented API Reference](./implemented-api.md).
:::

| # | Module | Responsibility | Primary roles |
| --- | --- | --- | --- |
| 1 | [AuthModule](./modules.md#module-1--authmodule) | OTP login, sessions, 2FA, OAuth/identity linking, account deletion/deactivation/reactivation | All |
| 2 | [UsersModule](./modules.md#module-2--usersmodule) | Profiles, `user_roles`, admin invites/suspension | Admin |
| 3 | [ParentsModule](./modules.md#module-3--parentsmodule) | Parent (patient) CRUD + admission forms | Customer (write), Nurse/Doctor (read), Admin |
| 4 | [VisitsModule](./modules.md#module-4--visitsmodule) | Booking wizard, scheduling/assignment, reschedule, visit lifecycle, event timeline | Customer, Nurse, Admin, Doctor (read) |
| 5 | [ClinicalModule](./modules.md#module-5--clinicalmodule) | Assessments/vitals (draft→submit→approve), wound photos, clinical report PDFs | Nurse (write), Admin/Doctor (review), Customer (read) |
| 6 | [EscalationsModule](./modules.md#module-6--escalationsmodule) | Escalations + responses, doctor routing | Nurse (create), Doctor/Admin (respond) |
| 7 | [IncidentsModule](./modules.md#module-7--incidentsmodule) ⚠️ | Risk/safety log — no `incidents` table in live schema; fold into EscalationsModule | Nurse (write), Admin |
| 8 | [NurseModule](./modules.md#module-8--nursemodule) | Onboarding/application, KYC (Didit), document signing, availability, working hours, leave, location/SOS, earnings, bank details | Nurse, Admin |
| 9 | [DoctorModule](./modules.md#module-9--doctormodule) | Case-review queue, claim/respond/close, teleconsultations, read-only records | Doctor |
| 10 | [AdminModule](./modules.md#module-10--adminmodule) | Staff lifecycle, customer/subscription oversight, app config, monitoring | Admin / Super Admin |
| 11 | [HospitalModule](./modules.md#module-11--hospitalmodule) | Hospital requests + escort tasks | Customer (create), Admin |
| 12 | [PariAIModule](./modules.md#module-12--pariaimodule) | Streaming clinical-guidance chat + voice transcription | Customer (chat), all (transcribe) |
| 13 | [BillingModule](./modules.md#module-13--billingmodule) | Stripe checkout, customer portal, subscription lifecycle, on-demand payments, webhook | Customer, Admin (read), system |
| 14 | [ReferralsModule](./modules.md#module-14--referralsmodule) | Referral accounts, referrals, commission | Customer (read), Admin |
| 15 | [NotificationsModule](./modules.md#module-15--notificationsmodule) | In-app notifications + transactional email dispatch | All (read own), system |
| 16 | [AlertsModule](./modules.md#module-16--alertsmodule) | Admin operations alerts, SOS alerts, monitoring sweeps | Admin, system |
| 17 | [ConfigModule](./modules.md#module-17--configmodule) | `app_config`, version gating, maps key | All (read), Admin (write) |

## Shared providers (not domain modules)

These cut across every module and are implemented once.

| Provider | Responsibility |
| --- | --- |
| **RealtimeGateway** | Socket.IO gateway; rooms for visits, escalations, alerts, SOS, locations, notifications, conversations |
| **StorageService** | S3-compatible object storage + pre-signed URLs (`reports`, `wound-photos`, `staff-documents`) |
| **MailService** | Resend email dispatch via a BullMQ queue |
| **AiService** | PariAI chat + Whisper transcription behind a provider SDK |
| **Auth guards** | `JwtAuthGuard`, `RolesGuard`, `DisabledUserGuard` applied globally |

> Looking for endpoint-level detail (routes, request/response fields, guards, side effects, errors)? See the [Module Reference](./modules.md). For the tables each module owns, see the [Data Model](./data-model.md#2-domain-map-table-inventory).
