# Open work

The actionable checklist. Only unresolved work lives here; remove or check off an
item when it resolves, with a short parenthetical status note. Known structural
debt is in [technical debt](tech-debt.md), not here. Directions and open
questions are in [decisions](../reference/decisions.md).

## How to use

- One item is one outcome a person can finish. If it needs a decision first, put
  it under **Owner decisions** and record the decision in
  [decisions](../reference/decisions.md).
- A code-complete item that still needs an environment check stays open as
  `[verify]`; owner-executed evidence stays `[owner]`. Do not remove an item
  because the code landed. The 2026-11 pass is code complete for the DR/RV
  findings and the P1/P2 debt; only the evidence is outstanding. Record the
  evidence in the [go-live checklist](../operations/checklists/go-live.md).
- The launch gate is the union of this page's **Launch gate** section, every P1
  item in [technical debt](tech-debt.md), deployment blockers DR-04–DR-07 and
  go-live findings RV-01–RV-04. The DR/RV items are code complete; their
  remaining work is real-host verification.
- The clean-host execution order, package ownership and acceptance evidence are
  in the [first go-live remediation plan](go-live-remediation-plan.md).

## Launch gate

- [ ] [verify] Replace development secrets and enable secure Studio cookies.
  (`STUDIO_SECURE_COOKIES=true` is in the Studio unit and no secret is
  committed; production secrets and real-role permissions remain owner-executed.)
- [ ] [verify] Verify domains, TLS, public URLs, sender DNS and SMTP delivery on
  the real host.
- [ ] [verify] Confirm the backup timer and the workstation pull work on the
  rebuilt server, and complete a restore on the dedicated machine
  ([backup and restore](../operations/backup-restore.md)).
