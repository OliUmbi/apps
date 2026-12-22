# ADR-012 — Release, compatibility and environment manifest

**Status:** Accepted (2026-12-22)  
**Phase:** 2/5/7  
**Related:** D-P04, D-P12, D-P13, R10/R20

## Context

Currently one `apps` tag pins all images; per-site containers deploy together. After split, platform and web release independently; multiple consumers (web, future mobile/other projects) depend on platform API. Infrastructure needs reproducible deployment/rollback.

## Decision (recommended)

- Platform API is versioned `/api/v1`; breaking changes require a new version; optional/additive changes assessed per case; error-code additions compatible with mandatory fallback; minor low-logic enum changes allowed; fast deprecation with window and consumer inventory.
- Platform must be able to release backward-compatibly without updating every consumer. Generated client/spec checks in CI.
- During transition, web+platform release together as one coordinated release; split release only after separation implemented; independent releases after split checkpoint.
- Infrastructure owns an environment manifest pinning exact platform/web image tags and versions per environment; per-site web images remain independently deployable; rollback is a manifest/tag change plus compatibility policy.
- Release tags use `vMAJOR.MINOR.PATCH` (major.minor.bugfix), not date tags. Platform API versions (`/api/v1`) are independent of image release tags.
- Keep `apps` as rollback target until split stable; record release log/rollback target.
- Consumer inventory/metrics track old endpoint use; mobile support policy defined before mobile release.

## Alternatives / tradeoffs

- **Lockstep releases:** simpler compatibility but violates independent delivery/agility; rejected.
- **Per-endpoint versioning:** fine-grained but high maintenance/docs complexity; prefer major API version + compatible evolution.
- **Unpinned/latest images:** no; immutable tags/manifest required.

## Consequences / risks

- Deployment ordering: platform must support old+new web; new features backward-compatible first.
- Environment manifest/deploy gate must solve stale control tree/mixed-tag deploy issues.
- Deprecation/consumer tracking needed before removing endpoints.
- Mobile/other clients may lag; fallback/compat window matters.

## Open questions

- Exact manifest format/tooling and rollback automation.
- Deprecation window duration and mobile support policy.
- Whether per-site web deployments use one web repo tag or per-site image tags (both possible).
- Release log/ownership after repo split.
