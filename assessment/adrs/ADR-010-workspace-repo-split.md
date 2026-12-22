# ADR-010 — Workspace and repository split

**Status:** Accepted (2026-12-22)  
**Phase:** 0/5  
**Related:** D-P03, D-P16, D-P19, R10/R14/R22

## Context

`apps` currently mixes web, Java services, database, infrastructure, docs and scripts. Target repos: `standards`, `design`, `platform`, `web`, `infrastructure`, plus product repos (`study`, `cv`, later `mobile`). One developer + AI agents need low-friction local dev and cross-repo work.

## Decision (recommended)

- Staged hybrid split: create `platform` repo first; keep web in `apps` until thin; extract `web` after domain slices; extract `infrastructure` later or as a small pilot; `apps` archived after split checkpoint stable.
- Add a small workspace/dev entry point (repo or manifest) containing clone/bootstrap scripts, local compose for platform+web+Postgres+Mailpit, seed data, E2E/contract harness and workspace map; no product code in workspace.
- Use `git filter-repo`/subtree for meaningful history; preserve `apps` tags/archive; fresh repos where history is noise.
- Transition releases ship web+platform together; after checkpoint independent tags with backward-compatible API. Infrastructure environment manifest pins exact images/versions per environment.
- Release tags use `vMAJOR.MINOR.PATCH` (major.minor.bugfix) semantic versioning, not date tags. Existing `apps` date tags remain historical; new repos start at `v0.x.y`.
- Per-repo README/AGENTS; workspace root AGENTS map; one worktree/branch per work package; generated files never hand-edited; contract-first cross-repo changes.

## Alternatives / tradeoffs

- **Immediate full polyrepo:** cleanest boundaries but highest agility/context risk; rejected for transition.
- **Monorepo with strong package boundaries:** simplest local dev/atomic changes but doesn’t meet portfolio/design/infra separation; could be fallback if workspace friction is too high.
- **Submodules:** common agent friction; avoid unless proven.

## Consequences / risks

- Cross-repo changes become multi-PR/tag; measure setup/change time and agent success in walking skeleton.
- Workspace can become a hidden monolith if product code leaks; keep orchestration only.
- Stale control tree/mixed-tag deploy debt must be solved by manifest/deploy gate.
- Existing history/tags/decisions must be preserved/archived.

## Open questions

- Workspace option A vs B/C; exact repo/tooling name.
- Final `standards` vs `handbook` name and creation timing.
- History extraction per path vs fresh repos.
- E2E/contract harness location and reusable CI mechanism.
