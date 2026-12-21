# A9 — Test baseline and parity strategy

**Status:** Started (current suites/commands mapped; parity test plan per slice drafted)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), V017

## Current verification commands

| Area | Command | Notes |
| --- | --- | --- |
| Web style/lint | `cd web && pnpm check` | Biome; exit 0 required |
| Web types | `cd web && pnpm typecheck` | runs `pnpm generate`, workspace `tsc --noEmit`, test tsconfig |
| Web unit tests | `node --env-file-if-exists=../.env --import tsx --test tests/*.test.ts` | ~60 test files; no DB |
| Web integration tests | `node --env-file-if-exists=../.env --import tsx --test --test-concurrency=1 tests/integration/*.test.ts` | 14 test files; PostgreSQL via `STUDIO_TEST_ADMIN_URL`; skipped locally if unset, CI fails if skipped |
| Web build | `cd web && pnpm build` | all five sites; route trees committed check in CI |
| Java services | `services/mvnw.cmd -f services/pom.xml test` (Windows) / `services/mvnw -B -ntp -f services/pom.xml test` | identity/messaging/assets/shared; persistence suites gated by `STUDIO_TEST_ADMIN_URL`; CI fails if persistence suites skip |
| Compose config | `docker compose -f infrastructure/compose.dev.yaml config` | local only; CI does not depend on dev rig |
| CI | `.github/workflows/ci.yml` | web, java, images (no-push), deployment (quadlet/ansible/prometheus/alertmanager/blackbox), security (gitleaks + trivy report) |
| Publish | `.github/workflows/publish.yml` | re-runs CI gate, builds/pushes all images on tag |

Current CI enforces migrated PostgreSQL for both web integration and Java persistence suites and forbids silent skips.

## Existing test coverage map

- **Web unit:** accessibility, analytics, campaign dispatch/saved draft, date input, decimals, export surfaces, dashboards, honeypot, i18n lock/URLs, idempotency, image alt, forms/sites, markdown, messaging contract, newsletter flows, optimistic concurrency, pagination, queue email, security boundaries, SEO, service outcomes, shared web, Studio authorization/models/navigation/outcome branches/permissions/session/wiring, submission coercion/errors, subscriber service, typed errors, Zelglihof availability/lifecycle/public read.
- **Web integration:** campaign, concurrency, content repository, document slot, donation, inquiry/review, newsletter audience, newsletter, notifications, Jublawoma/Uncle-T/Zelglihof repositories, reservation, schema.
- **Java:** identity controllers/services/repositories/session/account/permission/password; messaging controllers/entities/state machine/delivery/intake/worker/persistence/config; assets controllers/authorization/content response/domain/services/deletion/document/image/orientation/processor/storage/orphan cleanup/persistence; shared bearer/persistence env.
- **Missing/weak:** browser E2E against a live stack, live SMTP/outbox delivery integration, platform/web contract tests (not yet existing), restore drill, platform outage/degraded-mode tests.

## Parity strategy for platform migration

For every slice:

1. **Contract tests:** OpenAPI schema validation, error/validation codes, generated client compatibility, old/new request/response parity on shared fixtures.
2. **Integration/parity tests:** platform integration against fresh PostgreSQL (Flyway from zero); compare old TanStack service/repository behavior vs new platform endpoints for the same fixtures.
3. **Concurrency/idempotency tests:** reservation stock/lock, donation capacity/lock, inquiry/review/ newsletter replay, campaign lock/limit/updatedAt, asset/document usage/delete.
4. **Template/session/asset/degraded tests:** versioned template rendering/snapshot, token/cookie/CSRF/logout/revocation, asset/document URL/cache/auth, platform-down/slow behavior.
5. **Browser E2E:** one SSR read page, one transactional form, one Studio/asset/document flow; accessibility/SEO/metadata checks.
6. **Rollback/restore:** keep `apps` rollback; backup/restore rehearsal before schema cutover/cleanup.

## Baseline results/evidence

- Current production release `2026.12.21.3` passed CI/publish and post-deploy smoke checks (see release log).
- Earlier local verification on the release (before current docs-only commits): `pnpm check`, `pnpm typecheck`, unit tests (213), PostgreSQL integration tests (105), all site builds, Maven reactor tests against PostgreSQL (identity 62, messaging 88, assets 98 with one Windows-only junction skip), `bash -n ansible/files/housekeep.sh`, compose config, Ansible syntax check — passed.
- Local integration requires a running PostgreSQL; Docker may not be available on every workstation, so CI is the authoritative baseline for PostgreSQL-gated suites.

## Unmapped items

- Exact test-file counts per area after platform slices (will change).
- Browser E2E framework/ownership (workspace vs web vs infrastructure): pending A10.
- Contract test tooling/generated client check: pending A7/A11.
- Restore drill evidence: pending (prerequisite before schema cleanup/cutover).
- Performance/latency baseline per SSR page/call budget: pending slice spikes.

## Risks found

- No browser E2E currently covers the full live stack; platform/web split needs it for parity and degraded-mode checks.
- PostgreSQL-gated tests skip silently outside CI unless env is set; local baseline must set `STUDIO_TEST_ADMIN_URL` or run in CI.
- Current email templates/behavior live in web data packages; moving to platform needs template snapshot/rendering tests and Mailpit/live SMTP verification.
- Concurrency/idempotency tests are critical; any platform rewrite must port them before removing old paths.

## Open decisions

- E2E framework and where it lives (workspace/web/infrastructure).
- Contract test/breaking-change tooling.
- Which old unit/integration tests move with platform vs stay in web vs become shared fixtures.
- Performance budgets/timeouts and degraded-mode test thresholds.

## Sources read

- `.github/workflows/ci.yml`, `.github/workflows/publish.yml`
- `documentation/development/verification.md`
- `web/tests/**`, `services/**/src/test/**`
- Release log and plan phase 1/2/4.
