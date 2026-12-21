# Studio

The shared administration application at `studio.oliumbi.ch`. It is one app for
all sites so sessions survive, and it is the only place where content, media,
submissions, notifications and accounts are managed. It is not a page builder,
analytics suite, CRM or marketing tool.

## Responsibility

Give an authenticated editor exactly the site-scoped actions they are allowed to
perform: content list/edit/preview/publish/archive, media upload, alt-text and
selection, durable submission inboxes, account-bound notifications, delivery
history, and account administration for administrators.

## Inside

```text
web/sites/studio/src/
  components/        screens, domain views and the leaf UI layer
  components/ui/     every visual detail; views only arrange layout
  components/content/ per-site management views (jublawoma, unclet, zelglihof)
  hooks/             client behavior
  model/             navigation, permissions, notification events, record labels, form contracts
  routes/            one authenticated workspace route + sign-in
  server/            authenticated server functions, service clients, notification preferences
  server/content/    per-site management server functions
```

- **Design contract:** [sites/studio/DESIGN.md](../../../web/sites/studio/DESIGN.md)
  records principle alignment, navigation, common flows, stable-space reserves,
  Base UI adoption, image/alt editing, the permissions/notification model and
  known gaps. `server/audit.schema.ts` keeps the `studio.audit_event` query type
  in the application layer (the documented Drizzle exception; Flyway V006 owns
  the table).
- **Navigation** is one workspace route with search parameters
  (`site`, `area`, `section`, `mode`, `record`). Areas are `site`, `profile`,
  `notifications` and administration (`accounts`, `messages`, `audit`). The
  fixed rail groups site sections into **Inhalte**, **Angebot**, **Verein**,
  **Spenden**, **Kommunikation** and **Medien**; the top bar carries only the
  context breadcrumb and the notification bell; the account footer is fixed and
  the navigation column is the only scrolling part. The mobile drawer mirrors
  it. Record workspaces title the actual record (or “Neuer Eintrag”) with a
  back control; create lives only in the list header.
- **Permissions and roles:** identity stores permission strings; Studio owns
  the role catalog (`model/permissions.ts`): Administrator (`studio.admin`) and
  per-site Redaktion (`<site>.manage`). `mayManage` is the authoritative server
  rule; views hide unauthorized actions. The account workspace presents roles as
  named switches with descriptions and prevents self-disable/self-delete/
  self-admin-removal.
- **Notifications (account-bound):** the event catalog is
  `@oliumbi/contracts/notifications.ts` (`zelglihof.inquiry`,
  `zelglihof.reservation`, `unclet.inquiry`, `jublawoma.donation`).
  `studio.account_notification` stores explicit per-event `in_app`/`email`
  choices (absence = both on); `studio.notification` stores the per-account
  inbox row (`site`, `event`, `entity`, `entity_id`, title, body, `read_at`);
  `studio.notification_recipient` resolves enabled accounts with `studio.admin`
  or `<site>.manage` once per site; the view, `studio.account_notification` and
  `studio.notification` are scoped by row-level security so a site role sees
  only its own recipients and preferences and can insert only its own eligible
  inbox rows. `@oliumbi/notifications` resolves recipients and dispatches inside
  the public submission's transaction, bounds inbox title/body to the table
  limits (never rolling back a submission for a long legal name or note) and
  logs a rate-limited warning when no eligible recipient exists. Studio's
  `notifications.functions.ts` filters the actor's visible sites in SQL before
  the 100-row inbox limit and marks read only visible rows; profile and account
  workspace share `NotificationPreferences`, and the inbox view deep-links to
  records.
- **Campaign delivery:** queued campaigns show aggregate sent/pending/failed
  counts and the failed recipient list from the messaging service's correlation
  summary; administrators can open the Messages view filtered to that campaign.
- **Content editing:** collections are explicit capabilities (read-only,
  editable, creatable) rendered by the collection machinery; per-type
  `*-view.tsx` files keep record contracts in the owning `*-data` package.
  `ContentForm` validates with the shared Zod schema, translates issues to
  German and fills Base UI field errors; a stale save returns a conflict with a
  reserved reload slot. Lists/records define loading skeletons, empty states,
  retry errors and missing-record states; mobile tables stack rows.
