# Foundation verification · 15 December 2026

Branch feat/admin-foundation. Phase 1 covers module boundaries, admission predicates, identity, grants, settings, businesses, memberships, profiles, audit and status history. No private controllers shipped. GET / and the existing OpenAPI snapshot remain unchanged.

| Check                         | Result                                                                                                                                                                                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase read-only inventory  | Project URL matched local configuration. PostgreSQL 17.12, no public relations or routines, no Auth users, no Prisma history table and no Supabase migrations. Auth columns needed for bootstrap exist. No remote changes.                                                 |
| Local PostgreSQL 17.12        | Prisma 7.10.1 validation, generation, fresh deploy, second deploy with no pending migrations and empty drift diff passed. First bootstrap trigger check corrected before repeat on fresh database.                                                                         |
| Repeat seeds                  | Two executions produced seven users, one Super Admin, two independent shops and profiles, six memberships, two settings and three audit entries.                                                                                                                           |
| Database checks               | RLS flags on 13 tables, invalid cross-shop actor references, rejected unauthorized grants and last-admin changes, immutable audit, status history and rollback passed. Synthetic Auth upgrade, missing MFA rejection, one-time bootstrap and competing revocations passed. |
| Recovery                      | Stopped the local test cluster, archived its data directory and restored separately on another port. Database assertions and migration status passed. Both local servers stopped.                                                                                          |
| Clean archive on Node 26.13.0 | npm ci, Nest production build, typecheck, lint and npm test passed. Four Vitest tests passed and eight remain TODO. npm run test:e2e discovered six TODOs and ran zero assertions. Regenerated OpenAPI matched the tracked file.                                           |

## Remaining gates

- Verify pooled runtime and direct migration credentials through Prisma on hosted staging. Local configuration lacked both URLs. Recheck grants, RLS as actual client roles, backup, restore and operator permissions there.
- Wire Supabase verification, MFA guards, account and membership lookups, operation permissions and registration DTOs in phase 2. Exercise private routes, revocation, spoofed claims and suspension via HTTP. Phase 3 adds admin use cases and response contracts. No public registration or administrative endpoint is active.
- No legacy application schema was available for upgrade testing. CI on Node 24, Docker image and remote release checks remain unverified. Review npm lifecycle warnings for Prisma engines, esbuild and fsevents before release.

## Shop dashboard · 15 December 2026

Branch feat/shop-dashboard-backend adds the read-only shop dashboard and eight tenant-scoped tables. The dashboard checks a Supabase access token and rechecks the account, shop and membership in the same repeatable-read snapshot as the aggregates. Public registration, login, logout, MFA administration, shop write workflows and frontend integration remain pending.

Local Node 26.13.0 verification passed Prisma generation, deployment over the foundation and on a fresh database, migration diff, existing foundation and synthetic upgrade checks, typecheck, lint, Nest build and OpenAPI regeneration. Vitest passed 9 tests with 8 TODOs. HTTP E2E passed 3 tests with 5 TODOs. The compiled application served GET / and returned 401 for an anonymous dashboard read.

The separate PostgreSQL and HTTP integration suite exercised empty and populated shops, exact MMK, role redaction, cross-shop references, immutable item prices, negative stock, suspensions and bounded results with 10,000 historical orders. Supabase Auth was simulated. Hosted staging credentials, real identity verification, Node 24 CI, real-world latency and deployment remain unverified.
