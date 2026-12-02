# Agent.Raven Phase 1 implementation plan

Active phase: **Phase 1 — Foundation and Business Discovery**. Later phases are navigation-only, disabled, and labelled `Planned`.

Current release priority: **complete production infrastructure and approval-gated live acceptance**. Next.js 16.4.6, sanitized provider telemetry, bounded mutation payloads, persistent privacy-safe password-reset throttling, database-backed Better Auth sign-in/sign-up throttling, and the mandatory production dependency audit are published and verified by GitHub Actions run 35. Managed PostgreSQL, canonical HTTPS hosting, a verified Resend sender, and authorized Apollo acceptance remain the Phase 1 blockers.

## Vertical slice

1. Better Auth email/password session establishes an authenticated user.
2. Every app/server boundary resolves organization membership and role.
3. An owner/admin stores an Apollo API key encrypted with AES-256-GCM; the plaintext value is never returned.
4. The server atomically reserves organization budget in PostgreSQL before calling Apollo organization search, normalizes an honest provider response, and records the search run and final usage outcome.
5. A user opens company detail and idempotently saves a company to the organization-scoped CRM.
6. PostgreSQL constraints prevent concurrent duplicates by Apollo organization ID or normalized domain.
7. Prospects remain searchable, filterable, sortable, editable, and auditable after reload/restart.

## Requirement map

| Requirement | Implementation | Verification |
|---|---|---|
| Authentication / server RBAC | `src/lib/auth.ts`, `src/lib/authorization.ts`, protected dashboard layout and route handlers | unit + route negative tests; Playwright redirect |
| Authentication abuse protection | Better Auth database rate-limit storage, `RateLimit`, 24-hour maintenance retention | PostgreSQL sign-in enforcement test; migration and restore drill |
| Public recovery abuse protection | keyed-HMAC `PublicRateLimitBucket`, `/api/account/password-reset` | PostgreSQL enforcement test; live sender remains approval/configuration blocked |
| Tenant-scoped database | `prisma/schema.prisma`, initial SQL migration | migration deploy and integration suite against PostgreSQL |
| Apollo connection | `src/lib/apollo.ts`, encrypted `IntegrationConnection`, `/api/integrations/apollo` | adapter contract tests; redacted live test when authorized |
| Search / history / budget | `/api/search`, search UI, `SearchQuery`, `SearchRun`, `IntegrationUsage`, transaction-scoped monthly advisory lock | validation, budget/error mapping tests, 12-request database concurrency test; disconnected real-runtime browser state |
| Company detail / save | `/api/companies/[providerId]`, `/api/prospects` | normalization and idempotency tests; DB concurrency test |
| Prospect CRM | `/prospects`, `/api/prospects/[id]`, notes/tags/status audit | integration + Playwright reload/filter/edit |
| Prospect portability | `/api/prospects/export`, restricted CSV control, export audit event | formula-safety unit test + role and persistence browser matrix |
| Privacy deletion and suppression | `ProspectSuppression`, confirmed Owner/Admin delete, replay checks across API and CSV | migration + role/tenant browser matrix + isolated restore drill |
| CSV fallback | `/api/import/csv`, CSV template and row-level validation | parser/normalization/dedup tests |
| Security / health / logging | Key-ID-aware AES-GCM encryption and audited transactional rotation, recursive secret redaction, correlation IDs, message-free framework/API/provider error events, `/api/health`, audit records | encryption/rotation integration tests, secret scan, observability unit tests, endpoint inspection |
| Operator observability | Owner/Admin Settings evidence from integration usage, current-month provider outcomes, and append-oriented audit records | UTC-window unit tests + desktop/mobile four-role browser matrix |
| Production release verification | `scripts/verify-deployment.ts`, canonical-origin and response-contract checks, core PostgreSQL schema readiness, `docs/RELEASE_CHECKLIST.md` | unit contract tests, migrated and unmigrated PostgreSQL checks, production-build smoke verification. Public deployment remains blocked. |
| Documentation | `docs/API.md`, `docs/OPERATIONS.md`, `.env.example`, `README.md` | manual inspection |

## Honest acceptance boundary

Live Apollo acceptance remains `BLOCKED` until the user supplies an authorized credential and explicitly permits credit-consuming calls within the configured budget. Local PostgreSQL migrations, authentication, CSV persistence, audited status updates, and reload durability have been exercised successfully.
