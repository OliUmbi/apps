# ADR-011 — Standards and design boundary

**Status:** Accepted (2026-12-22)  
**Phase:** 0 / ongoing  
**Related:** D-P16, R22

## Context

`design` will own visual language/tokens/docs/identity/reference site and evolve significantly soon. `standards`/handbook is a new lightweight project for project taxonomy/templates/agent/verification/release/security rules. Sites must remain visually independent; no universal component layer.

## Decision (recommended)

- `standards`/handbook is guidelines-first and minimal: taxonomy, repo/AGENTS/README/ADR/work-register templates, verification/release/security rules, workspace map. Tooling helps projects comply without being restrictive.
- `design` owns visual language, tokens/docs, identity, reference site and UI framework/guidance; not application code, not a forced component library.
- Design exports nothing directly for now; evolve toward versioned tokens/CSS variables or a minimal package when real consumption needs arise. Some drift is acceptable while design evolves.
- `web`/`study`/`cv` consume design guidance; site-specific layout/branding/wording stay in sites. `ui` remains small proven shared primitives in web.
- Standards/design docs live in their own repos; global decisions index links to repo-local ADRs.

## Alternatives / tradeoffs

- **Design as component library:** consistency but conflicts with site independence and slows design evolution; rejected.
- **Copy tokens manually:** simple now but drift risk; acceptable temporarily, package later.
- **Heavy standards/tooling:** stronger consistency but high context/ceremony; keep minimal.

## Consequences / risks

- Without a token distribution mechanism, drift can grow; define evolution path.
- Standards can become stale; review/update as projects evolve.
- Avoid mixing project governance into design repo or design language into standards.

## Open questions

- Final repo name (`standards` vs `handbook`) and workspace placement.
- When/how design tokens become a versioned package/artifact.
- Which shared `ui` primitives remain in web vs move to design (if any).
- How standards changes are reviewed/versioned.
