# A7 — API and tooling assessment

**Status:** Started (current conventions + target questions; tool choice open)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`)

## Current state

- **Java services:** Spring Boot 4.1.2 / Java 25 / Maven; `springdoc` present but API docs/swagger disabled outside dev profile; Actuator health/prometheus exposed; services use internal bearer tokens; error responses use problem-style bodies (`errorId`, `detail`, `errors[]`).
- **Existing service endpoints (observed):**
  - identity: `/session` create/validate/revoke, `/account` CRUD/profile/password, `/account/{id}/permission` put/delete.
  - messaging: `/message` list/summary/get and internal delivery endpoints; queue/delivery model.
  - assets: `/images/{id}`, `/image-meta`, `/documents/{id}`, internal image/document list/upload/get/content/visibility/delete/patch.
- **Web clients:** typed HTTP clients in `web/packages/identity`, `assets`, `messaging`; TanStack server functions use Zod validation and `AppError`; HTTP problem parsing in `web/packages/http-client`.
- **Web server surface:** 163 `createServerFn` functions plus 48 route modules/handlers (see A1); current validation/error copy lives in web.
- **Database:** Drizzle data packages under `web/packages/*-data`; Flyway migrations V001–V017 owned by repo; platform will take over migration history at V017.

## Target decisions already locked

- `/api/v1`, OpenAPI checked in/published, generated TS client for `web`; browser → TanStack → platform; platform exposes public/authenticated APIs for other clients when needed.
- Use-case/read-model endpoints aggregated to limit page calls; not page-layout endpoints; mobile mostly different use cases.
- Breaking changes require a new version; compatible optional/additive changes assessed per case; fast deprecation with a window; mandatory fallback for errors; new error codes generally compatible with fallback; enum changes only when minor/low-logic.
- Platform validation rules + structured errors; web derives UX validation; platform messages English/developer-facing; UI/validation/error translations in web.
- Platform-owned versioned email/notification templates with field schema, rendering/snapshot, preview/test, escaping/security, abuse limits.
- Spring Modulith for platform modules; module/table ownership rules; events/outbox for side effects where justified.

## Open tooling/contract questions

1. **OpenAPI generation:** code-first springdoc (recommended) vs contract-first; spec location/check-in; published docs host.
2. **Generated client:** generated in web CI from checked-in spec vs published package/committed client; breaking-change diff tool; runtime contract validation library.
3. **Persistence:** Spring Data JPA vs JdbcClient/jOOQ per module; existing Java services use JPA; reporting/read-model needs.
4. **Spring Modulith compatibility** with Spring Boot 4.1.2 / Java 25; module verification/event publication/outbox cleanup.
5. **Error contract shape:** code, field/path, params, requestId, optional English message; HTTP status mapping; generic unexpected-error code; versioned error vocabulary.
6. **Validation metadata:** how web derives rules from OpenAPI/contract without duplicating business validation; async/field/platform-only checks.
7. **Template contract:** template key/version schema, storage (resources vs DB), engine/security, snapshot/abbreviation policy, locale/fallback, preview/test sends.
8. **Session/token contract:** opaque token vs JWT, expiry/revocation/rotation, CSRF at TanStack, mobile path.
9. **Read-model/call-budget conventions:** pagination/filtering/sorting, caching/ETag, degraded behavior, max calls per page.
10. **Consumer inventory/deprecation:** how platform knows web/mobile/other consumers and old-version usage; mobile support window.
11. **Schema freeze/migration execution:** platform migration command vs infrastructure trigger; migration role; rollback/compatibility policy.

## Proposed initial proof (walking skeleton)

- Generate an OpenAPI spec from a small Spring Boot controller.
- Generate a TypeScript client in web CI and call one read endpoint + one mutation endpoint + one structured error.
- Add contract tests for error/validation codes and a breaking-change check.
- Prove token/cookie forwarding and one template render/test.
- Measure SSR page call budget/latency before scaling.

## Unmapped items

- Exact current Java endpoint DTO/config map (A2).
- Tool versions/compatibility check for Spring Modulith/OpenAPI/client generator.
- Current service error body/status mapping full matrix.
- Template engine/security choice.

## Risks found

- A generic per-server-function API would explode into 160+ endpoints; use-case aggregation is essential.
- Generated client drift and error-code/enum compatibility need CI enforcement, not convention only.
- Code-first OpenAPI can expose internal DTOs accidentally; review API models separately.
- Template/translation/error contracts are the highest-risk interface areas; prototype before domain slices.

## Open decisions

See items 1–11 above; close persistence/OpenAPI/client/session/template details before Phase 3/4 gates per plan section 12.

## Sources read

- `services/*/src/main/java/**/controllers/*.java`
- `web/packages/http-client/src/**`, `web/packages/contracts/src/**`
- `services/messaging/src/main/resources/application.yaml`
- Plan D-P07/D-P08/D-P12/D-P14/D-P19 and phase 2.
