# ADR-001 — Platform modules and Spring Modulith

**Status:** Proposed  
**Phase:** 2 / platform foundation  
**Related:** D-P01, D-P02, D-P14, R4/R19/R21

## Context

`platform` is one shared Java/Spring Boot modular monolith serving multiple projects, with database ownership, identity/sessions, assets, messaging/notifications, content, submissions, analytics and cleanup jobs. Existing Java services are separate Spring Boot processes; TanStack data packages hold site domain logic.

## Decision (recommended)

- One Spring Boot application, one deployable, one database ownership boundary.
- Use Spring Modulith for module boundaries and verification after confirming compatibility with Spring Boot 4.1.2 / Java 25.
- Initial modules: `identity`, `assets`, `messaging`, `notifications`, `content` (site/product modules inside or separate as assessment shows), `submissions`, `analytics`, `reporting`, `shared`.
- Each module owns its tables/data; no cross-module repository/table access. Cross-module reads go through public module interfaces or deliberate read models owned by the reading module.
- Use Modulith event publication/outbox for transactional side effects (email/notification/queue) where it reduces coupling; simple synchronous reads stay direct calls. Plan retention/cleanup of event publication rows.
- Project/tenant scoping is enforced in module APIs/queries; not a substitute for Spring Modulith.

## Alternatives / tradeoffs

- **Separate microservices:** preserves process isolation but adds deployment/network/lease/auth complexity for low traffic and one developer; rejected.
- **No module framework:** simpler initially but boundaries drift; Modulith gives verification/docs/events.
- **Events everywhere:** decouples but hides flow and complicates debugging; use only for side effects.

## Consequences / risks

- Module map must follow domain/use-case ownership, not technical layers or page layouts.
- Spring Modulith version compatibility must be verified in the walking skeleton.
- Outbox/event publication rows need retention/cleanup and idempotent consumers.
- Cross-module reporting needs deliberate read models; avoid ad-hoc joins.

## Open questions

- Exact initial module list/site modules vs generic content module.
- Event publication registry vs existing queue/message tables as outbox.
- Whether project-specific modules live in platform or separate deployables later.
