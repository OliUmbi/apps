# Web applications

Each site owns its routes, page components, styling and public server functions. Studio composes the same site data packages for management. No site imports another site's implementation or tables.

## Boundaries

| Package | Responsibility |
| --- | --- |
| `unclet-data` | Uncle-T showcases, reviews and inquiries |
| `zelglihof-data` | Farm articles, products, reservations, inquiries and newsletter workflows |
| `jublawoma-data` | Club events, stories, members, promotions and donations |
| `database` | Drizzle connections, transaction types, column helpers and pagination |
| `contracts` | Shared validation, site identifiers, links and page contracts |
| `identity` | Typed access to the identity HTTP API |
| `assets` | Typed access to image/document management and public asset URLs |
| `messaging` | Typed access to delivery history and attempts |
| `notifications` | Shared account notification schema, recipient resolution and transactional dispatch |
| `queue` | Insert one prepared message in the caller's transaction |
| `analytics` | Anonymous per-navigation route counting and the site/Studio read model |
| `seo` | Canonical links, structured data and sitemap serialisation |
| `http-client` | Authentication, HTTP errors, response validation and pagination |
| `query` | React Query provider and shared cache defaults |
| `ui` | Shared rendering and form behavior, including images, Markdown and paginated lists |
| `i18n` | Paraglide configuration, generated runtime and message catalog; the `generate.mjs` entry owns generation (`pnpm generate`) |
| `environment` | Shared Vite environment loading for local development and builds |

`oliumbi` has no content data package: it is the static English root page in
`design.oliumbi` whose wording lives directly in its route. Its only runtime
dependency is the shared anonymous analytics counter; it has no content tables
and no Java service dependency.

Repositories perform database operations only. Domain services validate inputs, own transactions, and coordinate repositories and queue messages. Email composition and data types live separately. A reservation stores its product snapshot, adjusts stock and queues notifications atomically. Donation commitments lock the requested item and check remaining quantity. Campaign sending locks the campaign, reads confirmed subscribers in batches and queues each email individually.

The generic database package contains no site table names. Studio selects a repository through each site's exported factory. Every application configures a fixed database role independently of its connection URL; a URL specifying another user is rejected. Studio's role does not read identity, assets or messaging tables directly.

Visual components stay under each site's `src/components`. Studio owns its editor, record details, tables, selectors and dialogs and adopts `design.oliumbi` as **studio.oliumbi** (dark semantic tokens in `styles.css`, Tailwind v4 `@theme inline`, Base UI primitives, leaves in `components/ui/`); see [sites/studio/DESIGN.md](sites/studio/DESIGN.md) and [sites/studio/README.md](sites/studio/README.md#design). `oliumbi.ch` is the root site in the same design language with both modes. Base UI supplies interactive primitives, Tailwind supplies styling, and TanStack Query handles paginated reads and mutations. Adding a site feature does not require changing another site's UI.

## Source layout

Every public site uses the same small set of source directories:

```text
src/
  components/  visual components named for what they render
  data/        feature-specific reads, mutations and server functions
  model/       public view models and presentation helpers
  routes/      TanStack route definitions and page composition
  server/      runtime infrastructure such as database setup
  fonts.css
  styles.css
```

Studio uses `components/` for workspace views and editors, `hooks/` for client behavior, `model/` for navigation, labels and form contracts, and `server/` for authenticated server functions and service setup. It has no `data/` directory. Its `components/content/` and `server/content/` trees group management features by site.

Components stay flat until a page or feature has several meaningful parts; those parts may share a named folder, as Jublawoma's `components/home` does. Studio's `content` folder specifically means managed site content. Prefer descriptive module imports and avoid extra directory layers that do not express a feature or responsibility.

Data packages use `<feature>.<role>.ts`, such as `donation.repository.ts` and `reservation.service.ts`. Their `public.repository.ts` modules contain public database reads. Each public site's `data/` modules adapt those records to the view models in its own `model/` directory. Studio's editable record contracts live in the owning data package's `content/` modules.

## Implemented application workflows

- Jublawoma: upcoming events, stories and galleries, members, active promotions, donation needs and commitments. Studio manages their source records and reads commitment snapshots.
- Uncle-T: published showcases and galleries, visible reviews, inquiry submission and inquiry management.
- Zelglihof: published articles and galleries, products and variants, stock-aware reservations, contact inquiries, newsletter confirmation/unsubscription, subscriber corrections and campaign sending. Products and variants retire by archive, not delete; reservations cancel with stock restoration; only draft campaigns can be deleted, and a queued campaign is irreversible.
- Oliumbi: the root page in `design.oliumbi` — atmosphere cover, editorial intro, destination index to the family sites and GitHub with a short description per destination, canonical metadata, and dark/light modes. The full personal site is later work.
- Studio: schema-specific CRUD with record headers and reserved loading/error/empty states, nested child editors, image library with canonical alt text/search/inline editing, image/document upload dialogs and visibility, account-bound notifications with a per-account inbox and channel preferences, named role catalog, delivery history and audit. The full design and workflow contract is in [sites/studio/DESIGN.md](sites/studio/DESIGN.md).

`oliumbi` has no content tables, no data package and no content database role;
it writes only the shared anonymous counter. Studio can still scope generic
assets to the site, but there is no content to manage. Account notifications
are connected: the event catalog lives in
`@oliumbi/contracts/notifications.ts`, `studio.account_notification` stores
per-event channel choices (defaulting to both channels on), and
`studio.notification` is each account's inbox. Public submission services
resolve enabled accounts with access to their site in the same transaction as
the submission, insert inbox rows and queue one email per subscribed account.
`*_REQUESTS_EMAIL` remains the site inbox for customer Reply-To, not the team
notification recipient; Zelglihof subscriber mail uses the separate
`newsletter@zelglihof-maegenwil.ch` mailbox. `MESSAGING_SENDER_EMAIL` is
supplied to every sending site (including Jublawoma) for transactional mail.

