# A2 — Java services inventory (initial)

**Status:** Started (controller endpoint list; full DTO/config/storage map pending)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), V017

## Existing services

| Service | Controllers / endpoints observed | Persistence / storage | Notes |
| --- | --- | --- | --- |
| `identity` | `/session` POST create, `/session/validate`, `/session/revoke`; `/account` GET/POST, `/account/{id}` GET/PUT/DELETE, `/account/{id}/profile` PUT, `/account/{id}/password` PUT; `/account/{accountId}/permission` PUT/DELETE | `identity.account`, `account_permission`, `account_session`; BCrypt hashes; SHA-256 session token hashes | Internal bearer auth; platform will own identity/sessions |
| `messaging` | `/message` GET/summary, `/message/{id}` GET; worker delivery loop; mailbox senders | `messaging.message`, `message_attempt`, `queue.message`; SMTP mailboxes | Internal bearer auth; per-mailbox SMTP (`default`, `zelglihof-newsletter`); platform templates/outbox will change ownership |
| `assets` | `/images/{id}` public GET, `/image-meta`; `/documents/{id}` public GET; `/internal/images` list/upload/get/content/visibility/patch/delete; `/internal/documents` list/upload/get/content/visibility/delete | `assets.image`, `image_variant`, `document`; media volume | Internal bearer auth; public proxy via web routes; platform owns assets after split |
| `shared` | Security/error/HTTP utilities, bearer verifier, problem/error mapping | None | Reuse where sensible in platform |

## Configuration/environment observed

- `identity`, `messaging`, `assets` each run as separate Spring Boot containers with internal bearer token env vars; database per-service credentials; messaging SMTP env (shared + newsletter mailbox); assets media path/storage env.
- Ansible env templates (`ansible/roles/app/templates/env-*.j2`) render `DATABASE_URL` without credentials, per-role `*_DATABASE_PASSWORD`, internal bearer tokens, site request/newsletter emails, messaging sender/SMTP keys and newsletter mailbox keys from vault. Secrets are rendered with `no_log`; production secrets are not in repo.
- Service docs/OpenAPI disabled outside dev; actuator health/prometheus enabled; integration tests are PostgreSQL-gated (Testcontainers/CI Postgres).

## Target mapping

- Consolidate `identity`, `messaging`, `assets`, `shared` into platform modules (Spring Modulith); remove inter-service HTTP hops where modules can call in-process.
- Preserve existing endpoints/behaviour as parity baseline; expose platform `/api/v1` use-case endpoints, not raw copies of internal service routes.
- Platform owns templates/notifications/outbox; messaging worker becomes platform module/worker; assets public URL contract open.
- Identity sessions become platform-issued opaque tokens; TanStack holds cookie only.

## Unmapped items

- Full DTO/request/response/config/env inventory per controller: pending.
- Worker scheduling/lease/retry details and SMTP mailbox config map: pending.
- Assets storage layout/volume/backup details: pending.
- Test coverage and CI Postgres integration map: pending.

## Risks found

- Merging services into one process must not lose delivery lease/retry semantics or asset storage invariants.
- Internal bearer auth between services disappears; platform module boundaries must enforce authorization instead of network trust.
- Messaging templates currently built in web packages; moving to platform templates is a behavior change requiring versioned template/rendering tests.
- Existing service OpenAPI/error conventions must be reconciled with platform `/api/v1` error/validation contract.

## Open decisions

- Persistence approach per module (JPA vs JdbcClient/jOOQ).
- Template engine/storage/versioning and notification/outbox design.
- Public asset/document routing (web proxy vs direct).
- Identity token implementation (opaque vs JWT) and migration of current sessions.

## Sources read

- `services/*/src/main/java/**/controllers/*.java`
- `services/messaging/src/main/resources/application.yaml`
- `services/README.md` (existing conventions)
- A5/A7 drafts.
