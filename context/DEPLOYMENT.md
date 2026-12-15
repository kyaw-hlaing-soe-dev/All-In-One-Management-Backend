# Deployment and recovery plan

The current compose.yaml is for local development. It runs api on port 3000 and PostgreSQL 17 on loopback with the shop-data volume. Set private development credentials through local configuration. The image builds on Node 24, prunes dev dependencies and runs as node. The entrypoint currently executes the command directly. The v* workflow uploads an image archive. Production rollout is pending.

## Proposed production owner

Use Supabase PostgreSQL for production and keep Compose PostgreSQL local. Keep local stacks distinct. Use an Ubuntu VPS with DNS, host Nginx, Let's Encrypt renewal and restricted SSH. Expose HTTPS and the HTTP redirect. Bind application upstreams to loopback or a private network. Route /api/ to api:3000 and other traffic to frontend. Restrict database connections to trusted server and migration jobs. Provision strong runtime credentials outside Git, logs and image layers.

```mermaid
flowchart LR
  PR[PR in either repo] --> CI[Locked install and required checks]
  CI --> Review[Reviewed merge to protected main]
  Review --> Image[GHCR image by SHA]
  Image --> SSH[Dedicated deploy user]
  SSH --> Lock[Shared VPS deployment lock]
  Lock --> Migration[Backup check and migration job]
  Migration --> Update[Compose update]
  Update --> Verify{Readiness and smoke checks}
  Verify -->|pass| Record[Record working image pair]
  Verify -->|fail| Restore[Restore prior compatible image pair]
```

1. Require PR formatting, lint, boundary checks, typecheck, real tests, contract diff and production builds. Protect main and request a reviewer where available. Verify repository rules remotely before release.
2. Publish immutable SHA tags and record digests for each component. Pin SSH host identity. Restrict the deployment account to the reviewed release command. Use one host-side lock across both repositories, with per-workflow concurrency as an additional guard.
3. Read the latest working image pair under lock. Change only the requested component. Verify encrypted off-site backup freshness. Run the reviewed Prisma migration once using an image containing the pinned migration tools. Stop on drift or failure. Prefer backward-compatible expansion.
4. Check graceful shutdown, container probes, API readiness including database access, frontend deep links, HTTPS and a session smoke test. Record the new pair only on success. Monitor error rates, latency, database health, delivery backlog and AI cost without private payloads.
5. On failure restore the previous compatible images and recheck probes. Escalate incompatible schema recovery for explicit review. Rehearse off-site restores into an isolated environment and record recovery time, retention and acceptable data loss before launch.

Image build, SSH, migrations, backup automation and rollback remain acceptance gates.

## Foundation release gate

Inspect the target project again and check both Supabase and Prisma migration histories. Run migrations only from a locked job with dev tools installed. Keep DIRECT_URL out of the web process. Use TLS with verified server certificates, restrict the runtime role to necessary operations, and disallow DDL, TRUNCATE and trigger control. RLS denies ordinary client access. The trusted backend requires table owner or BYPASSRLS access with explicit grants and tenant-scoped reads. Treat database credentials as privileged. Never expose generic SQL or grant client roles access to privileged RPCs.

Before changing populated data, confirm provider backup coverage, restore an encrypted backup to an isolated project, compare object inventory, row counts, grants, constraints and migration checksums, and test identity mapping and tenant isolation. Record restore duration and recovery point. Stop on any differences. A local test restore does not verify Supabase recovery. Baseline existing application tables separately with explicit review.

For a new environment only, run `npm run admin:bootstrap -- <supabase-user-uuid>` in a restricted operator job with DIRECT_URL and read/locking access to auth.users and read access to auth.mfa_factors. Independently verify identity ownership. The command requires a confirmed unbanned identity with a verified factor, serializes bootstrap and refuses existing grant history. No password is provisioned. Require aal2 again on every platform request.
