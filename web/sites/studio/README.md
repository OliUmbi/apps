# studio.oliumbi

The shared content and account administration app at `studio.oliumbi.ch`. It is
the only site that authenticates users and can reach every site's data package.
It uses `@oliumbi/identity` for sessions and accounts, `@oliumbi/assets` for
uploads, `@oliumbi/messaging` for delivery history and
`@oliumbi/notifications` for the account inbox and notification dispatch. Shared
setup, environment and verification are in [web/README.md](../../README.md).

The full design and workflow contract lives in [DESIGN.md](DESIGN.md): principle
alignment, grouped navigation, common flows, the stable-space contract, the
permissions/notification model, image and alt-text editing, Base UI adoption and
the stack assessment, and known gaps.

## Design

Studio adopts `design.oliumbi` as **studio.oliumbi** (design ADR 0017 and 0018):

- `src/styles.css` holds the three color roots and the dark semantic tokens as
  OKLCH formulas, mapped into Tailwind v4 through `@theme inline`. Raw hex lives
  only in the roots.
- Base UI stays the interaction primitive layer (Button, Form, Field/Fieldset,
  Switch, NumberField, Select, Dialog/AlertDialog, Drawer, Menu, Popover,
  Toolbar, Tooltip, Collapsible, Toggle); every visual detail lives in
  `src/components/ui/` (see [its README](src/components/ui/README.md)). Views
  arrange layout only.
- The product is deliberately **dark-only** for now: fixed
  `data-theme="dark"`, no theme switch and no light branches. Adding light mode
  later is a deliberate token-block change, not a per-component patch.
- Controls are 44px with 4px corners (dense picker cells 36px inside their
  overlay); standalone cards use `--surface-raised` while every floating
  overlay (dialogs, menus, selects, popovers, tooltips) uses the darker
  `--surface-overlay`, 8px corners, a strong hairline and no shadows. Signal (`--accent`) marks the single primary action
  per view; the sidebar active item, switches and unread counts use neutral
  emphasis.
- Layout seams come from shared leaves, not per-view styling: the top bar and
  `main` share one max width and gutter; `PageStack` owns the 24px page rhythm;
  rows and tables align to the page edge with 16px gutters and hover surfaces
  bleed into the page gutter for breathing room; paired `Panel`s use
  subgrid so headers and bodies share rows; switches show a compact 36×20 track
  inside a 44×44 target; modals share one `px-6` header/body/footer grid and
  `sm`–`xl` size scale; menus and selects match their trigger width and edge;
  record editors pair the field column with a hairline-separated sticky action
  rail; date + time is one compact picker; uploads use a drag-and-drop surface
  with a fixed preview frame; search fields omit the error slot. The full
  contract is the layout system in [DESIGN.md](DESIGN.md).
- The login scenery and the per-site overview cover use the one Signal-built
  atmosphere field (pools, blur, grain, optional 25% grid). Content on the field
  is a short display statement and ink chips only.
- The mark is the generated `studio.oliumbi` notation
  (`sqr 1,1-2` · `tri 1-2,3-4 !br` · `sqr 3-4,1` · `sqr 3,2`); the favicon is
  its standalone light-canvas SVG. The UI lockup is mark + `studio.oliumbi` in
  the sans + mono pairing.

## Navigation and work areas

One fixed rail: the `studio.oliumbi` lockup, the site switcher (only manageable
sites), the current site's sections grouped as **Inhalte**, **Angebot**,
**Verein**, **Spenden**, **Kommunikation** and **Medien**, and the administration
group for administrators (Konten, Versandverlauf, Audit-Protokoll); the active
row scrolls into view. The top bar carries the interactive breadcrumb trail
(site → section → record, with clickable ancestors and the current item marked
`aria-current`; phones show only the current item), the notification bell,
the account button (profile) and the sign-out icon. Record headers place the
destination-named back control on the kicker row (“Zurück zu «Aktuelles»”) and
contribute the record label to the breadcrumb. The site overview opens with a
contained atmosphere cover, then the traffic dashboard (four stats, a fixed
30-day bar chart and a capped top-pages list), followed by a compact two-column
directory grouped by workflow; lists and forms sit on the base canvas with
hairline rules instead of boxed cards. Opening a record replaces the list with a
record header (back control + actual record title); creating lives only in the
list header.