- **Images, documents & alt text:** each image has canonical `alt` (assets V014, ≤ 300
  chars). The Images view searches by alt server-side and shows a tile grid with
  inline alt editing (save on blur/Enter, reserved status line), visibility
  switch and delete; upload dialogs collect file, preview, alt and visibility in
  one step; content `ImageField` shows preview, picker search, upload and an
  inline asset-alt editor; gallery entries keep their per-use alt in the existing
  `description` field (labelled Alt-Text) without a second alt editor. Public
  sites read alt via the assets service's public `/image-meta` endpoint with
  title fallback. Documents stay immutable in the library; Jublawoma's stable
  website slots (`jublawoma.document_slot`) are managed on the Documents page
  with upload-replacement or existing-document selection, and `/dokumente/{slot}`
  proxies visible PDFs. Asset deletion checks usage first and lists referencing
  records; image and document-slot foreign keys use `ON DELETE RESTRICT`.
- **Visual styling** lives only in `components/ui/`. Views use layout utilities
  only. State changes reserve their space (measured longest state): login error
  slot 7rem, form rail feedback 8.5rem, field error/status lines 1.25rem, Alert
  minimum 60px.
- **Design language:** Studio is `studio.oliumbi`, adopting `design.oliumbi`
  (design ADR 0017/0018), dark-only for now (`data-theme="dark"`, no switch or
  light branches). Base UI remains the primitive layer: Button, Form,
  Field/Fieldset, Switch, NumberField, Select, Dialog/AlertDialog, Drawer, Menu,
  Popover/calendar, Toolbar, Tooltip/Provider, Collapsible, Toggle. Native
  constraint attributes are stripped so Chromium's browser-language messages
  never leak into the German form; Base UI `Field.Root validate` owns German
  messages including cross-field password rules. Stack assessment: Base UI fits;
  no replacement needed.

## Authentication and authorization

1. The sign-in form POSTs to the dedicated route `/api/session/login` (not a
   server function), so Caddy can apply the 10-per-minute login rate limit.
2. Studio calls identity's session endpoint with the internal bearer token and
   receives a session token plus actor.
3. Studio sets an HTTP-only, `SameSite=Lax` cookie. `__Host-` and `Secure` are
   used when `STUDIO_SECURE_COOKIES=true`.
4. Every server function resolves the actor through identity and checks the
   permission: `studio.admin` for administration (accounts, delivery history,
   audit), `<site>.manage` for a site, or merely an authenticated account for
   profile/notifications.
5. Views and server functions both hide unauthorized actions, but only the
   server check is authoritative. Inbox rows and preference events are filtered
   against currently held roles, so revoking a role removes old inbox visibility.

`requireActor(site?)` is the boundary. It runs through the
`studioAuthorization`/`authenticatedAuthorization` middleware that every server
function declares — a convention enforced structurally by
`tests/studio-wiring.test.ts`. Password change and sign-out revoke the session
server-side; Studio clears the cookie only after identity confirms success.

## Flow: editing content

1. The editor opens a collection; Studio requests a page through the owning data
   package's server functions.
2. The editor updates or creates a record (and its images/alt text). Studio
   validates locally with the shared Zod schema, then sends the record's
   `updatedAt` with the save.
3. The repository update compares `updatedAt` in the same transaction. A stale
   save returns a conflict outcome; Studio reports it in the reserved feedback
   slot with a reload action instead of silently overwriting another edit.
4. A successful save returns the new record and timestamp.
5. Products and product variants retire by archiving, not deletion: the row and
   its reservation history stay, `archived_at`/`archived_by` record the action,
   and public reads hide it. Archiving is confirmed and one-way in Studio.
6. Product reservations cancel as an explicit, irreversible transition that
   restores reserved stock exactly once; a missing/unlimited variant records
   that no stock changed. Reservation history cannot be deleted.
