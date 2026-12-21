# A3 — Database usage and schema inventory

**Status:** Started (schema snapshot and table list; per-use-case usage map in progress)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), schema `V017`  
**Production state:** live data imported; schema freeze applies through the web/platform split; schema cleanup is a later project.

## Schema inventory (V001–V017)

| Schema | Tables / objects observed in migrations | Target owner note |
| --- | --- | --- |
| `queue` | `queue.message` | Platform messaging/queue module; outbox/event integration to decide |
| `identity` | `identity.account`, `account_permission`, `account_session` | Platform identity/session module; platform-issued tokens |
| `messaging` | `messaging.message`, `message_attempt` | Platform messaging/notifications module |
| `assets` | `assets.image`, `image_variant`, `document` | Platform assets module; media backup contract |
| `studio` | `studio.account_notification`, `audit_event`, `notification` | Platform Studio/admin/reporting or notifications module |
| `jublawoma` | `promotion`, `story`, `story_image`, `event`, `member`, `donation`, `donation_item`, `donation_commitment`, `document_slot` | Platform content/submissions module; document slots depend on assets |
| `unclet` | `showcase`, `showcase_image`, `review`, `inquiry` | Platform content/submissions module |
| `zelglihof` | `promotion`, `article`, `article_image`, `product`, `product_variant`, `product_reservation`, `subscriber`, `campaign`, `inquiry` | Platform content/submissions/newsletter module |
| `analytics` | `analytics.view_daily` | Platform analytics module; anonymous aggregate counter |
| `public` | `flyway_schema_history` | Platform owns migration history from V017; schema cleanup later |

Migrations: `V001`–`V017` (V007 intentionally unused). Current production head is V017; V013–V017 applied 2026-12-21.

## Roles, constraints and lifecycle notes (from V001–V017)

- **Roles:** nine `NOLOGIN` roles without passwords in migrations: `identity`, `messaging`, `assets`, `studio`, `jublawoma`, `unclet`, `zelglihof`, `oliumbi` (counter only), `monitoring` (`pg_monitor`). Credentials provisioned per environment after migrations (dev compose roles service; production Ansible after migrate); no password literals in repo.
- **Grants/default privileges:** V001 grants schema usage/default table privileges; `studio` has cross-site/analytics/queue access; site roles have own schema + queue INSERT + analytics; `oliumbi` only analytics counter; `monitoring` stats views only. V013 adds notification view/preference grants, RLS scoping site roles to own recipients/preferences/inbox inserts, and no `oliumbi` access.
- **Constraints:** CHECK domains for promotion/event/donation windows, positive quantities/steps, review stars 1–5, workflow status domains, campaign recipient count, message lifecycle/attempts, document slot key format, image alt ≤300, notification title/body bounds. Unique nullable `submission_id` indexes on five public-submission tables are idempotency keys.
- **Lifecycle:** products/variants archive via `archived_at`/`archived_by` (not status); reservation cancellation one-way with `stock_restored` exactly once; queued campaigns irreversible; donation commitments/reservations keep snapshots with parent `ON DELETE SET NULL`; image/document references are `RESTRICT` (V017) with usage-aware deletion.
- **Target:** platform owns schema/migrations/roles; runtime/migration roles separate; backup/restore/monitoring explicit exceptions; cleanup in platform. Schema cleanup later must preserve these semantics or deliberately redesign with tests.

## Known cross-cutting data concerns

- **Transactions/locks/idempotency:** public submissions (donations, reservations, reviews, inquiries, newsletter) and stock/donation capacity use transactions/row locks and idempotency; exact per-use-case map pending from data packages.
- **Side effects:** queue/message rows, email delivery records, account notifications, audit events and asset usage links cross module boundaries; platform outbox/event strategy must preserve atomicity with writes.
- **Asset references:** V017 changed image references to `ON DELETE RESTRICT`; document slots use `ON DELETE RESTRICT`. Usage-aware deletion and FK behavior must remain.
- **Retention/cleanup:** `ansible/files/housekeep.sh` currently deletes operational rows; target moves cleanup jobs into platform. Backup/restore/monitoring/migrations are explicit DB-access exceptions.
- **Multi-project isolation:** platform is one shared deployment; project/site scoping and shared-data ownership rules must be explicit (current schemas are site-scoped; future personal projects need project scoping).

## Per-use-case map (initial pass)

