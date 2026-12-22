# ADR-004 — Session, token and CSRF

**Status:** Accepted (2026-12-22)  
**Phase:** 2 / auth spike  
**Related:** D-P04, D-P05, D-P06, R3

## Context

Studio currently stores the identity service session token in a TanStack cookie (`__Host-studio_session` in production), validates/revokes via identity service on each request, and enforces roles in Studio server functions. Platform will own identity/sessions; browser web traffic goes through TanStack.

## Decision (recommended)

- Platform owns identity, session state, roles and audit; issues an opaque session token.
- TanStack holds only the browser credential cookie (`__Host-studio_session`, Path=/, HttpOnly, SameSite=Lax, Secure in production, expiry) and forwards the token as `Authorization: Bearer <token>` to platform; no TanStack session store/cache.
- Login: TanStack `/api/session/login` proxies to `POST /api/v1/auth/sessions`; platform returns token/expiry/actor; TanStack sets cookie and returns actor.
- Logout: `DELETE /api/v1/auth/session`; invalid session (401/404) clears cookie; platform outage/5xx keeps cookie.
- CSRF enforced at TanStack browser boundary; platform does not assume browser origin. Internal web→platform calls use forwarded token/service credentials.
- Role changes/revocation take effect on next platform validation. Optional actor/context may be returned with SSR read models to avoid extra auth round trip.
- Prefer opaque tokens for web/Studio; mobile JWT/refresh remains a later decision.

## Alternatives / tradeoffs

- **JWT everywhere:** stateless but revocation/role changes/refresh/key rotation complex; not needed for current web.
- **TanStack-owned session:** simpler local check but violates platform identity ownership and duplicates session state.
- **Raw TanStack session forwarding:** rejected; platform issues its own credential.

## Consequences / risks

- Login/logout/expiry/revocation/role-change behavior must be parity-tested.
- Cookie attributes/domain changes can break Studio login; secure cookie name stays stable.
- Platform outage must not clear valid sessions; degraded UI must distinguish auth failure from unavailable.
- SSR auth may add a call per request; combine actor context with read models where practical.

## Open questions

- Mobile token strategy (opaque vs JWT/refresh/rotation).
- Service-to-service auth exchange for internal SSR calls.
- CSRF mechanism details at TanStack boundary.
