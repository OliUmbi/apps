# A11 — Interface contract v0 (draft details)

**Status:** Draft v0 for owner review; not implemented  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), V017  
**Companion files:** [A11-interface-contract.md](A11-interface-contract.md), [A11-endpoint-candidates.csv](A11-endpoint-candidates.csv)

## 1. General conventions

- Base path `/api/v1`; JSON UTF-8; request IDs on every request/response; `Authorization: Bearer <platform-token>` for authenticated calls.
- Browser web traffic goes browser → TanStack → platform. Browser never calls platform directly for web.
- Platform endpoints are use-case/read-model oriented, aggregated to limit calls per page; not page-layout endpoints. Draft page call budget: target **≤3 platform calls per SSR page**, measured in the slice spikes; exceptions reviewed per page.
- Domain outcomes that are normal business results are returned as discriminated `outcome` values, not thrown errors (examples below). Validation/auth/forbidden/not-found/conflict/unavailable/rate-limit/transport failures use the error envelope.
- Timestamps ISO-8601 UTC strings; IDs UUID strings; pagination/filtering/sorting follows current web conventions (`page`, `size`, `search`, `nextPage`) unless an endpoint needs a different shape.

## 2. Error contract

Draft envelope:

```json
{
  "error": {
    "code": "reservation.validation_failed",
    "message": "Request failed validation",
    "requestId": "req_...",
    "fields": [
      { "path": "email", "code": "validation.email", "params": {} }
    ],
    "details": {}
  }
}
```

Rules:

- `code` is stable and machine-readable; `message` is an English developer-facing default, never user-facing German.
- `fields[].path` is a dot/bracket path; `fields[].code` is a stable field-error code; `params` carries interpolation values.
- Web owns all UI/validation/error translations and maps codes to site-specific wording; unknown/new codes must render a safe generic fallback.
- Generic unexpected error: `internal.unexpected` (plus requestId); never expose stack traces or raw driver errors.
- Transport/system cases (`rate_limited`, `unavailable`, `timeout`, `unauthorized`, `forbidden`) are handled by web’s generic behavior.
- Error codes are part of the API contract/version; additions must remain compatible with mandatory fallback; breaking changes require a new version. Enums may change only when minor/low-logic per plan D-P12.
- Validation rules are platform-owned; web derives lightweight UX constraints from the contract. Platform-only/async checks return a clear field or error code.

Draft category examples (not final vocabulary): `auth.unauthorized`, `auth.forbidden`, `resource.not_found`, `conflict.stale`, `validation.failed`, `reservation.unavailable`, `donation.oversold`, `newsletter.token_invalid`, `campaign.too_large`, `rate_limited`, `unavailable`, `internal.unexpected`.

## 3. Session and token contract

- Platform owns identity/sessions and issues an opaque session token. TanStack holds only the browser cookie and forwards the token; no TanStack session store.
- Login flow: browser POSTs TanStack `/api/session/login` → TanStack calls `POST /api/v1/auth/sessions` → platform returns `{ token, expiresAt, actor }` → TanStack sets cookie `__Host-studio_session` (`Path=/`, `HttpOnly`, `SameSite=Lax`, `Secure` in production, expiry) and returns actor.
- SSR/browser mutation flow: TanStack reads cookie, forwards `Authorization: Bearer <token>` to platform; platform validates expiry/revocation/roles/project scope.
- Logout: TanStack calls `DELETE /api/v1/auth/session`, clears cookie even on invalid session; platform outage keeps cookie (401/404 invalid session clears; 5xx does not).
- CSRF protection is enforced at the TanStack browser boundary; platform does not assume browser-origin requests. Internal web→platform calls use the forwarded token/service credentials.
- Role changes take effect on next platform validation (no TanStack session cache). Optional user context may be returned alongside SSR read models to avoid an extra auth round trip.
- Mobile/other clients use platform auth directly; opaque vs JWT/refresh remains open.

## 4. Template contract

