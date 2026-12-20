# Studio design & workflow contract

This document records how **studio.oliumbi** applies `design.oliumbi` (design
ADR 0017 and 0018), how the application is organised, and how its common flows
behave. It is the working reference for Studio changes: when a view or flow
disagrees with this page, fix the disagreement in the same change.

## 1. Design adoption by principle

Studio is deliberately **dark-only** (fixed `data-theme="dark"`, no switch, no
light branches) and base-layer-first: space, weight and hairline rules carry
the structure; raised surfaces exist only for overlays and standalone pieces.

| Principle / foundation | How Studio applies it |
| --- | --- |
| **Essence first** | The record is the page. The rail carries grouped navigation, the top bar carries only context (kicker / title) and the account inbox bell, and every workspace opens on the actual task. |
| **Three roots, derived color** | `styles.css` defines only `--ink`, `--paper`, `--signal` and derives every semantic color as an OKLCH formula, mapped into Tailwind v4 with `@theme inline`. No raw hex or palette token exists outside the roots. |
| **One Signal element per view** | `primary` buttons use Signal (`--accent`, `--accent-fg`). Save/Create is the Signal action in editors and dialogs; upload in the media library is the Signal action of that view; the sign-in submit owns Signal on login. Navigation active state, switches, unread dots, counts and role switches are neutral inversion, never Signal. |
| **Monochrome first** | Status hues appear only on real outcomes with geometric glyph + mono label + text (`Alert`: square error, circle success; `Badge`). Status colors are never decorative and never color alone. |
| **Typography** | Interface voice: Geist + Geist Mono. Labels are mono uppercase, tracked, `--text-xs`/`--text-2xs`, ≤ 3 words. Body copy is 16px with `--leading-body` and capped at `--layout-measure` (38rem), never `ch`. Headings use tight display/heading tracking; serif stays out of product chrome. |
| **Grid & space** | The shell uses a fixed 16rem rail (desktop) and a fluid content column capped at 90rem. Forms are one field column plus a sticky action rail; lists and tables sit on the base canvas with hairline rows rather than cards. Spacing is on the 4px rhythm with a major section rhythm of 1.5rem/2rem inside workspaces. |
| **Shape & depth** | `--radius-none` for callouts, structural rows, markers and status blocks; `--radius-sm` (4px) for controls; `--radius-md` (8px) for standalone tiles, menus, dialogs and upload panels. No shadows, no glow, no glass; overlays lift with `--surface-raised`, `--line-strong` and `--scrim`. |
| **Motion** | Tokens only (90/140/220/320/480ms), `--ease-out`. Content is visible at frame 0; no load or route animations. Hover/press are instant color/inversion steps with `translateY(1px)` and `--opacity-active`; overlays enter with the documented **Block reveal** (`overlay-reveal`), callouts with **Wipe reveal** (`status-reveal`). Reduced motion makes all motion instant. |
| **Controls & boundaries** | Every control is at least 44px (`min-h-11` / `size-11`), boundaries use opaque `--line-control` (≥ 3:1 on all surfaces), icon-only buttons carry `aria-label` + Base UI tooltip, focus-visible uses a 2px outline offset 2px. Disabled Signal buttons demote to readable neutral state (`--surface`, `--line-control`, `--fg-muted`, full opacity). |
| **Atmosphere** | One Signal-built field, static, only at threshold moments: the login scenery panel and the contained site-overview cover. Content over it is a short display statement and solid ink chips; controls sit on solid `--bg` panels, never on the field. |
| **Voice & language** | Chrome is German throughout (`<html lang="de">`; the copy is Swiss German, sentence case, no exclamation marks). Labels are mono tokens, explanations are sentences. Errors say what happened and what to do next; loading is present participle + ellipsis; buttons are verb + object. |
| **Images** | Images are the content; thumbnails are contained in an aspect frame with `--line` hairline. The canonical alt text is visible and editable wherever an image is uploaded, picked or listed. |

## 2. Information architecture & navigation

Studio is one authenticated workspace (search-parameter routing) with three
areas: **site**, **account** (`profile`, `notifications`) and **administration**
(administrators only).

