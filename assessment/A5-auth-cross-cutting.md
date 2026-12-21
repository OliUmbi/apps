# A5 — Auth, session and cross-cutting flows

**Status:** Started (current-state notes; target contract partly locked)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), schema `V017`

## Current auth/session flow

- **Studio cookie:** `studio_session` (dev) / `__Host-studio_session` (secure, `STUDIO_SECURE_COOKIES=true`), `Path=/`, `HttpOnly`, `SameSite=Lax`, `Expires`; secure cookie has `Secure`.
- **Session token:** TanStack server functions call identity service (`/session` create/validate/revoke) via `web/packages/identity`; token is stored in the cookie and forwarded to identity.
- **Actor/roles:** `requireActor(site?)` calls identity validate + account permissions; `studio.admin` manages all sites, `<site>.manage` manages one site; cross-site overview requires admin. Site roles are enforced server-side in Studio server functions.
- **Login boundary:** `/api/session/login` POST route validates username/password, calls identity session create, carries `Set-Cookie` onto the response; Caddy rate-limits this path at 10/min.
- **Logout:** `logoutFromStudio` calls identity revoke then clears cookie; invalid session clears cookie; service outage keeps cookie.
- **Public sites:** anonymous content reads and public form submissions; no browser session required.
- **Service-to-service:** Java services use internal bearer tokens from environment (`MESSAGING_INTERNAL_AUTHORIZATION_TOKEN`, `ASSETS_INTERNAL_AUTHORIZATION_TOKEN`); Caddy routes public asset/document/image endpoints and internal endpoints are on the private app network.
- **CSRF/CORS:** browser traffic is same-origin through TanStack; no cross-origin API calls from public pages; login route is same-origin. Existing Caddy baseline CSP/security headers apply at the edge.
- **Rate limits:** Caddy public zone excludes static assets/images/fonts/assets API; public form/API limit 20 events/2s per client; login 10/min; public site body limit 10MB, Studio 55MB.
- **Public form anti-abuse/idempotency:** current data packages include submission validation/honeypot/idempotency/transactions; exact per-flow map pending (A3).
- **Error model:** `web/packages/contracts` has typed `AppError` codes (`unauthorized`, `forbidden`, `not-found`, `conflict`, `validation`, `unavailable`, `internal`); `web/packages/http-client` parses service problem bodies (`errorId`, `detail`, `errors[]`). Current user-facing messages/validation are in web/Zod; Java services return problem-style errors.

## Target direction (locked in plan)

- **Platform owns identity and sessions**; issues an opaque session/token. TanStack holds only the browser cookie (`__Host-` secure/HttpOnly/SameSite) and forwards the token; no TanStack session store.
- **Browser → TanStack → platform**; browser does not call platform directly for web. Platform exposes public/authenticated APIs for other clients when needed; same auth model.
- **Logout/revocation/role changes** are platform-controlled; invalid/revoked token clears cookie; platform outage keeps cookie.
- **CSRF** is handled at TanStack boundary for browser requests; internal web→platform calls use token forwarding/service auth; platform does not assume browser origin.
- **Mobile** gets a platform token strategy later (opaque vs JWT open; personal use for now).
- **Static/legal pages** remain available from web alone; platform unavailable → dynamic content unavailable, degraded web state, fail-fast/timeouts/circuit breakers.
- **Error/validation contract:** platform owns validation rules and stable structured error codes; web derives UX validation from contract and owns UI/validation/error translations; platform messages English/developer-facing; mandatory fallback + generic unexpected error.
- **Templates:** platform owns versioned email/notification templates and localized content; UI/error copy in web.

## Open items to map next

- Exact current public form idempotency/honeypot/lock behavior per site.
- Current identity/messaging/assets service-to-service endpoints and token scopes (A2).
- Whether analytics beacon/unsubscribe endpoints are proxied by web or exposed via platform route; rate-limit ownership.
- Current asset/document/image proxy auth/caching/range/ETag behavior.
- Target degraded-mode UX and timeout thresholds.
- Session token implementation details (opaque vs JWT; expiry/refresh/rotation; mobile).
- CSRF token strategy at TanStack boundary and API error/rate-limit response shapes.
- Migration/backup/monitoring/cleanup DB access roles.

## Unmapped items

- Per-form idempotency/honeypot/lock map (link to A3).
- Full service auth/token inventory (link to A2).
- Browser/asset caching and security header matrix (link to A6).
- Target session/token sequence diagram and contract tests: pending.

## Risks found

- Current TanStack holds the session token in the cookie and calls identity on every request; target keeps cookie in TanStack but moves session authority to platform — login/logout/revocation/role-change behavior must be parity-tested.
- Cookie attributes/domain changes across `studio.oliumbi.ch` and public sites can break login; secure cookie name/domain must remain stable.
- Platform outage must not clear a valid session cookie; degraded mode must still distinguish auth failure vs unavailable.
- Moving validation/translation can regress German form errors and accessibility if error mapping is not contract-tested.

## Open decisions

- Opaque platform token vs JWT for web/mobile; expiry/refresh/rotation.
- CSRF mechanism at TanStack boundary and service-to-service token exchange.
- Analytics/unsubscribe route ownership and rate-limit placement.
- Degraded-mode timeout/circuit-breaker thresholds and user-visible state.

## Sources read

- `web/sites/studio/src/server/auth.server.ts`, `session.ts`, `roles.ts`
- `web/sites/studio/src/routes/api.session.login.ts`
- `web/packages/contracts/src/errors.ts`, `validation.ts`
- `web/packages/http-client/src/problem.ts`
- `web/sites/unclet/src/data/inquiries.ts`, `web/sites/zelglihof/src/data/reservations.ts`
- Plan D-P05/D-P06/D-P07/D-P08/D-P17.