- Platform owns transactional/notification email templates and their localized content. UI/validation/error copy stays in web.
- Template identity/version: `templateKey@version` (e.g. `zelglihof.reservation.notification@1`); old endpoint/message contracts resolve old template versions. Template versions are tied to message/event contracts, not necessarily HTTP path versions.
- Every template declares required/optional variables and types; rendering validates fields and escapes by default (no arbitrary code/SSTI). Preview/test send required; abuse limits for campaign/test sends.
- Delivery/notification records store a rendered snapshot or compact abbreviation plus template version metadata so later template edits do not rewrite history or break old notifications.
- Transactional templates live in platform resources or DB (open); campaign body content is stored with the campaign and wrapped by a versioned frame/template. Locale/fallback and per-project branding are explicit.
- Retention/deprecation: template versions can be removed only after their endpoint/message contract is removed and old records are outside retention.

## 5. Validation/outcome examples from current behavior

### Zelglihof reservation (Slice 2)

Current input (`reservationSchema`): `submissionId`, `productId`, `variantId`, `name`, `email?`, `phone`, `quantity` (positive int ≤100), `note`, `website` (honeypot).

Current behavior to preserve:

- `database.transaction`: lock variant (`FOR UPDATE`), check `submissionId` replay, decide availability/stock; insert reservation before decrementing stock; unique submission id absorbs race; honeypot returns success-shaped result without writes.
- `outcome`: `reserved` (with `reference`) or `unavailable`; replayed submission returns original outcome without writes.
- Side effects inside transaction: `dispatchNotification` (inbox + email per recipient preference) and optional customer confirmation queue if `email` present.
- Errors: validation, conflict/not-found/internal mapping; platform error envelope replaces raw errors.
- Open: whether `unavailable` is 200 outcome or 409; template versions/fields; mailbox/sender config ownership.

### Donation commitment (Slice 2 alternative)

Current outcomes: `committed` (with reference), `not-found`, `inactive`, `invalid-increment`, `oversold`; lock item, exact decimal arithmetic, unique submission id, honeypot, notification inside transaction.

### Newsletter/campaign

- Signup outcomes: `confirmation-sent` / `suppressed`; lock email, resend delay, honeypot, queue confirmation.
- Confirm outcomes: `confirmed` / `already-confirmed` / `expired` / `invalid`; welcome email queued.
- Unsubscribe outcomes: `unsubscribed` / `already-unsubscribed` / `invalid`.
- Campaign send outcomes: `queued` (count, savedAt) / `stale-draft` / `too-large` (count, limit); lock campaign, optimistic `updatedAt`, draft-only, 500 limit, batch queue + mark queued.

### Studio asset/document (Slice 3)

- Upload limits: images 20 MiB / documents 50 MiB (Caddy body 55MB Studio); image alt ≤300 chars (V014); document visibility/public slot rules.
- Delete checks usage first (image references / document slots), lists referencing records; FKs `ON DELETE RESTRICT` (V017). Old document versions remain in library.
- Public document slot route `/documents/{slot}` uses legacy static fallback until slots assigned; fallback temporary.
- Open: asset routing through web vs direct platform/Caddy; public/private document URL and cache headers; upload idempotency.

## 6. Degraded mode contract

- Static/legal pages (imprint/privacy/terms where applicable) must remain available from web alone where possible.
- If platform is unavailable/slow: dynamic content is not displayed; web shows its own static shell and clearly discloses degradation. No stale content cache; fail fast with timeouts/circuit breaker.
- Dynamic endpoints return `unavailable`/timeout; web maps to degraded UI; SSR must not hang or render blank pages.
- Document degraded UX in design/standards; test platform-down and platform-slow cases.

## 7. Versioning and compatibility

- `/api/v1`; breaking changes require new version; optional fields/additive endpoints assessed per case; error codes compatible with fallback; minor low-logic enum changes allowed; fast deprecation with window before deletion.
- Maintain consumer inventory (web, future mobile/other projects) and usage metrics on old endpoints. Platform must be able to release backward-compatibly without updating every consumer.
- Generated TypeScript client from checked-in OpenAPI; CI checks spec diffs/breaking changes; generated files not hand-edited.
- Transition release: web+platform released together; split release only after separation implemented; independent releases after checkpoint.

## Unmapped items / decisions still open

- Exact endpoint schemas/response shapes for all 92 candidate rows (only three slice families detailed here).
- Template storage/engine/snapshot format and locale/fallback policy.
- Session token implementation details (opaque vs JWT/mobile, expiry/refresh/rotation).
- Asset/document routing/caching/private URL contract.
- Exact error vocabulary/status mapping and validation metadata derivation from OpenAPI.
- Page call budgets/timeouts/circuit-breaker thresholds.
- Migration execution/roles and schema-freeze exception process.
