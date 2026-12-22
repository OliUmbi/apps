# ADR-006 — Templates, notifications and outbox

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / notifications slice  
**Related:** D-P08, D-P14, W-01/W-03/W-10

## Context

Email copy/templates currently live in `web/packages/*-data/*.email.ts` and import web `i18n`; notifications resolve recipients and queue email inside the submission transaction. Platform will own messaging/notifications/templates and cleanup jobs.

## Decision (recommended)

- Platform owns transactional/notification email templates and localized content; UI/validation/error copy remains in web.
- Template naming/version schema must be logical and consistent. Use lowercase kebab/dot segments: `<project>.<domain>.<event>@v<major>` (for example `zelglihof.reservation.notification@v1`); bump the major version when template fields/message contract change. Old endpoint/message contracts resolve old template versions.
- Templates declare required/optional variables and types; strict escaping/no arbitrary code (SSTI prevention); preview/test send; abuse/recipient limits for campaign/test sends.
- Store rendered snapshot or compact abbreviation plus template version metadata in delivery/notification records so later template changes do not rewrite history.
- Use transactional outbox/event publication for notification/email side effects inside the submission transaction; workers are idempotent and handle retries.
- Campaign body content stays with the campaign; a versioned frame/template wraps it. Template versions are retained/deprecated with their message contracts and retention policy.

## Alternatives / tradeoffs

- **Web renders email content and submits to platform:** keeps copy in web but fails for async/retry/campaign sends when web is unavailable; couples web to delivery; rejected as default.
- **Unversioned templates:** simpler but breaks old endpoints/notifications on edits; rejected.
- **Platform-owned templates:** localized content exception to web translations; needs schema/preview/security discipline.

## Consequences / risks

- Template storage (resources vs DB), engine/security, locale/fallback and branding rules need decisions.
- Outbox/event rows need cleanup/retention; duplicate events/emails must be prevented.
- Current web email template tests must be ported; Mailpit/live SMTP verification needed.
- Existing notification no-recipient warning/metric behavior should be preserved or improved.

## Open questions

- Template storage/engine/version syntax and preview workflow.
- Rendered snapshot vs abbreviation format and retention.
- Outbox implementation (Modulith event registry vs messaging queue table) and cleanup.
