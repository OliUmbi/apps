# Release log

One row per deployment to the production host. The log answers "what is running,
what did we verify, and what do we roll back to" without reading chat history.

Add a row after the post-deploy verification, not before. Keep the last 20 rows;
older entries live in git history. A rollback is a new row that points at the
tag actually running afterwards.

| Date (UTC) | Tag deployed | Source commit | Migration | Verified by | Result | Rollback target | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-21 | `2026.12.21.3` | `ec597ce` | `V017` | Agent | pass | `2026.12.21.2` | Jublawoma events button now reads "Jahreskalender als PDF" without a year. Live `/events` verified, all app containers on the tag, alerts empty. |
| 2026-12-21 | `2026.12.21.2` | `6f90941` | `V017` | Agent | pass with notes | `2026.11.30` | Mailbox routing, document slots, restrictive asset references, retention policy, campaign delivery summary and Zelglihof content; V013–V017 applied. `2026.12.21` failed messaging startup (ambiguous constructor), `2026.12.21.1` failed with no bound mailboxes (YAML placed under `spring`), fixed in `2026.12.21.2`. Pre-deploy backup pulled; all units healthy; public sites/Studio 200; legacy document fallback redirects to PDF; CSP/security headers present; public rate limit returns 429; alerts empty. Live SMTP, Studio login/browser flows and first housekeeping run left to owner. |
| 2026-11-30 | `2026.11.30` | `aac45c8` | `V012` | Oliver | pass with notes | `2026.11.29.7` | Messaging no longer probes SMTP from readiness; `Service5xxRate` excludes `/actuator/health*`. Over 24h there were no non-health 5xx, only 66 health 503s from the mail/DNS probe. The first deploy used the stale control tree and kept the old rule until `apps-sync` and a second run (TD-25). |
| 2026-11-29 | `2026.11.29.7` | `2879e3c` | `V012` | Oliver | pass | `2026.11.29.6` | Uncle-T service steps no longer print numbers. Zelglihof feed copy now says all animal feed comes from the farm's fields; the pea photo moved off the Bohnen tile to Erbsen and the asset is renamed `erbsen` (`bohnen.jpg` now 404). All app containers on the tag. |
| 2026-11-29 | `2026.11.29.6` | `0d54b29` | `V012` | Oliver | pass | `2026.11.29.5` | Review expansion no longer retries a failed page fetch; the analytics counter spec now isolates itself from persisted daily rows. Live: 2 cards, expand to 13, collapse to 2. All app containers on the tag. |
| 2026-11-29 | `2026.11.29.5` | `c7f4758` | `V012` | Oliver | pass | `2026.11.29.4` | Home reviews collapse to two cards with an accessible expand/collapse toggle; expanding loads every page (13 live reviews) and "Weniger anzeigen" returns to two. Landing service cards no longer print the decorative 01-03 numbers. All app containers on the tag. |
| 2026-11-29 | `2026.11.29.4` | `57dfac8` | `V012` | Oliver | pass | `2026.11.29.3` | Showcase cards show only the EVENT label; the decorative `01 / EVENT` index is gone. All app containers on the tag. |
| 2026-11-29 | `2026.11.29.3` | `91b7f1b` | `V012` | Oliver | pass | `2026.11.29.1` | Showcase gallery: alt text no longer printed as a caption, cover and thumbnails separated by 16px. Public showcases ordered by `published_on` desc with `created_at`/`id` tie-breakers; the live page order matches the database. `/bewerten` still 200; all app containers on the tag. |
| 2026-11-29 | `2026.11.29.1` | `94d100f` | `V012` | Oliver | pass | `2026.11.29` | Restored the Uncle-T review page at `/bewerten` (legacy path). `/bewerten` answers `200` with the form, `/bewertung` is now `404`, and the page stays out of the navigation and sitemap. All app containers on the tag; no migration. |
| 2026-11-29 | `2026.11.29` | `4e7baba` | `V012` | Oliver | pass with notes | `2026.11.28-test.4` | First non-test tag. Studio image picker and date controls. All `apps-*` units active and all app containers on the new tag; public sites `200`, Studio root `200` with the new picker strings in the served bundle; migration unchanged. The first run hit a transient registry DNS failure and its retry left `oliumbi` and `caddy` on the old tag until restarted by hand - see TD-26. |
| 2026-11-29 | `2026.11.28-test.4` | `8579001` | `V012` | Oliver | pass with notes | none - first production host | Fresh Debian host; all units healthy; wildcard certificates issued; first admin created; public sites answer; `www.jublawoma.ch` subdomain removed; dyndns enabled after apex fix; first backup pulled. Content import and restore drill still pending. |
| _example_ | `2026.10.24` | `abc1234` | `V012` | _name_ | pass / pass with notes / rolled back | `2026.10.17` | _what changed, what was checked_ |

The highest migration in the repository is V017 (V006 studio with audit, V007
intentionally unused, V008–V010 the site schemas, V011 analytics, V012 the
newsletter unsubscribe column, V013 account-bound notification preferences,
inbox and scoped recipient access, V014 image alt text, V015 mailboxes and
campaign delivery, V016 document slots and V017 restrictive asset references;
the monitoring role is in V001). Production is on V017; the next change starts
at V018. CI builds every image without pushing, and a
release tag publishes the same matrix with pinned base/tool images, actions and
the Caddy plugin. `latest` is never a deployment source.

## What to record

- **Tag** - the immutable image tag passed to `deploy.yml`.
- **Source commit** - the commit the tag points at.
- **Migration** - the highest Flyway version applied (production is on V017; the repository head is V017).
- **Verified by** - the person who ran the checklist.
- **Result** - pass, pass with notes, or rolled back. A rollback row records the
  failing tag and the tag that is now running.
- **Rollback target** - the tag you would deploy if this release fails later.
- **Notes** - changed workflows, skipped checks, known issues.