- **Rail (left, fixed):**
  - Header: the `studio.oliumbi` lockup (returns to the current site overview).
  - Site switcher: only sites the account can manage (or all for administrators),
    with domain and monogram.
  - Site navigation, grouped by workflow priority and labelled with one of six
    groups:
    - **Inhalte** — content collections for that site.
    - **Angebot** — products, variants, reservations (Zelglihof).
    - **Verein** — members (Jublawoma).
    - **Spenden** — donation campaigns, commitments (Jublawoma).
    - **Kommunikation** — inquiries, subscribers, campaigns.
    - **Medien** — images and documents.
    - Groups that have no sections for a site are omitted; the overview is the
      standalone first row.
  - Administration (administrators only): Konten, Versandverlauf, Audit-Protokoll.
  - Fixed account footer: profile link (shows the account name) and sign-out;
    the navigation column is the only scrolling part of the rail.
- **Top bar (right, fixed):** a single 64px context row with a breadcrumb
  (`site / section`, `Konto / page`, `System / page`) and the notification bell
  (unread count badge; opens the inbox). No page actions live in the global
  header.
- **Mobile (< 75rem):** the rail collapses into a drawer with the same grouped
  navigation, filter-free and full-height; the top bar keeps the menu trigger,
  context and bell. At ≤ 22rem the wordmark gives way to the mark.
- **Site overview:** one contained static atmosphere cover (domain chip, site
  monogram, display title), one description line with the public-site link, a
  numbered directory grouped by the same six groups, and the traffic summary.
  The overview is the single index of a site; no second navigation list exists.
- **Record workspaces:** opening or creating a record replaces the list inside
  the same section route with a `RecordHeader` — a visible back control, the
  collection kicker, the actual record label/title (or “Neuer Eintrag”), and an
  optional aside (status, public-site state). The create action lives only in
  the list header; record actions live in the form rail. Lists remain reachable
  through Back and the section navigation.
- **Administration vs site scope:** account administration, delivery history
  and audit are cross-site and administrator-only; every other screen is scoped
  to the selected site and enforced server-side (`mayManage`).

## 3. Common flows & actions

### Sign-in

Atmosphere scenery beside a solid form panel. The title and description explain
what the workspace is and that access is assigned by administration. Username
and password fields use German Base UI validation (no browser-language native
messages), the submit button reads “Anmeldung läuft …” while pending and
disables, and failures surface in a reserved error callout below the button.
The form height is identical before and after the longest failure message at
320/390/1440px (measured 100.4px callout inside a 112px/7rem slot).

### Browse & manage a collection

Every collection list has one flow: search (page lists only; scoped/related
collections omit search), count-free hairline rows with the primary column,
image thumbnail when applicable, workflow fields and row affordances, plus a
load-more button for paginated reads. The list header holds the single “Erstellen”
Signal action when the collection is creatable. Loading uses a fixed
structure-preserving skeleton (`LoadingState`), empty states say what is
missing and how to start (`EmptyState`), errors say what happened and offer
“Erneut versuchen”, and a missing/deleted record detail shows a back-to-list
empty state. On narrow screens table rows stack so nothing overflows at 320px.

### Edit / create a record

1. `ContentForm` validates against the shared Zod schema, translates issues to
   German (`studioValidationMessage`) and distributes field errors into Base UI
   field slots via `Form errors`.
2. The sticky action rail holds the Signal action (Erstellen / Speichern),
   Abbrechen, a reserved feedback slot, then optional side actions and the
   danger action. The feedback slot is always 8.5rem tall so the longest state
   (conflict + Reload) never moves the primary button.
3. Dirty navigation is guarded by both an in-app confirmation and
   `beforeunload`; the dialog is an AlertDialog with Cancel (secondary) and
   “Änderungen verwerfen” (danger), never Signal.
4. A successful save returns the record and timestamp, remounts the editor with
   saved values and shows “Änderungen gespeichert.”; a stale `updatedAt`
   returns a conflict outcome and offers reload instead of overwriting.
5. Workflow-specific side actions stay in the rail: publish/view on site,
   archive (confirmed, one-way, danger), reservation cancellation, campaign
   send/test, subscriber correction and unsubscribe. Destructive actions never
   use Signal and always confirm with consequence copy.

### Image & alt-text management

Studio treats editing content and its images as the main job:

- **Canonical alt text on the image asset.** V014 adds `assets.image.alt`
  (≤ 300 chars, default empty). One description travels with the image across
  content fields and the library. Public sites read `/image-meta?ids=…` (public
  endpoint returning visible image ids + alt only) in one bounded batch per
  page and fall back to the record title when an image has no alt yet.
