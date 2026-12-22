# ADR-008 — Degraded mode and static/legal pages

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / web boundary  
**Related:** D-P06, D-P17, W-05

## Context

Web currently renders content from the database/services at request time. After the split, dynamic content comes from platform; platform outage/slowness must not leave users with hanging or blank pages. Legal pages exist on public sites.

## Decision (recommended)

- Static/legal pages (imprint/privacy/terms where applicable) must be served from web alone where possible, independent of platform.
- When platform is unavailable/slow, dynamic content is not displayed; web serves its static shell/degraded state and clearly discloses the degradation. No stale dynamic-content cache (minimal caching).
- Use short timeouts/circuit breakers on web→platform calls so SSR fails fast; map transport errors to degraded UI.
- Document degraded UX/states in design/standards; test platform-down and platform-slow behavior.
- Static assets/fonts/build files remain web-served; platform-routed assets/documents may be unavailable and follow the same degraded contract.

## Alternatives / tradeoffs

- **Stale content cache fallback:** better availability but introduces cache invalidation/second-backend complexity; rejected for now.
- **Fail with generic 5xx:** simpler but poor UX/SEO; degraded shell is better.
- **Render everything static:** impossible for editable dynamic content.

## Consequences / risks

- Some pages may show only shell/unavailable state during platform outage; accepted.
- Legal/static pages must not accidentally depend on platform data.
- Timeout thresholds need measurement in slice spikes; too low causes false degradation, too high hangs SSR.
- Need monitoring/alerting for degraded mode.

## Open questions

- Exact timeout/circuit-breaker thresholds and retry policy.
- Which pages are considered static/legal and must remain available.
- Whether any public content (e.g. home hero) should be build-time static.
- User-visible degraded copy/design per site.
