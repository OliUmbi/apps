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

## Classification fields still to fill

For each CSV row:

- `auth`: anonymous, authenticated, site manager (`<site>.manage`), `studio.admin`, public token, etc.
- `target`: `platform` endpoint/read model, `web` presentation, `web`-only, or `retire`.
- `notes`: transaction/idempotency/locks, side effects (email/queue/notification/assets/analytics), error cases, template needs, asset/document URLs, call-budget/aggregation notes.

## Unmapped items

- Per-row auth/role and target classification: **pending** (163 rows).
- Client-only fetches/loaders not represented as `createServerFn`: **pending**.
- Server handlers beyond the known list: **pending spot-check**.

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