- **Library (`Medien → Bilder`).** Page header with the one “Bild hochladen”
  Signal action; alt-text search (server-side, debounced); responsive grid of
  image tiles. Each tile has the preview, an inline alt-text field that saves
  on blur or Enter with a reserved status line (“Alt-Text gespeichert.”,
  “Alt-Text fehlt.” or the error), a public-visibility switch
  (`Öffentlich sichtbar`), a quiet public/private caption and a danger delete
  action. The status line never shifts the grid row.
- **Upload dialog.** Pick a JPEG/PNG, see a local preview, write the alt text in
  the same step and choose visibility (library default private; uploads from a
  content form are public immediately with a hint). The alt text is sent in the
  upload request, so no image lands in the library without the chance to
  describe it. Alt text is never required: empty means decorative.
- **Content forms.** `ImageField` shows the current preview, “Bild ändern” /
  “Bild auswählen” (library picker), “Neues Bild hochladen”, an inline alt-text
  editor for the chosen asset (saves on blur/Enter, updates every list via cache
  invalidation) and the hint that content uploads are public. The picker
  dialog searches by alt text server-side, shows each image’s alt text (or
  “Alt-Text fehlt”), supports infinite scroll plus a keyboard button, and
  offers “Keine Auswahl” for nullable fields. `/image-meta` failure degrades to
  title fallback rather than breaking a public page.
- **Gallery images** (`article_image`, `story_image`, `showcase_image`) keep
  their per-entry alt text in the existing `description` field (labelled
  “Alt-Text” in Studio); those records hide the canonical asset alt editor so
  there is only one alt field per usage. Their public renderers already use
  that description as alt and do not print it as a caption.

### Newsletter (Zelglihof)

Subscribers are read-only records with a separate change-email panel (email
correction with conflict/unchanged/sent states) and unsubscribe/re-send
confirmation actions. Campaigns are editable drafts with Markdown body/preview;
Send is a secondary action that opens a confirmation reading the saved draft
version (stale draft refuses without queueing) and Test sends the saved draft
once to the signed-in account address. Once queued, a campaign is read-only and
not deletable.

The newsletter workflow is verified for an audience span, not only single
records:

- `web/tests/integration/newsletter-audience.test.ts` drives **150 addresses**
  through request → confirmation → pending/active/unsubscribed states → two
  campaigns (crossing the 100-recipient batch cursor) → per-recipient
  unsubscribe tokens and one-click unsubscription from delivered mail. It
  proves each active address gets exactly one mail per campaign with its own
  `List-Unsubscribe` URL and that pending, unsubscribed and departed addresses
  receive nothing.
- Existing suites cover the 205-recipient batch cursor, the exact 500-recipient
  boundary and refusal above it, pending/active/unsubscribed filtering,
  concurrent send locking, confirmation expiry/replay and address correction
  conflicts. Remaining gaps are listed in §8.

### Accounts, roles & notification preferences

**Roles.** Identity stores permission strings; Studio owns the role catalog in
`src/model/permissions.ts` and presents each permission as a named role with
what it grants:

- **Administrator** (`studio.admin`) — manages all sites, accounts, delivery
  history, audit and every notification.
- **Redaktion \<site\>** (`<site>.manage`) — manages content, media, inquiries,
  reservations, newsletter and traffic for that one site.

The account workspace shows details + active switch, role switches (optimistic
with rollback on failure and server error feedback), notification preferences for
every event granted by those roles, password reset, and the delete danger zone.
Administrators cannot disable/delete themselves or remove their own
administrator role; revoked roles stop both inbox visibility and email delivery.

**Notifications are account-bound.** `@oliumbi/contracts/notifications.ts`
defines the event catalog (`zelglihof.inquiry`, `zelglihof.reservation`,
`unclet.inquiry`, `jublawoma.donation`). `studio.account_notification` stores
explicit per-event channel choices (`in_app`, `email`); absence means both
channels on. `studio.notification` is the per-account inbox row (site, event,
entity, entity_id, title, body, created_at, read_at). The
`studio.notification_recipient` view resolves enabled accounts with
`studio.admin` or `<event site>.manage` — one row per account/site — and runs
with owner rights so site services can read recipients without access to
`identity.account`.