## Development

Use Node.js 26 or newer (declared in the root `package.json` `engines` and matching the container runtime) and the pinned pnpm version from `package.json`. Install from `web` with `pnpm install --frozen-lockfile`. Apply the repository's database migrations before running the applications. Supply `DATABASE_URL` without a username plus the site's `*_DATABASE_PASSWORD`, or supply that site's role and password in the URL. Never use the migrator's credentials for a web application.

Copy `infrastructure/.env.dev` to the repository root as `.env` (gitignored); it contains development-only defaults. The Vite development servers for all five apps load the root `.env` automatically, regardless of which site you start; Oliumbi uses only the database variables for its anonymous counter. Site-local files override root values, and shell/IDE environment variables override both. Only `VITE_` variables are exposed to browser code. Restart the dev process after changing environment files, and never reuse the development credentials in a deployed environment.

To run a built Studio locally, execute this from `web/`:

```text
node --env-file=../.env sites/studio/.output/server/index.mjs
```

Replace `studio` with another site name as needed. Node loads the root `.env`, with shell variables taking precedence; Vite-specific site overrides do not apply. The regular `pnpm --filter studio start` command expects environment variables to be supplied externally. Production builds do not load `.env`.

Java does not load `.env` automatically and does not implement `APP_ENV_FILE`. Supply variables through the shell or the IDE run configuration, including an IDE environment-file loader if available. Java commands run through the pinned Maven wrapper (`services/mvnw`, `services/mvnw.cmd`) or an installed Maven of the same version; see [Java development](../services/README.md#build) for the supported setup.

Use `docker compose -f infrastructure/compose.dev.yaml --env-file .env up -d --build` from the repository root to share these values with containers. Compose sets container-network hostnames separately. For native application development, start only infrastructure with `docker compose -f infrastructure/compose.dev.yaml --env-file .env up -d postgres flyway roles mailpit`, then launch Java and the desired web apps locally.

Local Java uses `MESSAGING_SMTP_HOST=localhost` to reach Mailpit on port 1025. Compose uses `MESSAGING_SMTP_CONTAINER_HOST=mailpit` inside its network. Database role passwords must match the migrated database; editing the environment file does not change existing PostgreSQL passwords.

Run `pnpm dev:studio`, `pnpm dev:jublawoma`, `pnpm dev:unclet`, `pnpm dev:zelglihof` or `pnpm dev:oliumbi`. The ports are 8000-8004 respectively, with Oliumbi on 8004. Content-backed pages return the branded error page when the development database is unreachable; start the `postgres`, `flyway` and `roles` services first. The analytics beacon is best-effort and never turns a page view into a browser error; a failed counter write is logged once a minute.

Studio requires the identity and assets service URLs and their `*_INTERNAL_AUTHORIZATION_TOKEN` values; delivery history also requires the messaging service. Access is granted by `studio.admin` (Administrator) or the corresponding `<site>.manage` (Redaktion \<site\>) permission; Studio's role catalog explains both in the account workspace. Account administration, delivery history and audit require `studio.admin`. No default administrator is created by the web apps.

For hosted environments set `STUDIO_SECURE_COOKIES=true`, the site public URL, the request and newsletter addresses, `MESSAGING_SENDER_EMAIL` for each sending site, the separate `MESSAGING_NEWSLETTER_SMTP_*` credentials for the Zelglihof newsletter mailbox, and `ASSETS_SERVICE_URL` (`ASSETS_PUBLIC_URL` is a fallback). Public sites proxy images and Jublawoma document slots through their own origin and resolve alt text through the assets service's public `/image-meta` endpoint in bounded batches (title fallback on failure), so the asset service URL may use the internal hostname and can change at runtime without rebuilding the browser bundle.

Message generation has one owner and one command: `pnpm generate` from `web/` compiles the source catalog `packages/i18n/messages/de-CH.json` into the git-ignored `packages/i18n/src/paraglide` output (entry `packages/i18n/generate.mjs`; the upstream `paraglide-js` CLI cannot boot in the installed dependency tree, so the entry calls the compiler API directly). `pnpm typecheck` runs `pnpm generate` first, so a clean checkout needs only `pnpm install` before checking. Every site's Vite plugin generates through the same shared options (`packages/i18n/config.mjs`) and all writers serialize on a cross-process lock (`packages/i18n/lock.mjs`), so concurrent dev servers and builds cannot interleave writes into the shared output. Only Swiss German is currently configured. English source routes are canonical route ids; the public paths are German
through the Paraglide `urlPatterns` (D32), and the router applies them on input
and output.

Route trees (`src/routeTree.gen.ts`) stay TanStack Router's own: they are committed and regenerated by its Vite plugin during `pnpm dev` and `pnpm build`. Commit the regenerated file after changing routes. `pnpm typecheck` does not regenerate it; a missing tree or one that still references a removed route fails the typecheck, but a new route that is merely absent from a stale tree is only a runtime/navigation bug, so regenerate and commit after every route change.

## Verification

The gate for each change type is
[documentation/development/verification.md](../documentation/development/verification.md).
From `web/`, the short version is `pnpm check`, `pnpm typecheck`, `pnpm test`,
`pnpm build`, plus `pnpm --filter studio build` after any `web/packages/*`
change.