| Use case | Reads/writes | Transaction/lock/idempotency | Side effects | Source |
| --- | --- | --- | --- | --- |
| Public content reads | Public read repositories for events, stories, members, promotions, products, articles, showcases, reviews, donations | Read-only; pagination/limits | None | `web/sites/*/src/data/*`, `web/packages/*-data/public.repository.ts` |
| Donation commitment | Insert `jublawoma.donation_commitment`; lock `donation_item`; compute committed quantity with exact decimal arithmetic | `database.transaction`; `lockItem` (`FOR UPDATE`); unique submission id absorbs race; honeypot silently accepts without write; replayed submission returns original outcome without writes | `dispatchNotification` (inbox + email queue) inside transaction; no customer confirmation in service | `web/packages/jublawoma-data/src/donation.service.ts`, `donation.repository.ts` |
| Product reservation | Lock `product_variant`; insert `product_reservation`; decrement stock | `database.transaction`; `lockVariant` (`FOR UPDATE`); `findBySubmissionId` replay check; unique submission id absorbs race; insert before decrement; honeypot | `dispatchNotification` + optional customer confirmation queued inside transaction | `web/packages/zelglihof-data/src/reservation.service.ts`, `reservation.repository.ts` |
| Inquiry (Uncle-T / Zelglihof) | Insert `unclet.inquiry` / `zelglihof.inquiry` | `database.transaction`; `findBySubmissionId` replay check; unique submission index; honeypot | `dispatchNotification`; Uncle-T queues customer confirmation; templates/mailbox | `web/packages/unclet-data/src/inquiry.service.ts`, `zelglihof-data/src/inquiry.service.ts` |
| Review (Uncle-T) | Insert `unclet.review` hidden for moderation | No explicit transaction in service; single insert; honeypot; outcome always accepted | None in service (moderation in Studio) | `web/packages/unclet-data/src/review.service.ts` |
| Newsletter signup | Lock subscriber by email; request/update pending subscriber; hash confirmation token; keep unsubscribe token | `database.transaction`; `lockEmail`; status/resend-delay decision; honeypot | Queue confirmation email inside transaction (mailbox/template) | `web/packages/zelglihof-data/src/newsletter.subscribe.ts` |
| Newsletter confirm | Find subscriber by hashed token; confirm pending; token expiry check | `database.transaction`; idempotent `already-confirmed`; invalid/expired outcomes | Queue welcome email inside transaction | `web/packages/zelglihof-data/src/newsletter.confirm.ts` |
| Newsletter unsubscribe | Find subscriber by unsubscribe token; mark unsubscribed | `database.transaction`; idempotent `already-unsubscribed`; invalid outcome | None | `web/packages/zelglihof-data/src/newsletter.unsubscribe.ts` |
| Campaign send/test | Lock campaign; read saved version; count recipients; queue per recipient batches of 100; mark queued | `database.transaction`; `lock` campaign; optimistic `updatedAt` token; recipient limit 500; only draft; over-limit leaves draft unchanged | Queue campaign emails/templates/mailbox; audit in Studio | `web/packages/zelglihof-data/src/campaign.service.ts` |
| Studio content CRUD | Per-entity repositories/tables (Jublawoma/Uncle-T/Zelglihof); pagination/search; archive/delete rules | Mutations generally per repository; audit written after mutation; asset usage/delete guards; reservation cancel locks variant/row | Audit event; asset usage links; queue for campaign test/send; identity/messaging clients | `web/sites/studio/src/server/**`, `web/packages/*-data/content/**` |
| Studio assets/documents | `assets.image`, `image_variant`, `document`, `jublawoma.document_slot` | Upload/visibility/alt/delete; usage-aware delete guard; restrictive FKs V017; document slot assignment requires public doc | Asset service HTTP calls; audit; asset/document proxy routes | `web/sites/studio/src/server/assets.functions.ts`, `document-slots.functions.ts` |
| Studio accounts/session/profile/notifications | `identity.*`, `studio.notification`, `studio.account_notification`, `studio.audit_event` | Identity service sessions; account CRUD/permissions; notification read/preferences; audit append-only | Identity service HTTP calls; notification inbox/email dispatch already from submissions | `web/sites/studio/src/server/accounts.functions.ts`, `notifications.functions.ts`, `auth.server.ts` |
| Analytics counter | `analytics.view_daily` upsert | Anonymous best-effort counter write per page view | None | `web/packages/analytics/src/server.ts`, `web/sites/*/src/routes/api.analytics.view.ts` |
| Operational retention | Housekeeping deletes terminal queue/delivery/inbox/audit/analytics/closed submissions etc. | `ansible/files/housekeep.sh` today; target platform scheduled job/CLI with idempotency/locking | Cleanup metrics/logs; no cleanup while platform down | `ansible/files/housekeep.sh`, `documentation/operations/housekeeping.md` |

**Key findings:** public submission services already encode idempotency via `submissionId` + unique indexes, row locks via `FOR UPDATE` repositories, honeypot silent-drop behavior, and notification/email queueing inside the same transaction. These must be preserved exactly in platform use cases and covered by concurrency/parity tests. Campaign send uses an optimistic `updatedAt` token and 500-recipient limit. Asset/document deletion uses usage checks and `ON DELETE RESTRICT`.

## Unmapped items

- Full column/constraint/index/grant/RLS inventory: pending (see migrations V001–V017).
- Exact transaction/lock/idempotency map per submission: pending.
- Current production row counts/PII classification: pending (no production data copied into artifacts).
- Media storage/backup consistency map: pending.

## Risks found

- Schema freeze during transition is essential; any urgent exception must be additive/backward-compatible and tested from both old and new paths.
- Live data exists; no reset/re-baseline. Restore drill is a prerequisite for schema cleanup/cutover.
- Shared schema across modules requires strict table ownership and no cross-module repository access (Spring Modulith verification).
- Cleanup moving into platform needs idempotency/locking and observability; backup/monitoring/migration roles must be explicit exceptions.

## Open decisions

- Migration execution/role ownership and failure/rollback behavior.
- Backup/restore/monitoring role details; media backup consistency.
- Exact table-ownership matrix and cross-module read-model approach.
- Project scoping model for future multi-project data in the shared deployment.

## Sources read

- `database/migrations/V001__schemas.sql` through `V017__asset_reference_restrict.sql`
- `database/README.md`
- `ansible/files/housekeep.sh`
- Plan D-P09/D-P10/D-P14/D-P15 and phase 6.
