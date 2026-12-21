# Platform migration assessment

**Status:** In progress — Phase 0/1 started  
**Inventory snapshot:** production tag `2026.12.21.3` (`ec597ce`); docs/plan commit `90efde6`; schema `V017`  
**Plan:** [backend-platform-migration-plan.md](../documentation/work/backend-platform-migration-plan.md)

This directory holds the interface-first assessment artifacts for splitting `apps` into `platform`, `web`, `standards`, `infrastructure` and future `mobile`. It is read-only with respect to production code and data.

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
| A1 | [Web server surface](A1-web-surface.md) | Started | 163 server functions extracted to [A1-web-surface.csv](A1-web-surface.csv); auth/target/classification still to fill |
| A2 | Java services inventory | Pending | Existing endpoints/controllers known; full DTO/config/storage map next |
| A3 | [Database usage & schema](A3-database.md) | Started | Table list and V017 snapshot recorded; per-use-case read/write/transaction map next |
| A4 | Shared package & dependency map | Pending | Package dispositions not yet classified |
| A5 | [Auth, session & cross-cutting](A5-auth-cross-cutting.md) | Started | Current cookie/token/roles/error/idempotency notes recorded; target contract still to confirm |
| A6 | Infrastructure & operations inventory | Pending | Compose/Quadlet/env/secrets/backup map next |
| A7 | [API & tooling](A7-api-tooling.md) | Started | Current service conventions and target questions recorded |
| A8 | Target schema & domain model | Blocked until split checkpoint | Schema cleanup is a later project |
| A9 | Risk register & test baseline | Pending | Use plan risk register and A12 initially |
| A10 | Repo split & developer workflow | Pending | Workspace/local-dev decision still open |
| A11 | [Interface contract & candidate endpoints](A11-interface-contract.md) | Draft | Three vertical slices defined; candidate endpoint table next |
| A12 | [Workaround-risk register](A12-workaround-risks.md) | Started | Risks from plan D-P18 captured with design/test/stop owners |

## Next actions

1. Finish A1 classification: auth/role, inputs, DB reads/writes, transactions, side effects, errors, target endpoint or web-only.
2. Build A3 per-use-case write/transaction map from the data packages and Studio server functions.
3. Confirm A5 target session/token flow (platform-issued opaque token in TanStack cookie) and degraded-mode contract.
4. Draft A11 candidate endpoints for the three vertical slices: SSR read page, transactional public form, Studio/asset/document flow.
5. Create the first walking-skeleton proof only after the A11 contract review.
