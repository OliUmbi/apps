# ADR-007 — Assets and documents

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / assets slice  
**Related:** D-P15, W-07

## Context

Assets service currently owns `assets.image`, `image_variant`, `document` and media storage; public site routes `/api/assets/$id` and Jublawoma `/documents/$slot` proxy images/documents through web; Studio uploads via server functions/asset service; deletion checks usage and V017 uses `ON DELETE RESTRICT`. Document legacy fallback is temporary.

## Decision (recommended)

- Platform owns asset storage, metadata, variants, alt text (≤300), upload validation/limits, usage lookup, deletion guard and cleanup; media volume backed up with DB.
- Keep public image/document URLs served through web routes initially (preserve existing site URLs/caching/auth and same-origin behavior); platform service remains internal. Revisit direct Caddy/platform route later after caching/backup contract is proven.
- Document slots remain a platform/Jublawoma contract with stable keys; legacy static PDF fallback remains temporary and is removed after slots are assigned/migrated.
- Upload/delete/usage operations return structured outcomes/errors; deletion blocked while referenced (usage list + RESTRICT); old document versions remain in library.
- Define stable cache headers/ETag/range behavior and public/private visibility rules before split.

## Alternatives / tradeoffs

- **Direct platform/Caddy public routes:** fewer hops but changes public URLs/caching/domain behavior and needs infra route contract; defer.
- **Web proxy:** preserves current behavior/URLs and lets web keep presentation; adds hop but assets already proxy today.

## Consequences / risks

- Media/DB backup consistency and restore drill must cover both.
- Proxy caching/range/ETag behavior must not regress image/PDF performance.
- Private document visibility vs slot assignment must be enforced (toggling private can make slot 404).
- Upload limits (20 MiB images / 50 MiB PDFs / 55MB Studio body) must stay aligned with Caddy.

## Open questions

- Final public asset/document routing and cache policy.
- Upload idempotency/duplicate handling.
- Orphan/stuck-entry cleanup ownership and schedule.
- Legacy document fallback removal timing.
