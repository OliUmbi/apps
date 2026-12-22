# ADR-005 — Errors, validation and translation

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / API contract  
**Related:** D-P06, D-P07, D-P12, W-02/W-20

## Context

Current web validation uses Zod schemas shared with data packages; user-facing German copy lives in web/i18n. Java services return problem-style errors (`errorId`, `detail`, `errors[]`). Platform will own domain validation; web must keep UI/validation/error translations.

## Decision (recommended)

- Platform is the source of truth for validation rules and returns structured errors: stable `code`, field `path`/`code`/`params`, requestId, optional English developer `message`, optional `details`.
- Web derives lightweight UX validation from the API contract (required/max length/format) and maps error codes to site-specific localized copy; no duplicated business rules.
- Platform error messages are English/developer-facing only; user-facing UI/validation/error translations stay in web.
- Unknown/new error codes always have a safe generic fallback; generic `internal.unexpected` for rare failures; transport/system errors (`unavailable`, `timeout`, `rate_limited`, `unauthorized`, `forbidden`) handled by web’s generic behavior.
- Domain outcomes that are normal business results return discriminated `outcome` values (e.g. reserved/unavailable, committed/oversold, confirmation-sent/suppressed), not thrown errors.
- Error codes/enums are versioned; additions remain compatible with fallback; breaking changes require a new version; minor low-logic enum changes allowed per case.

## Alternatives / tradeoffs

- **Backend-localized messages:** simpler clients but moves site-specific wording into platform and complicates multi-project translations; rejected for UI/errors.
- **Free-form error strings:** easy but unparseable/untranslatable; rejected.
- **Strict error-code version bump for every addition:** heavy version churn; use compatible additions with mandatory fallback.

## Consequences / risks

- Contract must enumerate codes/field errors and test them; generated client types + runtime fallback.
- Web translation catalogs must cover all known codes; missing/unknown code UX must be tested.
- Async/platform-only validation must return clear codes without duplicating logic in web.
- Form accessibility/error display must be parity-tested.

## Open questions

- Exact error code vocabulary/namespacing and HTTP status mapping.
- How web derives UX constraints from OpenAPI/contract.
- Validation metadata format and async validation endpoint patterns.
