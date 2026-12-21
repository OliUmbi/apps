# A6 — Infrastructure and operations inventory (initial)

**Status:** Started (high-level map; full env/secret/route matrix pending)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), V017

## Current runtime

- **Host:** single Debian server (`oliumbi-server-01`), Podman + Quadlet systemd units; Caddy edge on 80/443; PostgreSQL 18; monitoring containers (Prometheus, Alertmanager, Grafana, node-exporter, blackbox, postgres-exporter).
- **App containers:** `postgres`, `identity`, `messaging`, `assets`, `jublawoma`, `unclet`, `zelglihof`, `oliumbi`, `studio`, `caddy`, monitoring stack; images pinned by release tag (`2026.12.21.3` current).
- **Env/secret template families:** `env-{postgres,migrate,identity,messaging,assets,studio,jublawoma,unclet,zelglihof,oliumbi,caddy,grafana,postgres-exporter}.j2`; database URL without credentials + per-role password + internal bearer tokens + site email/sender/newsletter mailbox keys; secrets rendered `no_log` from vault. Local dev uses `infrastructure/.env.dev`/compose.
- **Deploy:** Ansible roles `server`, `app`, `dyndns`, `backup`, `housekeep`; `deploy.yml` renders units/env, pulls images, runs one-shot `apps-migrate`, provisions DB roles, starts units in dependency order. WSL control host sync via `apps-sync`; vault at `ansible/group_vars/all/vault.yml`.
- **Local dev:** `infrastructure/compose.dev.yaml` + `.env.dev`; Postgres/Flyway/roles/Mailpit + sites/services; dev URLs localhost:8000-8004/8081-8083/8025.
- **Caddy:** `infrastructure/caddy/Caddyfile`; wildcard certs via DNS-01; baseline security headers/CSP; rate limits public 20/2s, login 10/min; body limits 10MB public / 55MB Studio; static asset caching rules.
- **State/backup:** `/var/lib/apps/{postgres,media,caddy-data,caddy-config}`; backup script encrypts Postgres+media (age) to `/var/backups/apps`, keeps 3; pulled to workstation; restore drill still pending (open prerequisite for schema cleanup/cutover).
- **Housekeeping:** weekly timer runs `housekeep.sh`; currently deletes terminal queue/delivery/inbox/audit/analytics/closed submission rows per retention policy; target moves DB cleanup into platform; host cleanup remains infrastructure.
- **Monitoring:** Prometheus/Alertmanager/Grafana; metrics on private network; postgres-exporter read-only monitoring role; alerts for service 5xx/health/probes/backup stale etc.

## Target ownership

| Area | Target owner | Notes |
| --- | --- | --- |
| Host, Ansible, Caddy, monitoring, backups, secrets, image pinning, deploy manifest | `infrastructure` | App repos own Dockerfiles/build/tests; infra owns runtime config/secrets |
| Runtime DB role + migration execution trigger | `platform` owns migrations; `infrastructure` triggers one-shot migration command | Migration execution/roles still open |
| Backup/restore/monitoring DB access | Explicit exception roles/contracts | Backup outside platform; define backup-only/monitoring roles |
| Cleanup/retention jobs | `platform` scheduled job/CLI | Infra triggers/schedules if needed; no cleanup when platform down; idempotent/observable |
| Assets/media volume | `platform` owns storage; backup contract with infra | DB + media backup consistency |
| Public asset/document routing | Open: web proxy vs direct platform/Caddy | Preserve stable URLs/caching/backups |

## Env/secrets/route matrix to complete

- Every env var and vault key with consumer and target owner (no values).
- Every Caddy route/site/subdomain, rate limit, body limit and asset/document route.
- Every container/unit, port/network, volume, healthcheck and dependency.
- Backup/restore/housekeeping timer/metrics and retention policy mapping.
- Local dev compose/services/env ownership across repos.

## Unmapped items

- Full env/secret matrix: pending.
- Full route/header/cache matrix: pending.
- Unit/network/volume/healthcheck details: pending.
- Backup/restore drill evidence and restore runbook gaps: pending.
- Monitoring alert delivery/alert rules ownership: pending.

## Risks found

- Infrastructure split could break deploy ordering/migration gating; keep current deploy working and validate image/env/manifest contract with a pilot.
- Backup/restore/monitoring/migration DB roles are explicit exceptions to “only platform owns DB”; must be documented and least-privilege.
- Media/DB backup consistency; asset routing/caching changes can break public URLs.
- Stale control tree (`apps-sync`) and mixed-tag deploy issues are existing operational debt (TD-25/TD-26) to solve with environment manifest/rollback.
- Housekeeping retention behavior changes when moved into platform; verify first run/counts and idempotency.

## Open decisions

- Migration execution trigger/role/failure/rollback.
- Backup/monitoring role details; restore drill timing.
- Asset/document routing and cache contract.
- Environment manifest format and release/pinning rules.
- Infrastructure extraction timing and pilot project.

## Sources read

- `infrastructure/compose.dev.yaml`, `infrastructure/caddy/Caddyfile`
- `ansible/README.md`, `ansible/group_vars/all/all.yml`, `ansible/playbooks/deploy.yml`
- `ansible/files/housekeep.sh`, `documentation/operations/*`
- Plan D-P09/D-P15/D-P16 and phase 7.
