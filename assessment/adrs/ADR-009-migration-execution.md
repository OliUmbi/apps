# ADR-009 — Migrations, backup, monitoring and database roles

**Status:** Accepted (2026-12-22)  
**Phase:** 2/3  
**Related:** D-P09, D-P10, D-P11, R9/R11/R18

## Context

Platform will own the database, schema and Flyway migrations. Infrastructure/backup/monitoring still need access; cleanup currently runs in `housekeep.sh`. Production has live imported data and is at V017; restore drill is pending.

## Decision (recommended)

- Platform owns migration files and takes over existing Flyway history from V017; schema stays unchanged through the web/platform split.
- Platform provides a one-shot migration command/image using a dedicated migration role; infrastructure triggers it before app startup and gates rollout. No down migrations; rollback relies on compatibility/restore.
- Explicit DB-access exceptions: backup role/credential (outside platform) or platform backup command; read-only monitoring role/exporter; migration role. Runtime app role is least-privilege. Document all roles/credentials in infrastructure contract.
- Cleanup/retention jobs move into platform (scheduled job/CLI, idempotent, observable, locked); infrastructure only triggers/schedules and cleans host artifacts. No cleanup while platform is down.
- Schema freeze during split; urgent exception only when transition cannot reasonably be implemented without persistence, additive/backward-compatible, tested from old/new paths, owner-approved. Restore drill is prerequisite before DB cutover/schema cleanup.

## Alternatives / tradeoffs

- **Infrastructure owns migrations:** violates platform schema ownership and splits schema knowledge; rejected.
- **App startup runs migrations:** risks concurrent/partial startup and rollback confusion; prefer one-shot job.
- **Strict no DB access outside platform:** impossible for backup/monitoring without extra platform contracts; explicit roles are clearer.

## Consequences / risks

- Migration failure/ordering must be tested; old web compatibility during transition matters.
- Backup/media consistency and restore drill required; monitoring role limited.
- Cleanup job observability/locking needed; event/outbox cleanup may share scheduling.

## Open questions

- Exact migration command/image and trigger role/failure/rollback behavior.
- Backup role vs platform backup command; media backup consistency.
- Monitoring exporter role details.
- Schema-freeze exception approval workflow.
