# A1 — Web server surface inventory

**Status:** Started (first extraction complete; classification in progress)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), schema `V017`  
**Machine-readable inventory:** [A1-web-surface.csv](A1-web-surface.csv)

## Method

Scanned tracked files under `web/sites/**/src/data/**` and `web/sites/**/src/server/**` for `createServerFn({ method: ... })`. Routes/server handlers were also scanned for `createFileRoute(...)` and manual `server.handlers` routes.

Initial extraction:

| Site / kind | Server functions | Notes |
| --- | ---: | --- |
| jublawoma / public-data | 10 | Public reads + donation commitment submission |
| unclet / public-data | 5 | Public reads + inquiry/review submissions |
| zelglihof / public-data | 10 | Public reads + contact/newsletter/reservation submissions |
| studio / studio-server | 138 | Auth-protected admin CRUD, assets, documents, newsletter, notifications, traffic, messages |
| **Total** | **163** | CSV has source path, line, method and name; auth/target/classification still to fill |

Route files: 48 route modules across the five sites (includes `__root`, sitemap, asset/document/analytics/login handlers and Studio UI route).

## Known non-server-function server handlers

| Site | Route | Current responsibility | Target note |
| --- | --- | --- | --- |
| jublawoma | `/api/analytics/view` | Anonymous page-view counter write (`analytics.view_daily`) | Platform analytics endpoint or web proxy; rate-limit/abuse ownership to confirm |
| jublawoma | `/api/assets/$id` | Proxy public image from assets service | Asset URL contract open (through web vs direct) |
| jublawoma | `/documents/$slot` | Public document slot lookup + legacy static redirect/proxy | Platform document contract; legacy fallback temporary |
| unclet | `/api/analytics/view`, `/api/assets/$id` | Same as above | Same |
| zelglihof | `/api/analytics/view`, `/api/assets/$id`, `/api/newsletter/unsubscribe/$token` | Analytics, image proxy, one-click unsubscribe | Unsubscribe/token contract must move to platform or stay web? confirm |
| studio | `/api/session/login` | Login rate-limit boundary; calls identity session create, sets cookie | Target: TanStack login route proxies to platform, sets platform-issued token cookie |
| studio | `/api/assets/$id` | Authenticated/public asset proxy | Asset contract |
| oliumbi | `/api/analytics/view` | Anonymous page-view counter | Analytics contract |

## Site/server function families observed

### Public sites

- **Jublawoma:** `getNextEvent`, `getEventPage`, `getLeadership`, `getMembers`, `getPromotions`, `getStory`, `getStoryPage`, `hasCurrentDonation`, `getCurrentDonation`, `submitCommitment`.
- **Uncle-T:** `sendInquiry`, `sendReview`, `getReviewPage`, `getShowcasePage`, `getShowcase`.
- **Zelglihof:** `sendContactInquiry`, `signupForNewsletter`, `confirmNewsletterSignup`, `unsubscribeFromNewsletter`, `getProductPage`, `getProduct`, `getPromotions`, `createReservation`, `getUpdatePage`, `getUpdate`.
- **Oliumbi:** no server functions; static page + analytics route only.

### Studio

- **Accounts/session/profile/audit:** list/get/create/update/delete account, password, permission, session/login/logout, profile, audit list.
- **Assets/documents:** list/upload/delete/visibility/alt/usage, image asset lookup, document slot list/assign.
- **Content CRUD:** Jublawoma (donations/items/commitments/events/members/promotions/stories/story images), Uncle-T (inquiries/reviews/showcases/showcase images), Zelglihof (articles/article images/campaigns/inquiries/product reservations/product variants/products/promotions/subscribers).
- **Messaging/newsletter:** message list/detail, campaign send/test/delivery summary, subscriber confirmation/unsubscribe/correction.
- **Notifications/traffic:** list/summary/mark read/preferences, traffic list.

## Classification

First-pass classification is filled in [A1-web-surface.csv](A1-web-surface.csv):

- `auth`: anonymous, anonymous + honeypot/idempotency, anonymous + token (confirm/unsubscribe), authenticated account, `studio.admin`, `<site>.manage or studio.admin`, asset-site manager, request-site manager.
- `target`: candidate platform module (`platform:identity`, `platform:assets`, `platform:documents`, `platform:messaging`, `platform:notifications`, `platform:analytics`, `platform:zelglihof-newsletter`, `platform:<site>-content`, `platform:<site>-submissions`). Exact endpoint grouping belongs in A11.
- `notes`: first-pass use-case hints (transaction/idempotency/template/asset/audit); exact read/write and side-effect map is in A3/A11.

Auth distribution (163 rows): anonymous 17; anonymous + honeypot/idempotency 5; anonymous + token 3; anonymous/authenticated session 2; authenticated account 9; asset-site manager 7; request-site manager 1; studio.admin 10; jublawoma manager 40; unclet manager 19; zelglihof manager 50.

## Unmapped items

- Per-row inputs/outputs, DB tables/queries and exact error cases: mapped at module level in CSV; detailed per-use-case tables belong in A3/A11.
- Client-only fetches/loaders not represented as `createServerFn`: **pending**.
- Server handlers beyond the known list: **pending spot-check**.
- Exact endpoint grouping/aggregation: A11 candidate endpoints.

## Risks found

- 138 Studio server functions are mostly generic CRUD; a naive per-function endpoint mapping would create a huge, page-shaped API. Group by use case/read model.
- Public site server functions mix reads, form submissions, newsletter tokens, assets and email/queue side effects; these are the highest-risk parity slices.
- Several public routes are `server.handlers` rather than `createServerFn` and must not be missed in the inventory.
- Current `createServerFn` validation is Zod in TanStack; target contract validation must be derived from platform OpenAPI/contract without duplicating business rules.

## Open decisions

- How much of Studio CRUD becomes generic resource endpoints vs use-case/read-model endpoints (avoiding both a 138-endpoint API and a mega-endpoint).
- Whether analytics beacon and unsubscribe endpoints stay web-facing routes proxied to platform.
- Asset/document routing through web vs direct platform/Caddy route.

## Sources read

- `web/sites/**/src/data/**`, `web/sites/**/src/server/**`, `web/sites/**/src/routes/**`
- `web/packages/contracts/src/errors.ts`, `validation.ts`
- `web/packages/http-client/src/problem.ts`
- Plan D-P01–D-P19 and phase 1 rules.
