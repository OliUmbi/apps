# ADR-003 — OpenAPI and generated client

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / API contract  
**Related:** D-P03, D-P07, D-P12, D-P13, R5/R20

## Context

`web` and future clients need a stable contract; current service clients are hand-written and TanStack server functions use Zod. The interface contract is the main boundary between platform and web.

## Decision (recommended)

- Code-first OpenAPI 3.1 via springdoc from Spring controllers; checked-in OpenAPI document served/published.
- Generated TypeScript client in `web` CI from the checked-in spec (or a versioned package if multiple clients need it later); generated files never hand-edited.
- CI checks spec diffs/breaking changes and generated-client freshness; contract tests cover representative read/mutation/error flows.
- Use-case/read-model endpoints aggregated per use case, not page-layout endpoints; page call budget target reviewed per slice.
- Standard response/error envelope, request IDs, pagination/filtering/sorting, idempotency keys, rate-limit metadata.

## Alternatives / tradeoffs

- **Contract-first:** stronger review before code, but slower for Spring and risks drift from implementation.
- **Code-first:** fast/consistent with Spring; must keep API DTOs separate from internal entities and review generated spec carefully.

## Consequences / risks

- API DTOs must not leak internal entities/schema details.
- Breaking-change tool must catch removed fields, changed types/semantics, required fields, enum/error-code changes per policy.
- Generated client/runtime validation must handle unknown new fields/codes with fallback.

## Open questions

- Exact generator tool and whether client is committed or generated only in CI/build.
- Breaking-change checker/tool.
- Whether to publish a client package for other projects later.
