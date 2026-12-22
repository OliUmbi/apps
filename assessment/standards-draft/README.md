# Standards / handbook (draft)

**Status:** Draft skeleton — Phase 0 input; final repo name (`standards` vs `handbook`) and workspace location open.  
**Purpose:** lightweight conventions and templates that help projects stay consistent without restricting them. Tools should help projects comply, not replace judgment.

## Project taxonomy

| Layer | Projects | Purpose |
| --- | --- | --- |
| Foundations | `design`, `standards` | Design language/tokens/docs/guidance; project taxonomy, templates and conventions |
| Platform | `platform`, `web` | Shared multi-project backend/API; thin TanStack SSR/BFF web apps and Studio |
| Operations | `infrastructure` | Hosts, deployment, Caddy, monitoring, backups, secrets, environment manifest |
| Products | `study`, `cv`, later `mobile` | Independent projects following standards/design; platform only on real multi-machine/client need |
| Archive | `apps`, `legacy` | Read-only historical reference after split/retirement |

## Minimal conventions

- Every repo has a nearby `README.md` (purpose, setup, commands, configuration, health/contracts) and `AGENTS.md` (rules, map, verification).
- Decisions are recorded in the owning repo; cross-project directions live in one global index (location open; likely standards).
- Actionable work and structural debt live in work registers (`open-work`, `tech-debt`) or the repo’s equivalent; no TODO/FIXME markers.
- Contracts are explicit and versioned: API/OpenAPI, error/validation codes, templates, image/env contract, asset URLs, design tokens when exported.
- Verification commands are exact and documented per repo; no silent skipped suites.
- Secrets never enter source, docs, logs or generated artifacts; production data never enters dev fixtures.
- Cross-repo changes use explicit work packages; generated files are never hand-edited.
- Release tags are immutable `vMAJOR.MINOR.PATCH` (major.minor.bugfix), not date tags; deployment pins exact image tags and records the deployed manifest/rollback target.

## Templates and guides (draft)

- [AGENTS.md](AGENTS.md) — workspace/agent rules.
- [verification.md](verification.md) — per-repo verification and contract checks.
- [templates/repo-README.md](templates/repo-README.md) — minimal repo README.
- [templates/repo-AGENTS.md](templates/repo-AGENTS.md) — minimal repo agent guide.

## Open decisions

- Final repo name and creation timing (`standards` vs `handbook`).
- Workspace/local-dev option (see [A10](../A10-repo-workspace.md)).
- Global decision index ownership and cross-repo linking.
- How much CI/verification is shared vs repo-local.
- Design export evolution (guidelines now; tokens/package later).
