# Platform migration ADRs

**Status:** Accepted (2026-12-22) — implementation starts with the walking skeleton.  
**Plan:** [backend-platform-migration-plan.md](../../documentation/work/backend-platform-migration-plan.md)  
**Assessment:** [assessment/README.md](../README.md)

| ADR | Topic | Recommendation summary |
| --- | --- | --- |
| [001](ADR-001-platform-modules.md) | Platform modules and Spring Modulith | One modular Spring Boot app; domain modules; Modulith verification/events for side effects |
| [002](ADR-002-persistence.md) | Persistence approach | JPA for domain entities/transactions; JdbcClient/jOOQ only for deliberate read models if needed |
| [003](ADR-003-openapi-client.md) | OpenAPI and client generation | Code-first springdoc, checked-in OpenAPI 3.1, generated TS client in web CI, contract/breaking-change checks |
| [004](ADR-004-session-token.md) | Session/token and CSRF | Platform-issued opaque token; TanStack holds/forwards cookie only; CSRF at TanStack; mobile path later |
| [005](ADR-005-errors-validation.md) | Errors, validation and translation | Structured stable error codes; platform rule source; web owns UI/validation/error translations; mandatory fallback |
| [006](ADR-006-templates-notifications.md) | Templates and notifications | Platform-owned versioned templates, rendered snapshot/abbreviation, outbox for side effects |
| [007](ADR-007-assets-documents.md) | Assets and documents | Platform owns storage/metadata/variants/usage/delete; keep web-facing URLs via proxy initially |
| [008](ADR-008-degraded-mode.md) | Degraded mode | Static/legal pages in web; dynamic content unavailable on platform outage; fail-fast degraded UI |
| [009](ADR-009-migration-execution.md) | Migrations, backup and DB roles | Platform owns migrations; one-shot migration command triggered by infra; explicit backup/monitoring roles; cleanup in platform |
| [010](ADR-010-workspace-repo-split.md) | Workspace and repo split | Staged hybrid split; small workspace/dev entry point recommended; transition release web+platform together |
| [011](ADR-011-standards-design.md) | Standards and design boundary | Minimal standards/handbook guidelines/templates; design owns language/tokens/docs; no forced component library |
| [012](ADR-012-release-compatibility.md) | Release/compatibility | Versioned API; backward-compatible additions per case; consumer inventory; environment manifest/pinned images |

Each ADR lists the decision, tradeoffs/risks and open questions. Owner approval moves an ADR to accepted; implementation starts only after the relevant gate.
