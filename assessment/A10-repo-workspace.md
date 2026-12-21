# A10 — Repository split, workspace and developer workflow

**Status:** Started (assessment/options; owner decisions open)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), V017

## Target repository map

| Repo | Contents | Extraction note |
| --- | --- | --- |
| `standards` / `handbook` | Project taxonomy, repo/AGENTS/README/ADR/work-register templates, verification/release/security rules, workspace map | New lightweight repo; not a runtime dependency |
| `design` | Design language, tokens/docs, identity, reference site, UI framework/guidance | Existing independent repo; evolves separately; no forced component library |
| `platform` | Spring Boot modular monolith, modules, database schema/migrations, repositories, API/OpenAPI, templates, assets/messaging/notifications, cleanup jobs | From `services/`, `database/`, domain parts of `web/packages/*-data`; history via filter-repo/subtree where useful |
| `web` | TanStack public sites + Studio, SSR/BFF, UI/i18n, generated client, presentation/validation UX, static/legal pages, degraded mode | From `web/` after platform domain slices; extracted only when thin |
| `infrastructure` | Ansible, Caddy, monitoring, backups, secrets, environment manifest, deploy workflows | From `ansible/`, `infrastructure/`; later step or pilot |
| `study`, `cv` | Independent personal/local projects following standards/design guidance; platform only on real multi-machine need | Separate product repos; not forced into `web`/`platform` |
| `mobile` (later) | Personal mobile client consuming platform public API | Later repo; no platform source sharing |
| `apps` | Archive after split checkpoint stable | Preserve history/tags; read-only after archive |

## Workspace/local-dev options

A draft minimal standards/handbook skeleton is in [standards-draft/](standards-draft/README.md) (pending repo name/workspace decision).

| Option | Pros | Cons / risks | Assessment |
| --- | --- | --- | --- |
| **A. Workspace repo/manifest** (recommended for evaluation): small `workspace` repo or root manifest with clone/run scripts, local compose for platform+web+Postgres+Mailpit, seed data, E2E/contract harness | One documented entry point; agents see all repos; cross-repo tests easy; independent repos stay clean | One extra repo to maintain; must avoid becoming a hidden monolith; version pinning/workspace config | Best fit for one developer + AI agents; validate with walking skeleton |
| B. Each repo owns its own dev stack; integration docs tell developer to clone siblings | Simple repo autonomy | Duplicated compose/env/seed/e2e; easy drift; agent context split | Acceptable fallback, not ideal |
| C. Compose/local dev lives in `infrastructure` repo | Natural owner of runtime config | App devs need infra repo for basic dev; infrastructure extraction is later | Possible after infra split; not best for early platform/web work |
| D. Git submodules/superproject | Single checkout | Submodule friction/version drift; agents commonly struggle | Avoid unless a workspace manifest is insufficient |

**Recommendation to validate:** option A (a minimal workspace/dev entry point) plus each repo's own fast unit checks. Keep the workspace repo free of product code; it holds the repo map, clone/bootstrap scripts, local compose/env example, seed data, E2E/contract harness and agent context index. Decide exact form at Phase 0/3 gate.

## Extraction and release mechanics

- **History:** use `git filter-repo`/subtree for paths with meaningful history (`web/`, `services/`, `database/`, `ansible/`, `infrastructure/`); preserve `apps` tags/archive. Accept fresh repos where history adds noise.
- **Transition release:** during the split, web+platform release together as one coordinated release; after split checkpoint, independent tags with backward-compatible API. `apps` remains rollback target until stable.
- **Deployment manifest:** infrastructure pins exact `platform`/`web` image tags and versions per environment; per-site web images remain independently deployable.
- **CI:** per-repo workflows; reusable templates from standards; platform CI runs migrations from zero, Spring Modulith verification, OpenAPI/client contract tests; web CI runs generated client check, contract validation, builds/tests; cross-repo E2E in workspace/CI.
- **Agent workflow:** workspace-root `AGENTS.md`/map; per-repo `AGENTS.md`/README; one worktree/branch per work package; contract-first cross-repo changes; generated files never hand-edited; verification commands per repo.
- **Docs/decisions:** standards/handbook owns global taxonomy/templates/project map; per-repo README/AGENTS/local ADRs; one global decision index/links; migration plan/assessment archived with `apps` after completion.

## Open decisions

1. Workspace option A vs B/C; exact repo name/tooling (manifest/scripts vs small repo).
2. Repo names: `standards` vs `handbook`; `platform` confirmed; `web`/`infrastructure` confirmed.
3. Extraction timing for `standards`, `platform`, `web`, `infrastructure`; `design` stays separate.
4. History extraction vs fresh repos per path.
5. Reusable CI mechanism (GitHub reusable workflows/templates) and where E2E/contract tests live.
6. Environment manifest format and release/pinning policy.
7. Where global decisions/work registers live after split and how cross-repo links are maintained.
8. How `study`/`cv` consume design/standards without platform coupling.

## Unmapped items

- Exact path-to-repo ownership list for every file: pending (can be generated during split).
- CI workflow inventory and reusable-workflow design: pending.
- Workspace bootstrap/seed/E2E prototype: pending (walking skeleton).
- Docs split map and decision-index ownership: pending.

## Risks found

- Cross-repo changes become multi-PR/tag operations; without workspace/contract tooling, agility and agent success drop.
- A workspace repo can become a hidden monolith if product code or runtime logic leaks into it; keep it bootstrap/orchestration only.
- Submodules likely create friction; avoid unless proven.
- Stale control tree/mixed-tag deploy debt (TD-25/TD-26) must be solved by the environment manifest and deploy gate.
- Standards becoming restrictive or stale; keep minimal and evolve.

## Sources read

- Plan D-P01–D-P19, phases 0–8
- `web/README.md`, `services/README.md`, `ansible/README.md`, `infrastructure/`
- A1/A4/A6/A7 drafts
