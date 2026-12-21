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

## Known cross-cutting data concerns

- **Transactions/locks/idempotency:** public submissions (donations, reservations, reviews, inquiries, newsletter) and stock/donation capacity use transactions/row locks and idempotency; exact per-use-case map pending from data packages.
- **Side effects:** queue/message rows, email delivery records, account notifications, audit events and asset usage links cross module boundaries; platform outbox/event strategy must preserve atomicity with writes.
- **Asset references:** V017 changed image references to `ON DELETE RESTRICT`; document slots use `ON DELETE RESTRICT`. Usage-aware deletion and FK behavior must remain.
- **Retention/cleanup:** `ansible/files/housekeep.sh` currently deletes operational rows; target moves cleanup jobs into platform. Backup/restore/monitoring/migrations are explicit DB-access exceptions.
- **Multi-project isolation:** platform is one shared deployment; project/site scoping and shared-data ownership rules must be explicit (current schemas are site-scoped; future personal projects need project scoping).

## Per-use-case map to complete

| Use case | Reads/writes | Transaction/lock/idempotency | Side effects | Source |
| --- | --- | --- | --- | --- |
| Public content reads | TBD | TBD | TBD | `web/sites/*/src/data/*`, `web/packages/*-data` |
| Donation commitment | TBD | TBD | queue/email/notification | `web/packages/jublawoma-data` |
| Reservation | TBD | TBD | queue/email/notification | `web/packages/zelglihof-data` |
| Inquiry/review | TBD | TBD | queue/email/notification | `web/packages/unclet-data`, `zelglihof-data` |
| Newsletter signup/confirm/unsubscribe/campaign | TBD | TBD | queue/email/templates | `web/packages/zelglihof-data`, `web/sites/studio/src/server/newsletter.functions.ts` |
| Studio CRUD/assets/documents/notifications/traffic | TBD | TBD | assets/audit/queue | `web/sites/studio/src/server/**` |
| Analytics counter | TBD | upsert/counter | none | `web/packages/analytics` |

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
