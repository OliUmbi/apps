# Platform migration assessment

**Status:** In progress — Phase 0/1 started  
**Inventory snapshot:** production tag `2026.12.21.3` (`ec597ce`); docs/plan commit `90efde6`; schema `V017`  
**Plan:** [backend-platform-migration-plan.md](../documentation/work/backend-platform-migration-plan.md)

This directory holds the interface-first assessment artifacts for splitting `apps` into `platform`, `web`, `standards`, `infrastructure` and future `mobile`. It is read-only with respect to production code and data.

Phase 0 draft: [standards-draft/](standards-draft/README.md) contains the minimal standards/handbook skeleton, agent rules and templates pending the final repo name/workspace decision.

Phase 2 drafts: [adrs/](adrs/README.md) contains ADRs 001–012, accepted 2026-12-22 with owner clarifications (no generic content module/SOLID; JPA default with clear-benefit escape hatches; code-first OpenAPI; opaque session spike; logical template naming; semantic release tags `vMAJOR.MINOR.PATCH`).

Implementation started:
- `standards` repo initialized with taxonomy, agent rules, verification guide and repo templates.
- `platform` repo initialized with Spring Boot 4.1.2 / Java 25 / Spring Modulith walking skeleton, shared request-id/error envelope, Flyway V001–V017 baseline, first Jublawoma events read model and PostgreSQL-gated integration test/CI.
- `web` and `infrastructure` remain empty until their extraction phases.

## Rules

- Inventory one fixed snapshot/tag; never a moving working tree.
- No secrets, credentials or production personal data in artifacts — schema names, counts, paths and contract shapes only.
- Every artifact ends with **Unmapped items**, **Risks found**, **Open decisions**, **Sources read**.
- Classify every server function/route/database write; unknown items stay `unmapped` rather than guessed.
- The platform/web interface contract (A11) is derived from actual current TanStack database usage, not an abstract domain model.
- Start with A1/A3/A5/A7 and the three vertical slices; do not start implementation before the Phase 1/2 gates.

## Work-package status

| ID | Artifact | Status | Notes |
| --- | --- | --- | --- |
| A1 | [Web server surface](A1-web-surface.md) | First pass complete | 163 server functions extracted/classified by auth + candidate module; exact endpoint grouping in A11 |
| A2 | [Java services](A2-java-services.md) | Started | Controller endpoint map recorded; DTO/config/storage map pending |
| A3 | [Database usage & schema](A3-database.md) | Started | Table list, V017 snapshot and per-use-case transaction/lock/side-effect map recorded; full column/role map pending |
| A4 | [Shared package & dependency map](A4-shared-packages.md) | Started | Package reference counts, consumers and target dispositions recorded |
| A5 | [Auth, session & cross-cutting](A5-auth-cross-cutting.md) | Started | Current cookie/token/roles/error/idempotency notes recorded; target contract still to confirm |
| A6 | [Infrastructure & operations](A6-infrastructure-operations.md) | Started | High-level runtime/deploy/backup/cleanup/monitoring map recorded; full env/secret/route matrix pending |
| A7 | [API & tooling](A7-api-tooling.md) | Started | Current service conventions and target questions recorded |
| A8 | Target schema & domain model | Blocked until split checkpoint | Schema cleanup is a later project |
| A9 | [Test baseline & parity strategy](A9-test-baseline.md) | Started | Current commands/suites/CI gates mapped; parity strategy and gaps recorded |
| A10 | [Repo split & workspace](A10-repo-workspace.md) | Started | Target repo map, workspace options, extraction/release/agent workflow recorded; owner decisions open |
| A11 | [Interface contract & candidate endpoints](A11-interface-contract.md) | Draft v0 | 92 candidate endpoints/groups in [A11-endpoint-candidates.csv](A11-endpoint-candidates.csv); detailed draft in [A11-contract-v0.md](A11-contract-v0.md); owner review and slice spikes next |
| A12 | [Workaround-risk register](A12-workaround-risks.md) | Started | Risks from plan D-P18 captured with design/test/stop owners |

## Next actions

1. Owner review/acceptance of A11 contract v0 and ADR-001–ADR-012; resolve open questions (workspace option, repo name, session/template/asset/error details).
2. Draft minimal standards/handbook repo from the Phase 0 draft once naming/workspace is decided.
3. Complete A3 full column/role/constraint map and A2 DTO/config/storage map (partially done).
4. Build the three slice spikes/walking-skeleton proof once A11/ADRs are accepted.
5. Review A4 package splits (`contracts`, `assets`, `analytics`, `http-client`/service clients) against the contract.