- [ ] [owner] Generate the backup recovery identity, keep the passphrase-wrapped
  key in the password manager and print the recovery sheet; restore from the
  printed sheet in the drill
  ([key handling](../operations/runbooks/backup.md#key-handling-once-then-treat-it-as-done)).
- [ ] Close every P1 item in [technical debt](tech-debt.md) - currently TD-14
  only - or record the owner's explicit acceptance.
- [ ] [verify] Check site permissions and unpublished content with real roles.
  Provision the production roles after `apps-migrate` and verify each service
  connects with its own role; verify application checks on shared media and
  queues.
- [ ] [verify] Deploy health checks, alerts and useful logs, and confirm an alert
  reaches the phone ([monitoring](../operations/monitoring.md)).
- [ ] [owner] Approve final content, photos and legal pages. The legal, wording
  and founding-year decisions are resolved; real photos and final content assets
  remain owner-executed. Redirects are declined for now (D34); the legacy
  inventory remains (PH-10). Sign the claim inventory in
  [content verification](content-verification.md) before publishing.
- [ ] [verify] Run the environment integration pass: publishing, forms,
  reservations, login, email, and one service outage. Retry a public submission
  and confirm it returns the original outcome with no duplicate row, stock
  movement or email. Hide unfinished features. Oliumbi is the static root
  page in `design.oliumbi` on `:8004`; it is no longer a launch blocker.

## Build and deployment review (2026-11)

Evidence, commands and detail:
[deployment review](../history/deployment-review-2026-11.md).
DR-01 (wrapper permission), DR-02 (Quadlet count) and DR-03 (assets image) were
fixed during the review. DR-04 to DR-20 are code complete in the 2026-11 pass -
verify on the real host; the remaining work is real-host verification, not
implementation.

- [ ] [verify] **DR-04** Production roles are provisioned from the vault after
  `apps-migrate` and before the services start, with a per-role login check.
  Verify on the host that each service connects with its own role.
- [ ] [verify] **DR-05** `/apps` is traversable and monitoring configs are
  readable by the actual container users; `alertmanager.yml` stays
  `root:65534 0640`. Verify Prometheus and Alertmanager load their config.
- [x] **DR-06** Make the deploy tag explicit. (`image_tag` has no default and
  `latest` is rejected by the app role.)
- [ ] [verify] **DR-07** `studio.*` and `admin.*` names are in `dyndns_records`
  for every domain. Create the records once in Infomaniak and verify resolution
  after the timer runs.
- [ ] [verify] **DR-08** The outer archive is written to a file, verified with
  `tar tzf`, encrypted to a temporary name and renamed only after `age`
  succeeds; checksums are relative. Inject a failing stage in the restore drill
  and confirm no success metric is written.
- [x] **DR-09** Housekeeping no longer runs a blanket `volume prune`; named
  monitoring volumes are preserved.
- [ ] [verify] **DR-10** Application and monitoring units/env files use separate
  handlers. Verify that a monitoring change restarts the affected container on
  the host.
- [x] **DR-11** Secrets are safely rendered: `DATABASE_URL` carries no
  credentials, passwords are separate environment values, and secret templates
  use `no_log`.
- [x] **DR-12** The Studio route accepts 55 MB; public site routes keep the 10 MB
  limit.
- [ ] [verify] **DR-13** CI now builds every image without pushing. Verify the
  first CI image run is green.
- [x] **DR-14** Base/tool images, CI actions, the Caddy plugin and `ansible-core`
  are pinned by digest, commit SHA or exact version.
- [x] **DR-15** `sudo` is installed with the base packages, so the documented
  privilege method exists on a minimal Debian image.
- [ ] [verify] **DR-16** WireGuard-bound monitoring units declare `Wants=`/`After=`
  on `wg-quick@wg0.service`; verify a reboot still binds their published
  addresses.
- [x] **DR-17** Backup and housekeeping schedules are templated from
  `backup_hour`, `housekeep_hour` and `housekeep_day`.
- [ ] [verify] **DR-18** TLS probes target Caddy internally with per-site SNI and
  `Host`, so they do not need NAT hairpin. Verify `probe_ssl_earliest_cert_expiry`
  series exist on the host.
- [ ] [verify] **DR-19** The WireGuard-only sshd drop-in is removed when
  `restrict_ssh` is false. Verify a flip both ways remains reversible.
- [x] **DR-20** Grafana dashboards are documented as manually imported; only the
  Prometheus datasource is provisioned as code, and the volume comment says so.
  (superseded 2026-11: dashboards are now provisioned from git.)

## Real-host bootstrap (2026-11-14)

First clean-host run on a disposable Debian 13/amd64 feedback host. The normal
`site.yml` completed: migrations reached V011, all eight application roles plus
the monitoring role authenticated, every unit started, and the first admin was
created. See [test overlay](../../ansible/files/test/README.md).

- [x] **DR-21** The vault path was wrong: a top-level
  `ansible/group_vars/vault.yml` is read as vars for a group named `vault` and is
  never loaded, so every `vault_*` value was undefined. Non-secret and secret
  files now live under `ansible/group_vars/all/`; the vault loads and a fresh
  deploy completes. (found and fixed 2026-11-14)
- [x] **DR-22** A minimal Debian 13 has no `/etc/systemd/journald.conf.d`; the
  server role now creates the directory before writing the journald limit.
  (found and fixed 2026-11-14)
- [x] **RV-01 (partial)** The node-exporter systemd collector works after
  adding `dbus` to the base packages and `DBUS_SYSTEM_BUS_ADDRESS` to the unit;
  `node_systemd_unit_state` samples are present. The alert-firing test remains
  open. (found and fixed 2026-11-14)
- [x] The first admin was created; one backup ran and wrote its success metric
  (`apps_backup_last_success_timestamp_seconds`). The dyndns timer was disabled
  on the test host at that time; production has had it enabled since 2026-11-29,
  and the backup and housekeeping timers are active.
- [x] Release rehearsal: `2026.11.14-test.2` from `19d8cab` passed CI and
  publish, deployed to the feedback host, and served all five `sslip.io` URLs
  with valid certificates; Studio sign-in returned 200 and the Zelglihof
  redesign was live. Rollback target: `2026.11.14-test.1`. (2026-11-14)
- [x] Follow-up `2026.11.14-test.3`: removed the unused Zelglihof full/text/PNG
  logo variants and versioned the favicon URL. Verified the removed assets
  return 404 while `/logo-icon.svg` and `/favicon.svg?v=2` return 200.
  (2026-11-14)
- [x] Mobile drawers / TD-01: the public rate limit counted static assets.
  Zelglihof's mobile page load received 429s for its JS chunks, so hydration
  failed and the drawer never attached; Jublawoma and Uncle-T also lost images,
  fonts and analytics. Static assets now bypass the public zone; form/API and
  login limits remain. Verified in WebKit with an iPhone profile: all three
  public drawers open, navigate and close with no 429s. Deployed as
  `2026.11.15-test.1`. (2026-11-15)
- [x] Follow-up `2026.11.15-test.3`: documents now send
  `no-cache, must-revalidate` so a cached entry point cannot hide a deploy;
  Zelglihof's body uses `min-height` instead of `height: 100%`, so the sticky
  header stays through the page; the newsletter input uses ink on the light
  field, and the submit button keeps its sun/ink colors on hover and press.
  Verified in WebKit iPhone/desktop on the test host; the header stayed at
  `top: 0` through the page and the page loaded with no failed responses.
  (2026-11-15)
- [ ] [verify] Open inbound TCP 80/443 and confirm the `sslip.io` certificates
  and all five test URLs, including Studio sign-in with the `__Host-` cookie.
- [ ] [verify] Run the feedback-host integration pass: one form to Mailpit, one
  asset upload, one unpublish, and one backup/restore. Monitoring is stopped on
  this host; the TLS probes still target the production names.
- [ ] [owner] Add the first real content through Studio and collect site-owner
  feedback.

## Site review (2026-11-15)

Reviewed Jublawoma, Uncle-T, Zelglihof, Oliumbi and Studio at desktop and iPhone
WebKit widths. The home pages have no horizontal overflow, broken images or
console errors. Zelglihof's Kulturen page now uses the owner image set: a field
banner, a wide Futtermais tile, a four-step Pflanzung/Bewässerung/Ernte/Hofladen
story, and the special-crop group with photos, season labels and richer crop
copy.

- [x] `2026.11.15-test.5` deployed the image-led Kulturen page, the owner-fact
  corrections and the spacing fix: 64 px desktop / 48 px mobile above the field
  banner, 10 images including the four-image work gallery, no broken assets,
  429s or horizontal overflow. (2026-11-15)
- [x] `2026.11.15-test.8` shipped the performance pass: responsive AVIF photos
  (Kulturen dropped from 3.2 MiB to 720 KiB), the stylesheet inlined into the
  document (no render-blocking request), immutable caching only for versioned
  photo/font URLs, a Latin subset for the sans font (68 -> 31 KiB), preloaded
  LCP images, minified logo/favicon and a cached grain tile instead of the
  inline `feTurbulence` filter. Lighthouse on the test host: Kulturen
  0.76 -> 0.94 (LCP 6.0 -> 3.1 s simulated, 0.51 -> 0.31 s observed), home
  0.77 -> 0.89 (LCP 6.2 -> 3.3 s), CLS 0. (2026-11-15)
  The remaining "improve image delivery" hint compares the 800 px AVIF with a
  380 px box at DPR 1; phones render that box at ~665 px, so the current
  variants are correct and the hint is a heuristic mismatch, not a defect.
- [x] `2026.11.15-test.12` applied the same performance pass to the other public
  sites: the stylesheet is inlined on Jublawoma, Uncle-T and Oliumbi, photos
  render through a site-local `StaticImage` (AVIF + JPEG fallback, intrinsic
  size, eager/preloaded for the largest paint), Uncle-T's sans/mono are
  Latin-subset and versioned, and Jublawoma's 10.5 MB of unreferenced images now
  sit in [`media/jublawoma`](../../media/jublawoma/README.md) instead of
  `public/`. Its doodles/logos were minified (1.1 MB -> 576 KB) and the favicon
  went from 264 KB to 6 KB. Lighthouse on the test host: Jublawoma
  0.92 -> 0.98 (LCP 3.3 -> 2.5 s, 813 -> 455 KiB), Uncle-T 0.81 -> 0.95
  (LCP 4.9 -> 2.9 s, 1,186 -> 436 KiB); cache, image delivery, render-blocking
  and LCP-discovery insights pass. (2026-11-15)
- [x] Caching is now "immutable only when versioned" for `/images/*` and
  `/fonts/*`; the app's own immutable header for hashed `/assets/*` build output
  is left alone, and Jublawoma's PDFs carry `?v=` so a replaced document is not
  stale for a year. Unversioned photos/fonts revalidate within the hour.
  (2026-11-15)
- [x] Confirm the exact Zelglihof house number. The owner asked for `Zelglihof`
  without a street or number; the footer, contact page and JSON-LD now use it.
  (2026-11-18)
- [x] Confirm the current livestock counts. Owner-confirmed: 21 Mutterkühe,
  10 Rinder, 8 Kälber and 60 Freilandhühner. (2026-11-18)
- [owner] Confirm whether Uncle-T's `Zelgliweg 2` is correct or whether it
  shares the Zelglihof address correction.
- [owner] Decide whether "Aktuelles" should add a future-events block; the
  current page shows updates only.
- [x] [design] The Studio login autofocus focus ring. (resolved 2026-12 with the
  `design.oliumbi` adoption: Studio is `studio.oliumbi`, the focus outline uses
  `--focus` and the field border `--accent`; no blue ring.)

## Zelglihof owner feedback round (2026-11-18)

The owner reviewed the `.12` feedback site and sent copy, photos and palette
feedback. `2026.11.18-test.1` deployed the content and layout round;
`2026.11.18-test.2` aligned the JSON-LD address with the visible copy;
`2026.11.18-test.3` fixed the crop-tile label layout and lightened the green
surfaces; `2026.11.18-test.4` aligned the browser chrome;
`2026.11.18-test.5` is the current test deployment.

- [x] Removed the `01`-`04` badges from the Kulturen process, replaced the
  irrigation photo with the owner's broccoli field, and changed the last step
  to "Für die Verarbeitung" with the caption below the photo.
- [x] Replaced the home farm photo with the tractor-and-cattle composition and
  added the owner's crop photos; Erbsen and Dinkel remain text-only.
- [x] Added the payment note ("Bar oder via Twint") to the Hofladen and contact
  pages.
- [x] Updated the "Unser Hof" paragraph, livestock counts and the `Zelglihof`
  address, and shifted the palette to the owner's neutral (`#d7ccb0`) and
  olive (`#6a6b32`) swatches with lighter green tokens.
- [x] Reduced the display headings across the site, particularly the mobile
  sizes, so titles wrap less often.
- [x] Kulturen now accepts multiple photos: the Kürbisse tile has a
  click-through gallery with a counter and labelled previous/next controls.
- [x] `2026.11.18-test.3` moved the photo wrappers out of the tile flex flow so
  the season pill and gallery counter stay at the top, and lightened the forest
  surfaces from `#44522e` to `#5c6530` with secondary text at 82% opacity.
- [x] `2026.11.18-test.4` set the browser theme color and favicon to the new
  forest green, bumped the favicon version and added a polite live region to
  the gallery counter. The tag also verified the single-build publish path.
- [x] `2026.11.18-test.5` removed the `01`-`05` prefixes from the mobile
  navigation and switched small eyebrow text on the forest surfaces to cream
  so the lifted palette keeps AA contrast.
- [x] [owner] Decide which additional photos to add beyond the crops and the
  home pair; the current page uses one image per crop except Kürbisse and Erbsen.
  (2026-12-20: added a second Erbsen field photo as a gallery and a Rinder detail
  grid on Über uns with three cattle photos.)

## Simple Markdown (2026-11-19)

- [x] Moved the parser and plain-text projection into
  `@oliumbi/contracts/simple-markdown`; the React renderer stays in
  `@oliumbi/ui/simple-markdown`.
- [x] Made the dialect single-form: `*bold*`, `_italic_`, `-` lists only.
  Doubled markers and ordered lists are literal text.
- [x] Rendered the Zelglihof product body with the shared renderer and added
  compact `.product-markdown` styles.
- [x] Added the Studio `MarkdownField` with toolbar, live preview and help to the
  four long-form body editors.
- [x] Replaced Unclet's excerpt regex with `markdownToPlainText`.
- [x] `2026.11.19-test.1` deployed the dialect, the product renderer and the
  Studio field to the feedback host. The tag also verified the single-build
  publish path with the explicit string input. The Studio field and its preview
  were verified in the browser against the test host.
- [ ] [verify] Audit imported body content for legacy `**bold**`, `*italic*` and
  ordered-list markers before publishing; the new dialect shows them literally.
  The current test host has no such content.

## Studio feedback (2026-11-20)

- [x] Images uploaded from a content form are public immediately; the
  standalone Images view keeps its explicit publish step.
- [x] Archive, delete, campaign-send and public-review actions sit in the sticky
  detail rail instead of full-width rows below the form.
- [x] Related collections have a top rule, a header rule and more room, so
  variants and reservations no longer run into the product form. Search is a
  page-list affordance only: related and scoped collections omit it, and the
  short Jublawoma member/event/promotion/donation and Zelglihof promotion
  lists opt out as well.
- [x] Zelglihof products sold over the farm-shop counter show "Im Hofladen"
  instead of the reservation confirmation note; reservable products keep it.
- [x] Form rows use 1.25rem spacing instead of 2rem, so related inputs read as
  groups.
- [x] Zelglihof display headings balance their line lengths and prose avoids a
  stranded last word; short card, lead and legal blocks balance explicitly, so
  titles no longer end in a lone word and card descriptions no longer leave
  widows. The product facts also stack on one column in the narrow buy panel
  instead of wrapping each label onto two lines.
- [x] Public-site links resolve the test host's `sslip.io` subdomains and use
  the production domains otherwise.
- [x] Zelglihof article galleries sit beside the body, with the main image full
  width above; image descriptions are used as alt text only, not printed as
  captions.
- [x] The Zelglihof footer no longer leaves a light gap after the newsletter.
- [x] Confirmed on `2026.11.20-test.1`: a fresh content upload was public
  (`public = true`, public URL 200) and the test asset was removed afterwards.
  `2026.11.20-test.2` lets a single article gallery image span the full width;
  `2026.11.20-test.3` places the gallery beside the body and removes the
  variants search; `2026.11.20-test.4` trims search to page lists and splits
  the farm-shop product fact from the reservation note; `2026.11.20-test.6`
  through `.9` balance heading and short-copy wrapping and keep the product
  facts on one column.

## Site feedback round (2026-11-21)

`2026.11.21-test.3` carries the roster, donations-tab and story-layout round.

- [x] Uncle-T: "selbständig" corrected to "selbstständig"; "Abdankungen &
  Trauerfeiern" added to the catering formats because families search for it.
  The odd seventh format spans the full last row.
- [x] Uncle-T: the mobile drawer drops the `01`-`03` numbering on the owner's
  request; links lead with the label and the arrow. (`2026.11.27-test.2`)
- [x] Jublawoma: the olive/beige palette is replaced by white paper, near-black
  ink and the flyer red `#a93343`. Illustrations render at full saturation, the
  nav CTA and primary buttons carry the red, and the About partner band is a
  light band with five clean cards instead of a green band with an empty sixth
  cell.
- [x] Jublawoma: the Spenden tab only appears while a donation campaign is
  active. The root loader runs one existence check; a failed check keeps the tab
  rather than hiding a real campaign.
- [x] Jublawoma: the About roster is a compact directory that shows twelve
  members and expands to the full list on request, so a roster of up to fifty
  no longer produces an endless photo wall. Verified with eighteen seeded
  members (twelve collapsed, eighteen expanded) and cleaned up afterwards.
- [x] Jublawoma: story pages left-align the title and lead, and put the gallery
  beside the body in the wider column so the photos carry the page; the
  Instagram button on the stories intro no longer touches the paragraph.
- [ ] [owner] Jublawoma: decide between keeping the custom site and moving to
  the jubla.ch WordPress template; the 2026-11-21 direction is to keep the
  custom site and fix the brand fit.
- [ ] [owner] Zelglihof: feedback for the 2026-11-21 round is pending.

## Go-live (2026-11-28)

The release is a no-pressure hard cutover from the old host to a fresh Debian
install; downtime is accepted and the target is a working stack the next day.
The disposable feedback host retires after cutover. `2026.11.28-test.2` carries
the newsletter and audit work below.

- [x] Newsletter campaigns use the Simple Markdown dialect in Studio, render a
  neutral framed HTML part plus a plain-text part, and carry a visible
  unsubscribe link. Subscriber mail also sends `List-Unsubscribe` and
  `List-Unsubscribe-Post` one-click headers; the public POST route already
  existed. Verified on `2026.11.28-test.2`: a test send arrived in Mailpit with
  the UTF-8 frame, an absolute unsubscribe header and a `204` one-click POST.
- [x] Studio campaigns have **Test an mich**, which queues the saved draft once
  to the signed-in account address without touching the subscriber list.
- [x] Audit trail: account- and permission-level events record `site = studio`,
  and the Audit view has a Studio filter next to the site filters. Verified by
  creating an account and filtering the trail to Studio; the test account was
  removed afterwards.
- [x] Mail uses one owned sender: the provider rejects `info@`, `hof@` and
  `newsletter@` as `From` from the authenticated mailbox, so
  `vault_messaging_sender_email` is the authenticated address and the site
  addresses stay recipients/`Reply-To`. SMTP login and owned-sender delivery
  verified; SPF/DKIM/DMARC remain provider evidence.
- [x] The replacement host is bootstrapped: every `apps-*` unit is healthy,
  PostgreSQL is at Flyway V012, Caddy obtained the wildcard certificates, the
  first admin exists and the public sites answer through the router. SSH is
  key-only; `deploy` has passwordless sudo. (2026-11-28)
- [x] Dyndns is enabled: the timer is active, all existing A records resolve and
  the apex-update bug was fixed on 2026-11-29. `admin.*` warnings for
  Jublawoma/Zelglihof are expected until the legacy names are retired.
- [x] The first backup ran, its success metric was written and the archive was
  pulled to the workstation (`C:\Users\olive\backups\oliumbi-apps`); the age
  round-trip and archive contents were verified. (2026-11-29)
- [x] Removed the hidden `www.jublawoma.ch` subdomain zone via the Infomaniak
  API; deleting it also removed its A record, so the parent A was recreated in
  `jublawoma.ch`. Both authoritative nameservers converged, Cloudflare DNSSEC
  returns `AD: true`, and `https://www.jublawoma.ch/` answers `301`.
  (2026-11-28)
- [ ] [owner] Import the real content and media into the new database, then run
  the environment integration pass (forms, reservations, Studio, mail) before
  the first durable public write.
- [ ] [owner] Uncle-T reviews: concatenate the remaining legacy reviews (13 are
  live) with new submissions when the content is imported - keep the names and
  texts and avoid duplicates if the import is rerun. More reviews arrive through
  `/bewerten`.
- [x] Enable dyndns after the cutover with a `site.yml` run that passes
  `-e dyndns_enabled=true`; the timer is active and every later `site.yml` run
  must keep the flag or the timer is disabled again. (2026-11-29)
- [ ] [owner] The restore drill is deferred past go-live; the backup was
  verified on 2026-11-29 (archive contents and age round-trip). Schedule the
  drill and close the launch-gate restore evidence when it passes.
- [ ] [owner] Retire the disposable feedback host after the new host is
  verified.
- [ ] [owner] Retire the legacy `admin.*` hostnames after cutover: remove them
  from the Caddyfile and `dyndns_records`, delete the remaining A records and
  keep `studio.*` as the only Studio entry point. They were intentionally not
  created for the new host.

## First go-live review (2026-11)

Evidence: [first go-live review](../history/go-live-review-2026-11.md).
Sequencing and acceptance criteria:
[first go-live remediation plan](go-live-remediation-plan.md).
All four findings are code complete in the 2026-11 pass - verify on the real
host.

- [ ] [verify] **RV-01** Node-exporter's host systemd collector is enabled and
  wired (dbus socket, `/run/systemd`, start-time metrics). Verify
  `node_systemd_unit_state` and `node_systemd_unit_start_time_seconds` exist on
  the real host, then fire `UnitFailing` and `UnitRestartLoop` as tests.
  *Disposition (2026-11-14): the first real host had no dbus socket and the
  exporter image resolves the bus at `/var/run/dbus/system_bus_socket`. `dbus`
  is now a base package and the unit sets `DBUS_SYSTEM_BUS_ADDRESS`; the
  collector returned 1172 `node_systemd_unit_state` samples. The alert-firing
  test is still open.*
- [ ] [verify] **RV-02** `BackupStale` alerts on an absent success metric as well
  as a stale one, and the node-exporter textfile is published atomically. Test
  before the first backup and after an injected backup failure.
- [x] **RV-03** Pre-cutover was the safe default: `dyndns_enabled` is false in
  the role, so live updates required the explicit cutover run. The cutover
  completed on 2026-11-28 and the timer is enabled; every later `site.yml` run
  keeps `-e dyndns_enabled=true` or the timer is disabled again. (2026-11-29)
- [ ] [owner] **RV-04** The cutover runbook defines the first durable public
  write as the point of no return. After it, export/replay the new writes or roll
  forward; a DNS-only rollback is not data-safe. Owner sign-off and the
  observation window must be recorded in the cutover rehearsal.

## Infrastructure and operations

Deployment shape: ghcr images pinned by tag, systemd units from
`infrastructure/units/` (podman/Quadlet), caddy with DNS-01 wildcards
(Infomaniak), manual deploys over WireGuard. Context:
[architecture](../architecture/README.md),
[infrastructure/README.md](../../infrastructure/README.md).

- [ ] [owner] Cutover from `legacy/`: routing flipped to the new host and
  dyndns enabled on 2026-11-28, but the database started empty - the final
  `pg_dump` (Postgres 17), media import and reconciliation are the open content
  import above. Migrations end at V017 (V007 intentionally unused, V008
  Jublawoma, V009 Uncle-T, V010 Zelglihof, V011 analytics, V012 newsletter
  unsubscribe, V013 account notifications, V014 image alt text, V015 mailboxes
  and campaign delivery, V016 document slots, V017 restrictive asset references;
  the monitoring role is in V001); production is still on V012 until the next
  release applies V013–V017; the baseline freezes at the first accepted
  import. The `api.*`/`admin.*` retirement stays
  open above. Follow [migration](migration.md#cutover-playbook).
- [x] Check whether 5432/8080/8000 on the current server are reachable from the
  internet (legacy exposure). (checked 2026-11-11 - not reachable; the new stack
  also has no host firewall by design, so keep verifying that only 80/443 and
  UDP 51820 (WireGuard) are forwarded.)
- [ ] [verify] Bootstrap the server in the new deployment shape:
  `ansible/playbooks/site.yml -e image_tag=<tag>` on Debian stable (podman >= 5
  with the Quadlet generator), vault and WireGuard keys in place. Roles are
  provisioned from the vault after migrate. Verify the units start in dependency
  order, `deploy.yml -e image_tag=<tag>` deploys and rolls back,
  `status.yml`/`logs.yml` work, and `backup.sh` produces an archive. Run
  `first-admin.yml --ask-vault-pass` once. A restore playbook is still missing;
  restore is a manual runbook until the drill.
- [ ] [verify] Backups are scripted (`ansible/files/backup.sh`, nightly timer):
  confirm the timer runs on the server and the workstation pull
  (`pull-backups.sh`) receives the archive.
- [ ] [verify] Install the workstation pull as a Task Scheduler job
  ([backup](../operations/runbooks/backup.md#pull-to-the-workstation)), record one
  real pull, and confirm the stale warning on an old copy. The server cannot
  alert on an off-host copy; the external dead-man check covers that gap.
- [ ] [owner] Restore drill on its own machine (D14): rebuild from zero and
  restore a pulled backup (globals, `pg_restore`, media tar), verify relative
  checksums, re-issue Caddy certificates, then walk Studio and every site. The
  preferred target is the not-yet-live replacement host after a meaningful import
  rehearsal, while legacy remains live; no third host is needed for that drill.
  The workstation drill is retired with the compose files. The draft procedure is
  in [restore](../operations/runbooks/restore.md). *Deferred (2026-11-28): the
  owner moved the drill past go-live and verifies backups before the cutover;
  the drill and its evidence stay open.*
- [ ] [verify] Housekeeping timer is scripted (`ansible/files/housekeep.sh`):
  confirm it runs on the server and check the first journal output.
- [ ] [verify] WireGuard config is templated (server role). Verify provider
  console/KVM recovery first, then set `restrict_ssh: true` so sshd only listens
  on the tunnel; confirm the drop-in is removed when it is false again.
- [x] [verify] Create the A records listed in `dyndns_records`
  (`ansible/group_vars/all/all.yml`) once in the Infomaniak manager, including
  `studio.*`/`admin.*` and `vpn.oliumbi.ch` for the laptop's WireGuard endpoint.
  All required names resolve and the timer is enabled; it updates existing
  records only and never creates them. (2026-11-29)
- [ ] [verify] Create the ntfy alerting topic, subscribe in the phone app and
  store the webhook URL in the vault (`vault_ntfy_webhook_url`); steps in
  [monitoring](../operations/monitoring.md#setting-up-ntfy).
- [ ] [verify] Deploy the monitoring stack (`apps-prometheus` ... `apps-grafana`)
  and confirm alerts reach the phone. External uptime and dead-man coverage is
  accepted for launch; see the owner acceptance below.
- [x] The journal on the test host was dominated by two repeating streams: the
  Postgres health probe logged `FATAL: role "root" does not exist` every 10 s
  (`pg_isready` without `-U` probes as the container's OS user) and podman wrote
  one `container health_status` event per probe (~40 lines a minute). `HealthCmd`
  now runs `pg_isready -U apps_migrator -d apps` (the cluster has no `postgres`
  role) and the server role installs
  `/etc/containers/containers.conf.d/50-events.conf` with
  `events_logger = "file"`; `podman events` still reads the file. Verified on
  `2026.11.15-test.12`: no role errors or podman event lines in steady state.
  (2026-11-15)
- [x] [owner] External uptime and dead-man's switch. (accepted 2026-11-13 for
  launch: monitoring stays host-local, so a dead host is silent. Revisit after
  launch; the accepted limitation is recorded in
  [technical debt](tech-debt.md#accepted-limitations-not-debt).)
- [x] Anonymous first-party page counting (revisit O-016 "No analytics").
  (implemented in PH-6 - one route-id beacon per navigation into
  `analytics.view_daily`, a per-site Studio panel, no cookies or identifiers;
  decision D25.) All four public sites are tracked; each tracked page carries
  the disclosure inline, including Oliumbi's root page.
- [ ] Explore error tracking so failures surface without a user report:
  frontend JS errors and Java `errorId`s currently end in journald with no
  aggregation. Weigh a self-hosted option (GlitchTip or similar) against
  O-016's minimal-embeds stance.
- [x] Expose Java service metrics to Prometheus. (implemented in PH-7 -
  Micrometer endpoints on identity, messaging and assets, queue gauges and
  oldest-pending age, Caddy edge metrics, postgres_exporter as the read-only
  `monitoring` role, and the service/pool/queue/connection alert rules.) The
  first Grafana dashboards for those series are provisioned as code; extend
  them after the metric names are confirmed on the host.
- [x] Decide on Caddy access logging. (decided 2026-11-13: journald-only; the
  Caddyfile keeps no `log` directive, so per-request client IPs are not retained.
  [Monitoring](../operations/monitoring.md) states the accepted trade-off.)
- [x] Dependency and secret scanning. (implemented in PH-12 - `gitleaks` on
  every change, report-only `trivy fs` on pull requests, blocking weekly
  `security.yml` with Trivy and `pnpm audit --prod`; the manual image scan is
  part of the monthly checklist in [versions](../reference/versions.md).) The
  first remote security run is the remaining evidence.
- [ ] Monthly: refresh the pinned image digests and action SHAs
  (D24, DR-14) - all Dockerfile `FROM` lines, the CI container pins in
  `ci.yml` and the `publish.yml` action SHAs. The full register with owning
  files and the procedure is [versions](../reference/versions.md). Runtime
  version bumps (Caddy, Node, temurin) stay deliberate, separate bumps; this
  refresh only picks up silent base rebuild fixes. (Last refreshed 2026-11-12;
  held majors are listed in the register.)

## Product features

- [x] Improve image selection and previews in Studio. (resolved 2026-11 - the
  image field is a picker with thumbnails, pagination and inline upload)

Remaining product features are deliberately deferred until after launch; see
[Later](#later).

## Design and accessibility

- [ ] Jubla: check final illustrations and long titles on small phones.
- [x] Uncle-T: use one form of address throughout the site. (resolved in the
  W3-B pass - Sie -> Du across site and catalog)
- [ ] Zelglihof: use real farm photos. (placeholder farm counts and crop names
  remain owner-executed; see Z-04 in the
  [refactoring handoff](../history/refactoring-web-sites.md))
- [x] Studio: simplify mobile lists. (resolved 2026-12 in the Studio design
  pass: stacked mobile collection rows, record headers, reserved states and a
  fixed-rail drawer; verified at 320–1440px.)
- [x] Oliumbi: finish the placeholder's rough edges. (implemented in PH-11 -
  `robots.txt`, a sitemap, branded 404 and error boundaries, and a file check
  regression test.)
- [ ] Check keyboard use, focus, contrast and mobile menus. Verify German
  customer sites and Studio translations. The agreed high-value set is
  implemented (skip link and `main` target on every shell, focus after a
  successful Zelglihof submission, focus-visible styles on Jublawoma and Studio,
  Studio reduced motion; field errors use the shared field description wiring).
  Lighthouse accessibility is 100 on the Uncle-T inquiry, Jublawoma join,
  Zelglihof contact and Oliumbi home pages (2026-11). A 390px overflow audit is
  clean across the static pages of all four sites, including the long German
  legal headings. Studio got a 2026-12 accessibility pass: axe 0 violations on
  login/overview/images/profile/notifications, German Base UI validation, 0px
  overflow at 320–1440 and a measured zero-shift login; Oliumbi's index gained
  descriptions. Remaining: the manual keyboard, contrast, mobile-menu and
  translation pass across the public sites.
- [x] Contrast follow-up (2026-11 audit): Studio file-input, button and
  filter-chip borders, Zelglihof secondary CTA outlines, the Jublawoma success
  token and the Oliumbi skip-link focus ring are fixed. The remaining items are
  decorative or owner-gated.

## Owner decisions

- [x] Uncle-T: inquiry fields, phone-only replies, statuses and reviews are
  confirmed; there is no Google reviews embed.
- [x] Zelglihof: current contact fields, products, quantity limits, pickup
  statuses, reservation windows and display-only CHF price wording are
  confirmed. Real product data and photos remain owner-executed.
- [ ] [verify] Jubla: confirm annual dates, same-day event endings, calendar/PDF
  exports, group names and donation units with the second developer.
- [ ] [owner] Jubla: decide whether to keep the custom site or move to the
  jubla.ch WordPress template. The 2026-11-21 direction is to keep it and fix
  the brand fit (white/ink/red palette); the club has not decided.
- [x] Mail identities: the provider rejects the site addresses as `From` from
  the authenticated `root@oliumbi.ch` account (`550 5.7.1 Sender mismatch`).
  The stack therefore uses one owned sender (`vault_messaging_sender_email`,
  defaulting to the SMTP username); `hof@`, `newsletter@` and `info@` stay
  recipients and `Reply-To`. Login and owned-sender delivery are verified.
  Authorized senders or per-site SMTP accounts remain a later improvement.
- [ ] [verify] Mail deliverability: confirm SPF/DKIM/DMARC and a real message to
  Gmail/Outlook make it out of spam with the owned sender; provider evidence,
  not code.
- [x] Content review (2026-11), Jubla: the club's founding year. The rewrite's
  hero eyebrow claim "seit 1981" had no source in legacy or jubla.ch and was
  removed; no unverified founding year is published.
- [x] Content review (2026-11), legal: the dropped paragraphs are restored -
  Jubla Impressum (Haftungsausschluss including the links disclaimer and the
  "Quelle: SwissAnwalt" credit), the Uncle-T Disclaimer block, and the Uncle-T
  AGB clauses on cleaning and on insurance/permits.
- [x] Content review (2026-11), wording: the owner's decisions are applied - the
  invented three-step join process is removed, partner descriptions and the
  Uncle-T delivery offer are restored, "Beitreten" and "Spende" are kept (the
  "Mitmachen" and "Zusage" rebrands are reverted).
- [ ] [owner] Review the rewritten Uncle-T privacy text and the condensed AGB;
  no code change until the review lands.
- [x] [owner] Choose the Instagram and Google reviews direction. (resolved
  2026-11: showcases replace the old Instagram feed, and Uncle-T links to Google
  rather than embedding reviews; D36.) The claim sign-off stays in the launch
  gate.
- [ ] [owner] Collect the "detailed notes will follow" legacy site restructuring
  notes and fold them into [sites](../reference/sites.md) and the migration
  inventory.

## Studio design & workflow pass (2026-12)

Full contract: `web/sites/studio/DESIGN.md` (design repo ADR 0018).

- [x] Login copy explains what Studio is and who assigns access; failure
  message sits in a measured 7rem slot with 0px shift at 320/390/1440 (verified
  in headless Chromium) and 0 axe violations on login/overview/images/profile/
  notifications.
- [x] Navigation rethought: grouped site rail (Inhalte, Angebot, Verein,
  Spenden, Kommunikation, Medien), fixed header/nav-scroll/account footer, mobile
  drawer mirror, record headers naming the actual record, create action only in
  the list header, responsive stacked rows at 320–1440 with 0px overflow.
- [x] Lists, records and forms define loading skeletons, empty states, retry
  errors, missing-record states and reserved feedback; ContentForm fills German
  Base UI field errors from the shared Zod schemas, reserves the conflict/reload
  slot and guards dirty navigation; Base UI extended with Switch, NumberField,
  Toolbar + Tooltip, Collapsible, Toggle, Fieldset and Form validation; native
  constraint attributes stripped so browser-language messages never appear.
- [x] Permissions: Studio role catalog (Administrator and per-site Redaktion)
  shown as named switches with descriptions; server rule unchanged and tested
  against the model helper.
- [x] Notifications: account-bound event catalog, channel preferences, inbox
  rows/read state/deep links, recipient view and transaction dispatch; see D39.
- [x] Images & alt text: canonical `assets.image.alt` (V014), alt search,
  upload-dialog alt collection, inline blur/Enter alt editing with reserved
  status line, visibility switch, library tile grid; public sites consume
  `/image-meta` with title fallback.
- [x] Newsletter verified across an audience span: 150-address lifecycle test
  (request/confirm/pending/unsubscribed, two campaigns across queue batches,
  unique per-recipient unsubscribe links + one-click unsubscribe) plus existing
  205 batch, 500 bound and concurrency suites; all green.
- [x] `oliumbi.ch` root page refined with per-destination descriptions and
  canonical/og:url metadata.
- [x] Overview rework, hover padding & traffic fix: analytics beacons record
  real route ids again (the allowlist resolves lazily on first request instead
  of during the route-tree module cycle; verified `/` and `/latest/` end to
  end), traffic zero-fills 30 days, compares the previous period and caps the
  top-pages list at five routes plus one remainder row; the overview leads with
  four traffic stats, a fixed-height monochrome 30-day bar chart and the capped
  top pages above a compact two-column directory, with the public-site link as
  the cover's Signal primary action on a solid ink plate; hoverable list rows,
  table rows and directory links keep content on the page edge and bleed
  12–16px into the gutter so hover fills have horizontal padding while rules
  stay on the page grid.
- [x] Review fixes: notification dispatch bounds title/body before insert (long
  legal item/product names and notes no longer roll back submissions) and logs a
  rate-limited warning when no eligible recipient exists; V013 scopes
  `notification_recipient`, `account_notification` and notification inserts to
  the calling site with row-level security and revokes `oliumbi` access; Studio
  inbox queries filter visible sites in SQL before LIMIT and mark only visible
  rows read; `housekeep.sh` expires notification inbox rows after 180 days;
  date/time picker validates the time draft before applying a day; public alt
  metadata uses a 2s timeout with parallel batches; migration/docs cleanup.
- [x] Verification: `pnpm check`, `pnpm typecheck`, 213 unit tests, 104
  PostgreSQL integration tests (with local Postgres; role override documented in
  the session), Java assets tests, Studio build and Playwright/axe flows.

## Later

- [x] Add Grafana dashboards for the service, queue, edge and Postgres series as
  code once the metric names have settled on the host. Dashboards stay manual
  imports and are not backed up. (implemented 2026-11: `apps-overview` and
  `host-and-data` are provisioned from git; verify the metric names on the
  host.)

- [x] Strengthen `AccountServiceTest`: it has two tests for a nine-method
  service and mocks `PasswordService`, so `changePassword` could store a bad
  hash and still pass; create/update conflicts and `isAvailable` self-exclusion
  are untested. Use a real `PasswordService` for the password path. (resolved
  2026-11 - nine tests, real BCrypt encoder, create/update/profile conflicts and
  self-exclusion covered; `mvn test` green.)
- [x] Decide whether correcting a subscriber to their own current address should
  be a no-op. (resolved in PH-3 - a same-address correction writes nothing and
  sends nothing; Studio distinguishes unchanged, confirmation-sent and
  unsubscribed corrections.)
- [x] Connect notifications to users with site access. (resolved 2026-12, D39:
  event catalog in `@oliumbi/contracts/notifications.ts`; account-bound channel
  preferences in `studio.account_notification`; per-account inbox and read state
  in `studio.notification`; scoped recipient view + row-level security and
  site-role grants in V013; dispatch
  inside the submission transaction for Zelglihof inquiry/reservation, Uncle-T
  inquiry and Jublawoma donation commitments; profile/account switches and top-bar
  bell inbox verified in Playwright. Future events still need to be added to the
  catalog, Studio event definitions and the site service together.)
- [x] After launch by the go-live plan: show campaign delivery results per
  recipient. Agree retry rules for failed and uncertain sends, a suppression
  list for hard bounces, and provider-paced campaign sending so a large send
  cannot sit ahead of transactional mail. (2026-12: aggregate campaign delivery
  summary and failed-recipient list implemented; bounce suppression, provider
  pacing and explicit uncertain-send retry rules remain open.)
- [x] After launch by the go-live plan: allowed senders and per-site SMTP. The
  current stack authenticates as `root@oliumbi.ch` and uses it as the single
  `From`; `*_REQUESTS_EMAIL` remains Reply-To/site inbox for customer
  confirmations (team notifications are account-bound since D39) and
  `*_NEWSLETTER_EMAIL` is the newsletter identity; `List-Unsubscribe` one-click
  headers are implemented (2026-11-28). Add
  per-site/per-purpose credentials and a mail-account selector before expanding
  the sender set. Set retention rules for messages, tokens and personal data.
  (2026-12: per-message mailbox routing, separate newsletter SMTP credentials
  and the approved retention policy are implemented; notification inbox rows,
  delivery history, closed submissions and stale subscriber records age out in
  `housekeep.sh`. The broader token/personal-data policy is documented in
  housekeeping; the personal-data export remains open.)
- [x] After launch by the go-live plan: give the Zelglihof newsletter its own
  sender identity and SMTP connection (for example `newsletter@…` with its own
  mailbox password). This needs a per-message mail-account selector in
  `queue.message`/`messaging.message` or a per-site SMTP map in messaging, plus
  separate vault keys; transactional mail can stay on the shared sender.
  (2026-12, D40: all Zelglihof subscriber mail uses `newsletter@zelglihof-maegenwil.ch`
  through the `zelglihof-newsletter` mailbox; campaign test sends use it too.)
- [x] After launch by the go-live plan: move the Jublawoma registration form,
  annual calendar and privacy PDF behind the assets service. The table already
  stores a unique slug and visibility, but there is no public
  `/documents/{slug}` route, no replace-file operation and no public URL in
  Studio, so the files remain static and are replaced by a deploy. (2026-12,
  D40: stable `jublawoma.document_slot` links resolve immutable assets documents;
  the Studio Documents page manages slots and public `/dokumente/{slot}` proxies
  visible PDFs. The old static files remain in the repository as an unused
  fallback.)
- [x] After launch by the go-live plan: clarify image publication and retention
  when linked content outlives an image. (2026-12: canonical alt text, library
  search and upload-dialog alt collection exist; D40 added the usage view and
  link-aware delete guard, with `ON DELETE RESTRICT` on content references.)
- [ ] After launch: let the Zelglihof owner edit the Kulturen page images and
  content in Studio (Über uns stays as-is for now). The crops (name, body,
  season, photo, alt text, order) are hardcoded in
  `web/sites/zelglihof/src/components/crops/crop-mosaic.tsx` with image keys in
  `web/sites/zelglihof/src/model/images.ts`; the farm copy lives in the message
  catalog. Needs Studio content collections for crops, asset selection with alt
  text, ordering/season fields and public fallbacks so the page still renders
  when a field is empty. The new cattle cards on Über uns remain static until a
  later decision.
- [ ] Extend the Oliumbi root page with real personal content (portfolio/CV,
  projects, writing, contact and legal pages) when it exists; the root page in
  `design.oliumbi` and apex route are built, and the 2026-12 pass added
  per-destination descriptions and canonical metadata.
- [ ] SEO follow-up: improve Google Search Console support (metadata, sitemaps,
  indexing and reporting) later.
- [x] Translate the remaining hard-coded labels and content in Studio and the
  public sites. (resolved 2026-11-13: editor validation messages, `gelöscht`
  edge labels, audit action/entity/summary labels, message status labels and the
  Zelglihof admin inquiry email now use the catalog/German copy.)
- [x] Paraglide URL translation (`/kontakt`, `/produkte`, ...). (implemented in
  PH-9 - German public paths via `urlPatterns`, English route ids, sitemaps
  updated; `i18n-urls` test pins the mapping.) The remaining hard-coded TSX
  labels are tracked separately.
- [ ] Revisit queued newsletter cancellation and stale confirmation links as
  volume grows. Current priority is low.
- [ ] Add email verification and password recovery only if public accounts are
  introduced; Studio is excluded.
- [ ] Replace the `caddy-ratelimit` commit pin with a release tag once upstream
  tags something newer than `5625512f` (the `v0.1.0` tag predates Caddy 2.10 and
  lacks the config-reload fix).
- [x] Admin audit trail for destructive and administrative actions.
  (implemented in PH-4 - append-only `studio.audit_event` with actor, action,
  entity and site, a read-only Studio view for administrators, and the scope
  recorded in [decisions](../reference/decisions.md). Retention is part of the
  housekeeping package.)
- [ ] Explore a personal-data export (subscribers, submissions) for Studio,
  alongside the retention-rules item above; both are revDSG/GDPR hygiene.
