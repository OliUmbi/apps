# Workspace agent rules (draft)

## Map

- `standards` — project taxonomy, templates, conventions, workspace map.
- `design` — design language, tokens/docs, identity, reference site.
- `platform` — shared multi-project backend/API, database, templates, assets, messaging, notifications, cleanup jobs.
- `web` — TanStack public sites + Studio, SSR/BFF, UI, translations, static/legal pages, degraded mode.
- `infrastructure` — hosts, deployment, Caddy, monitoring, backups, secrets, environment manifest.
- `study`, `cv`, future `mobile` — independent products following standards/design.

## Rules

- Read the workspace map and owning repo docs before editing; one work package per branch/worktree.
- Do not edit another package’s files or uncommitted user changes; do not run destructive git/DB commands.
- No secrets in code/docs/logs; no production data in dev.
- `platform` owns database/schema/migrations/domain validation/templates/sessions; `web` owns visual/flow state, SSR, UI/validation/error translations, minimal caching and degraded UI.
- Browser → web → platform; no direct browser-to-platform calls for web; no DB/session/domain logic in web.
- Schema is frozen during the web/platform split; urgent schema changes require the approved exception rule.
- Platform error messages are English/developer-facing; web translates stable error codes; templates are versioned and platform-owned.
- Version contracts explicitly: breaking API changes need a new version; compatible additions/error-code fallback rules follow the contract.
- Run exact repo verification commands; report failures; never hide skipped suites.
- Update docs/ADRs/work registers in the same change; record follow-ups instead of TODO markers.
- If a contract/security/auth decision is unresolved, stop and return a proposal.