## Content, images and alt text

Editing content is the main job, and images are treated as first-class: every
asset carries one canonical alt text (`assets.image.alt`, ≤ 300 characters,
migration V014). The Images view searches by alt text server-side and shows a
responsive grid of tiles with inline alt editing (save on blur/Enter with a
reserved status line), visibility switch, public/private caption and delete.
The upload dialog collects file, local preview, alt text and visibility in one
step; uploads from a content form are public immediately, library uploads start
private. Content image fields show the preview, picker/search, upload action and
an inline editor for the selected asset's alt text; gallery records keep their
own per-usable alt in the existing `description` field.

Public sites fetch alt metadata in bounded batches from the assets service's
public `/image-meta` endpoint and fall back to the record title only when an
image has no alt text yet.

## Permissions and notifications

- **Roles** (`src/model/permissions.ts`): **Administrator** (`studio.admin`)
  covers every site plus accounts, delivery history and audit; **Redaktion
  \<site\>** (`<site>.manage`) covers one site's content, media, submissions,
  newsletter and traffic. The account workspace presents them as named role
  switches with descriptions; server functions remain authoritative through
  `mayManage`.
- **Notifications are account-bound.** Events (`zelglihof.inquiry`,
  `zelglihof.reservation`, `unclet.inquiry`, `jublawoma.donation`) resolve in the
  submission's own transaction to enabled accounts with access to that site
  (one row per account/site via `studio.notification_recipient`). Each account
  chooses “Im Studio” and “Per E-Mail” per event in **Profil →
  Benachrichtigungen** (an administrator may set them while editing an account);
  absent preference rows default to both channels on. Inbox rows live in
  `studio.notification`; the top-bar bell shows unread count, the notifications
  view lists rows for still-permitted sites, marks a row read when opened and
  deep-links to the record. Customer confirmations still reply to the site inbox
  (`*_REQUESTS_EMAIL`), but fixed site mailboxes are no longer the team
  notification recipient.

## Run it

From `web/`:

```powershell
pnpm install
pnpm dev:studio
```

Open <http://localhost:8000>. Studio needs the identity and assets services, and
delivery history needs messaging; set their URLs and
`*_INTERNAL_AUTHORIZATION_TOKEN` values in the root `.env`. Access is granted by
`studio.admin` or a site's `<site>.manage` permission; no default administrator
is seeded. `STUDIO_SECURE_COOKIES=true` is set by the production unit.

A production build is:

```powershell
pnpm --filter studio build
pnpm --filter studio start
```

Smoke check: sign in, open one site's overview, open one content list and one
image, upload/edit an image's alt text, open the notifications inbox, toggle a
notification or role setting, and sign out.

## Markdown content

The long-form body fields for Zelglihof articles and products, Unclet showcases
and Jublawoma stories use `MarkdownField`: a Base UI Toolbar (one tab stop,
arrow keys, 44px commands, `preserveFocus`, tooltip per icon), live preview
using the same renderer as the public sites, and a Base UI Collapsible syntax
help panel.

The dialect has exactly one form per style: `*bold*`, `_italic_`, backtick
code, `[label](href)`, `##`/`###`, `-` lists, `>` quotes and `---`. HTML,
images, tables, ordered lists and doubled markers are not supported. The full
contract is in [simple markdown](../../../documentation/reference/simple-markdown.md).

Titles, teaser descriptions, promotion copy, review quotes, event short copy
and campaign emails stay plain text. If the public page does not render a field
with `SimpleMarkdown`, do not add markdown tools for it.