Each public submission service resolves recipients and dispatches inside the
same transaction as the submission:

- Zelglihof inquiry/reservation, Uncle-T inquiry and Jublawoma donation
  commitment insert inbox rows for recipients with the inbox channel enabled and
  queue one email per recipient with the email channel enabled; customer
  confirmations (where they exist) still go to the customer address with the
  site inbox as Reply-To. The old fixed `*_REQUESTS_EMAIL` mailbox is no longer
  the team notification recipient.
- `ZELGLIHOF_NOTIFICATION_*`, `UNCLET_NOTIFICATION_*` and
  `JUBLAWOMA_NOTIFICATION_*` copy lives in the message catalog and email
  templates; each site keeps its own sender (`MESSAGING_SENDER_EMAIL`, now also
  rendered for Jublawoma's environment).

**Profile → Benachrichtigungen** lets the signed-in account (or an
administrator editing another account) toggle “Im Studio” and “Per E-Mail” per
available event. Toggles update optimistically, save via an upsert and roll back
on failure; a reserved Alert line announces success or error. Changing roles
invalidates the preferences query so events appear/disappear immediately.

**Inbox.** The bell in the top bar polls every 60s, on window focus and after
actions, shows a neutral unread count and opens `area=notifications`. The inbox
lists the account’s notifications for sites it can still manage; opening a row
marks it read and deep-links to the record (`zelglihof.inquiry`,
`zelglihof.product_reservation`, `unclet.inquiry`,
`jublawoma.donation_commitment`). “Alle als gelesen markieren” marks the
account’s unread rows read. Everything has loading/empty/error/retry states and
focus returns to the content area on route change.

## 4. Stable-space contract

**Content never shifts over time.** This is a contract, not a best effort:

| Surface | Reserved space | Longest state verified |
| --- | --- | --- |
| Login failure | Explicit `min-h-[7rem]` (112px) slot around the error Alert | Error copy wraps to 100.4px at 320/390/1440; inputs, heading, submit and form height have 0px movement. |
| Form fields | `.field-error` slot in `FieldMessage` (`min-h-5` = 20px) always present; `InlineFeedback` line (`min-h-5`) reserved for status | Inline alt-text save status, password policy, required/email bounds. |
| Form-level Alerts | `Alert` reserves `min-h-15` (60px) even while empty; callers with wrapped/action feedback add a measured slot (content rail 8.5rem, login 7rem) | Error + retry, save confirmation, conflict + reload. |
| Focused records | Loading/error/missing workspace states replace only the body below the `RecordHeader`; the header geometry stays fixed | Record load, retry, missing record. |
| Lists | `LoadingState` uses fixed-height skeleton rows; search/filter and empty/error feedback reserve their region | Search results/no results, refetch errors. |
| Switches & inline status | Switch tracks/thumb keep fixed 44px footprint and only transform the thumb; status lines keep their height while empty | Notification preference toggles, visibility switches, alt-text status. |

Practical rules: measure the region in its default, invalid and longest-content
states at 320, 390 and 1440px; if anything moves, either reserve more or shorten
the state. Reserved space is invisible while empty — no empty bordered boxes or
permanent “No errors.” placeholders. Reduced motion removes the small reveal
animations without changing layout.

## 5. Base UI adoption & stack fit

Studio keeps **Base UI** (`@base-ui/react` 1.9) as the primitive layer and adds
only leaf wrappers in `components/ui/`. Current inventory:

| Primitive | Where it is used |
| --- | --- |
| `Button` | `Button`, `IconButton` (with tooltip) |
| `Form` | All workspace forms (validation integration, pending state) |
| `Field`, `Fieldset` | `FieldRoot`/`FieldLabel`/`FieldControl`/`Field.Error`, `TextField`, `FormFields`; German validation via `createFieldValidate` and cross-field `validate` (password policy/matching) |
| `Input`/file | `FieldControl`, `FieldInput`, `FileInput`, upload dialogs |
| `Switch` | Binary content settings (`ToggleField`), account active, role grants, notification channels, image/document visibility |
| `NumberField` | `NumberField` leaf with 44px minus/plus steppers and nullable support |
| `Checkbox` | Leaf retained for future multi-select lists (no current screen uses single-checkbox semantics; roles/settings are switches) |
| `Select` | `SelectRoot`/`SelectTrigger`/`SelectValue`/`SelectPanel`/`SelectItem` (status fields) |
| `Dialog`, `AlertDialog` | Image picker, upload dialogs, destructive/delete/discard confirmations |
| `Drawer` | Mobile navigation |
| `Menu` + RadioGroup/RadioItem | Site switcher, account/record menus |
| `Popover` + calendar | Date/time field |
| `Toolbar` | Markdown editor toolbar (roving focus, `preserveFocus`, 44px buttons) |
| `Tooltip` + Provider | Icon buttons, Markdown toolbar commands, notification bell |
| `Collapsible` | Markdown syntax help |
| `Toggle` | Filter chips (`FilterChip`) |

**Stack assessment.** Base UI fits Studio and remains the interaction primitive
layer; no stack replacement is needed. The only friction encountered was
browser-native constraint validation: Chromium renders `validationMessage` in
the browser UI language, which mixed English into the German chrome and made
messages depend on the user's browser. That was solved at the leaf layer by
stripping native constraint attributes and validating through Base UI's
`Field.Root validate` with German messages (including cross-field rules such as
password confirmation). Tooltip triggers composing Base UI Button/Toolbar
buttons required a small render-prop wrapper because the trigger state types
differ (`TooltipTriggerState` vs `ButtonState`); it is local to the leaves and
does not motivate changing primitives.

## 6. Design pass checks & evidence

- TypeScript: `pnpm typecheck` passes all packages/sites/tests.
- Unit tests: 208 passing (including role catalog, notification event mapping,
  password validation, image alt fallback/batch/failure handling, navigation
  deep links).
- Integration tests (PostgreSQL): 98 passing, including 4 notification suites
  (recipient expansion, channel preferences, dispatch, production grants), the
  150-subscriber newsletter audience lifecycle and updated inquiry/reservation/
  donation notification assertions.
- Java assets tests: `mvn -pl assets -am test` green (alt update, search,
  public metadata deduplication, authorization endpoint coverage).
- Playwright (headless Chromium, local stack with PostgreSQL + identity +
  assets + Studio): login copy and 0px layout shift at 320/390/1440; axe
  WCAG 2.0/2.1/2.2 A/AA **0 violations** on login, site overview, images
  library, profile and notifications; image upload with alt → inline alt edit →
  visibility toggle → server search/no-results → content form picker → inline
  alt editor → discard guard; notification inbox badge → open → deep link to
  inquiry detail → read_at persisted; account create with German required and
  password-policy validation → role grant → notification events appear → delete;
  0px horizontal overflow at 320/390/768/1440.

## 7. `oliumbi.ch` root page

The root site is the English family front door in the same language (design ADR
0017/0018): dark default with a persisted light switch, Geist + Geist Mono +
Newsreader, one contained atmosphere cover, editorial root statement and facts,
and a numbered destination index now carrying a short description for each
destination (Jublawoma, Uncle T, Zelglihof Mägenwil, Studio, design.oliumbi,
GitHub). The index rows use the module-index idiom (number, display title,
description, mono domain, arrow; instant full-row inversion; external new-tab
hint). Root metadata includes canonical and `og:url` for `https://oliumbi.ch/`.

## 8. Known gaps & next changes

- **Permissions** are still two role tiers (administrator and per-site editor),
  not per-action capabilities (publish vs media vs private inboxes). The role
  catalog and server check are the single place to extend if a site owner needs
  narrower roles; notification events already scope by site role.
- **Notification events** cover the four current public submission flows.
  Newsletter signups, review moderation and message delivery failures are not
  events yet; adding one means extending the contract catalog, Studio event
  definitions and the site service dispatch together.
- **Inbox** keeps the latest 100 visible rows per account without paging; older
  rows remain in the database until notification retention is defined.
- **Gallery alt text** lives per gallery entry, while single-image fields use
  the canonical asset alt. There is no usage view showing where an asset is
  referenced and no link-aware delete guard; deletion still removes metadata and
  leaves file cleanup to the assets service.
- **Newsletter delivery** is tested through queued mail and database state for
  150+ users; real SMTP fan-out pacing, bounce suppression and per-recipient
  delivery status remain later work (open work). Local Mailpit was not running
  during this pass.
- **Oliumbi.ch** remains a one-page root index; real personal content
  (portfolio/CV/projects/legal pages) is later work.
