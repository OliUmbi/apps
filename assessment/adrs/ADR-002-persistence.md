# ADR-002 — Persistence approach

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / platform foundation  
**Related:** D-P01, R6

## Context

Existing `identity`, `messaging`, `assets` use Spring Data JPA/Hibernate with Flyway; TanStack uses Drizzle SQL repositories with explicit transactions/locks/constraints. Platform must preserve transaction, lock, idempotency and constraint behavior across all modules.

## Decision (recommended)

- Use Spring Data JPA/Hibernate for domain entities and transactional use cases, consistent with existing Java services. JPA is the default; it also covers custom queries where needed.
- Non-JPA approaches are allowed only when they bring a clear benefit. JdbcClient is the preferred escape hatch for deliberate complex read/reporting models where ORM queries would be awkward or slow; decide per module and document.
- jOOQ must prove real value over JdbcClient before adoption; do not add it by default.
- Keep Flyway migrations as the single schema source of truth; integration tests apply migrations from zero against real PostgreSQL.
- Use `@Transactional` at use-case boundaries; row locks (`FOR UPDATE`) and idempotency keys explicit in repositories/use cases; no lazy-loading in controllers/API serialization.

## Alternatives / tradeoffs

- **JPA everywhere:** familiar/consistent, less SQL ceremony; risk N+1/over-fetching and awkward reporting.
- **JdbcClient/jOOQ everywhere:** explicit SQL/strong control; more mapping code and less consistency with existing services.
- **Hybrid:** best fit but requires clear module conventions to avoid two styles in one module.

## Consequences / risks

- Porting complex Drizzle queries/transactions needs parity tests; ORM mapping must not change lock/idempotency semantics.
- Read models for SSR/reporting should be explicit queries/DTOs, not entity graphs.
- Avoid accidental schema ownership drift: JPA entities do not own schema (Flyway does).

## Open questions

- Which read-heavy modules (reporting/messages/campaign summary) need JdbcClient/jOOQ.
- Whether jOOQ adds enough value over JdbcClient for complex queries.