7. Draft campaigns can be edited or deleted; once queued, a campaign is
   irreversible. The send is bounded at 500 recipients before anything is
   queued.
8. Uploads go through the assets service (20 MiB images, 50 MiB PDFs; Caddy
   allows 55 MB on the Studio host). Content-form uploads are public immediately;
   library uploads default private. The editor tracks upload readiness and
   blocks saving while an upload runs.

## Flow: notifications

1. A public form submits (Zelglihof inquiry/reservation, Uncle-T inquiry,
   Jublawoma donation commitment).
2. Inside the submission transaction, the site service calls
   `dispatchNotification`: `studio.notification_recipient` expands enabled
   accounts with site access (admin or site role) scoped to the calling site,
   `studio.account_notification` supplies channel choices (default both), inbox
   rows are inserted into `studio.notification` with title/body bounded to the
   table limits (row-level security allows only the calling site's eligible
   recipients) and one email per email-subscribed account is queued with the
   site's template and sender (`root@oliumbi.ch` via the shared `default`
   mailbox). A zero-recipient dispatch logs a rate-limited warning and accepts
   the submission. Customer confirmations (if any) still go
   to the customer with the site request mailbox as Reply-To. Zelglihof
   subscriber mail uses the separate `zelglihof-newsletter` mailbox and
   `newsletter@zelglihof-maegenwil.ch`.
3. Studio's bell polls the unread count; the Notifications view lists rows for
   sites the actor can still manage; opening marks a row read and navigates to
   the record. Profile/account settings toggle each event's inbox and email
   channels; role changes immediately change which events exist.

## Invariants

1. Authorization stays server-side. The browser never chooses its own site or
   record access.
2. Studio imports site data packages; no site imports Studio.
3. No component imports a route; navigation flows through model and context.
4. Visual styling lives in `components/ui/` only.
5. A save conflict is reported, never resolved by overwriting.
6. Account and permission changes acquire the identity lock; an administrator
   cannot disable/delete themselves or remove their own `studio.admin`
   permission.
7. State changes never move layout: every message/status region is reserved for
   its measured longest state and stays invisible while empty.
8. Notification delivery is transactional with the submission and account-bound:
   disabled accounts, accounts without the site role, and muted channels receive
   nothing; absence of a preference row defaults both channels on.

## Configuration and health

Required: identity and assets service URLs plus their internal authorization
tokens. Delivery history also needs messaging. `STUDIO_SECURE_COOKIES=true` over
HTTPS. Site public URLs, request/newsletter reply addresses, the shared
transactional `MESSAGING_SENDER_EMAIL` (`root@oliumbi.ch`) and the separate
Zelglihof newsletter mailbox credentials are per-environment settings; all
Zelglihof subscriber mail uses `newsletter@zelglihof-maegenwil.ch` through the
`zelglihof-newsletter` mailbox. `/api/session/login` is the
public sign-in path; the proxy rate limit depends on it.
Health is `GET /`; the container health check uses it. Logs go to journald in
production. Local setup is in [development/local-setup.md](../../development/local-setup.md).

## Known gaps

- Permissions remain two role tiers (administrator / per-site editor) rather
  than per-action capabilities; the role catalog and `mayManage` are the single
  place to extend.
- Notification events cover the four current submission flows; newsletter
  signups, review moderation and delivery failures are not events yet. The inbox
  keeps the latest 100 visible rows without paging.
- Mobile lists now stack cleanly, but a related collection's panel navigation
  still bypasses the unsaved-edit warning (TD-09 residual).
- Archive, cancellation and queued-campaign behavior are code complete; verify
  stock restoration and archive paths on the real host with live-shaped data.
- Gallery alt text is per gallery entry (existing description) while single
  images use canonical asset alt; asset usage and link-aware deletion are
  implemented for images and document slots.
- Newsletter delivery is tested for 150+ account lifecycles and queue state;
  real SMTP pacing, bounce suppression and explicit retry rules for uncertain
  sends remain later work.
