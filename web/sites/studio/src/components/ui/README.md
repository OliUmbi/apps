# `ui/` — the leaf layer

Every visual detail in Studio lives in this folder. Nothing else.

Studio adopts `design.oliumbi` (ADR 0017 in the design repository) as
**studio.oliumbi**: Base UI stays the interaction primitive layer, Tailwind v4
maps the dark semantic tokens through `@theme inline`, and these leaves carry
the `design.oliumbi` look. The product is deliberately dark-only for now —
fixed `data-theme="dark"`, no theme switch and no light branches.

## The rule

**Visual styling belongs here and only here.** A view may use layout and
spacing utilities (`grid`, `flex`, `gap-*`, `p-*`, `w-*`, `max-w-*`,
`col-span-*`) to describe how a screen is arranged, but never colour, border,
radius, shadow or typography. If a view needs one of those, a leaf is missing
and should be added here.

This is what makes the app readable top-down like a book:

| Level   | Where                       | Answers                             |
| ------- | --------------------------- | ----------------------------------- |
| Screen  | `src/components/*-view.tsx` | What is on this page, in what order |
| Section | `src/components/<domain>/`  | How a feature is arranged and wired |
| Leaf    | `src/components/ui/`        | Exactly what it looks like          |

Start at a view to find _where_ something is, drop into `ui/` to change _how_
it looks. The leaves are flat on purpose: there is no nesting to learn.

## Vocabulary

| Element                 | Purpose                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text.tsx`              | The type scale: `Title`, `Kicker`, `Meta` (dense mono metadata), `Body`.                                                                                                                                                                                                                                          |
| `field.tsx`             | Label, control and message slot. `controlClass` is the shared control shape.                                                                                                                                                                                                                                      |
| `text-field.tsx`        | Single and multi-line text entry.                                                                                                                                                                                                                                                                                 |
| `date-field.tsx`        | One date / date + time control: trigger shows the value; the compact popover holds the 36px calendar grid plus an integrated time row (`Uhrzeit`, `Fertig`) and nullable clear action; the time row and footer actions stay 44px.                                                                                 |
| `checkbox.tsx`          | Checkbox leaf kept for multi-select lists; current binary settings/roles use `SwitchField`.                                                                                                                                                                                                                       |
| `switch.tsx`            | Binary setting switch (`SwitchField`): compact 36×20 track / 14px thumb inside a 44×44 target; `compact` puts the channel label beside the switch.                                                                                                                                                                |
| `number-field.tsx`      | Base UI NumberField with 44px steppers and null for unlimited values.                                                                                                                                                                                                                                             |
| `toolbar.tsx`           | Base UI Toolbar + tooltip icon commands (Markdown editor).                                                                                                                                                                                                                                                        |
| `tooltip.tsx`           | Shared Tooltip provider and `--surface-overlay` surface for icon-only controls.                                                                                                                                                                                                                                   |
| `disclosure.tsx`        | Quiet Base UI Collapsible for secondary help text.                                                                                                                                                                                                                                                                |
| `select.tsx`            | Dropdown with selection; popup matches trigger width, opens below the trigger (`alignItemWithTrigger={false}`) and aligns to its left edge.                                                                                                                                                                       |
| `popover.tsx`           | Anchored panel with 16px padding; `calendar.tsx` / `calendar.css` are the dense 36px date grid that sits inside it.                                                                                                                                                                                               |
| `calendar.css`          | Scoped Day Picker styles for the dense 36px calendar grid: weekday row, selected/today states, muted outside days and nav buttons.                                                                                                                                                                                |
| `upload-field.tsx`      | The only upload surface: click, keyboard and drag-and-drop; fixed 4:3 image preview frame or compact file row, file name + size, replace hint and separate remove control.                                                                                                                                        |
| `button.tsx`            | `Button` and `IconButton`: Signal primary, Default secondary, Ghost, Link, Danger.                                                                                                                                                                                                                                |
| `filter-chip.tsx`       | Filter toggle: `selected` plus `tone` (`danger` marks the failure filter).                                                                                                                                                                                                                                        |
| `alert.tsx`             | Status callout with reserved 60px slot: 2px rule, subtle tint, glyph, mono label and sentence.                                                                                                                                                                                                                    |
| `panel.tsx`             | Base-layer section: strong top rule, hairline header (title/description flush left, icon at the trailing edge), body 20px below; `subgrid` aligns paired panels row for row; `headingAs` nests an `h3` under a dashboard section.                                                                                 |
| `form.tsx`              | Record editor grid: field column + 17rem sticky action rail separated by a hairline and 32px gutter on `xl`; stacks under fields below `xl`.                                                                                                                                                                      |
| `form-footer.tsx`       | The divider row that closes a form and holds its buttons.                                                                                                                                                                                                                                                         |
| `record-fields.tsx`     | Read-only detail: `RecordFields`, `RecordField`.                                                                                                                                                                                                                                                                  |
| `overlay.ts`            | Shared overlay geometry: `--surface-overlay` surface, 6px trigger offset, modal sizes `sm`–`xl`; menus and selects match trigger width and edge, dense picker popovers stay compact at the leading edge.                                                                                                          |
| `dialog.tsx`            | One modal system: `ConfirmDialog` (AlertDialog, `sm`) and `DialogRoot`/`DialogPanel` (sizes `md`/`lg`/`xl`) with identical `px-6 py-5` header/body and `px-6 py-4` footer edges.                                                                                                                                  |
| `image-choice.tsx`      | One thumbnail in a picker grid with its alt text (or missing marker) and selected state.                                                                                                                                                                                                                          |
| `asset-frame.tsx`       | Aspect-locked image frame for the media library tiles.                                                                                                                                                                                                                                                            |
| `action-tile.tsx`       | Dashed secondary tile action beside a picker trigger (for example upload).                                                                                                                                                                                                                                        |
| `inline-feedback.tsx`   | Reserved status/error line with square/circle glyph only when text exists: `line` 20px, `block` 32px (two lines), `tall` 48px (three lines).                                                                                                                                                                      |
| `badge.tsx`             | Quiet mono metadata marker; a status hue appears only with its geometric glyph.                                                                                                                                                                                                                                   |
| `list.tsx`              | Base-layer list chrome: `ListShell`, `ListRow`, `StaticListRow`, `ListMeta`, `Avatar`. Rows align to the page edge and bleed 12px (16px from `md`) into the gutter for hover padding; `layout="columns"` fixes the leading cell to 10rem; small screens put leading + meta in a top row and content below.        |
| `table.tsx`             | Shared table geometry: `tableFrameClass`, `tableScrollClass` (16px gutter bleed), `tableClass`, `tableRowClass`, head/cell classes (page-edge alignment, 16px right gutters, last column flush) and numeric style; `table.css` extends a hovered row's surface 16px into the gutter while rules stay on the grid. |
| `table.css`             | Hover surface for `tableRowClass`: row fill plus 16px gutter bleed via first/last cell pseudo-elements, rules untouched.                                                                                                                                                                                          |
| `stat.tsx`              | Base-layer metric strip (`StatStrip`, `Stat`): mono label, large tabular value and reserved detail line; four columns from `md` up.                                                                                                                                                                               |
| `bar-chart.tsx`         | Fixed-height monochrome daily bar chart with the peak day in the strong ink step and start/middle/end date labels.                                                                                                                                                                                                |
| `ranked-list.tsx`       | Capped ranking list: mono rank, label with optional route path, proportional bar and tabular value; a muted bucket row holds the remainder.                                                                                                                                                                       |
| `attempt-row.tsx`       | Delivery timeline row: mono index, outcome line, error `pre`.                                                                                                                                                                                                                                                     |
| `nav.tsx`               | Navigation: `Nav`, `NavSection`, `NavItem` with neutral active marker.                                                                                                                                                                                                                                            |
| `sidebar.tsx`           | `Sidebar`, `SidebarHeader`.                                                                                                                                                                                                                                                                                       |
| `drawer.tsx`            | Off-canvas navigation for small screens.                                                                                                                                                                                                                                                                          |
| `top-bar.tsx`           | Workspace context bar: interactive breadcrumb trail (full trail from sm up, current item only on phones) plus trailing actions (bell, account button, sign-out icon).                                                                                                                                             |
| `account-controls.tsx`  | Top-bar direct account controls: account button (monogram + name, opens profile) and sign-out icon button (tooltip, pending label).                                                                                                                                                                               |
| `breadcrumb.tsx`        | `RecordBreadcrumbContext` + `useRecordBreadcrumb`: lets `RecordHeader` contribute the current record label to the top-bar trail.                                                                                                                                                                                  |
| `notification-bell.tsx` | Top-bar inbox trigger with neutral unread count badge.                                                                                                                                                                                                                                                            |
| `notification-row.tsx`  | Inbox row: unread square marker, title/body, site and timestamp trailing meta.                                                                                                                                                                                                                                    |
| `record-header.tsx`     | Record workspace header: kicker row with destination-named back control on its trailing edge, record title and aside below; contributes the record label to the breadcrumb unless `breadcrumb={false}`.                                                                                                           |
| `menu.tsx`              | The only dropdown menu (site switcher): row trigger, popup matches trigger width at x=0 with a 6px offset and no horizontal drift.                                                                                                                                                                                |
| `brand.tsx`             | `StudioMark`, `StudioBrand` (studio.oliumbi lockup) and the site-switcher `Brand`.                                                                                                                                                                                                                                |
| `page-header.tsx`       | `PageStack` (24px page rhythm) and the top of every screen: kicker, screen name, supporting copy, actions.                                                                                                                                                                                                        |
| `split.tsx`             | Page-level split: scenery panel + form panel.                                                                                                                                                                                                                                                                     |
| `atmosphere-panel.tsx`  | The single Signal-built atmosphere field, as login scenery or a contained site cover.                                                                                                                                                                                                                             |
| `message-screen.tsx`    | Standalone panel for empty, not-found and failed screens.                                                                                                                                                                                                                                                         |
| `loading.tsx`           | Structure-preserving skeleton rows with a polite status label.                                                                                                                                                                                                                                                    |
| `empty-state.tsx`       | Base-layer empty state: quiet mono label, title and next step/action.                                                                                                                                                                                                                                             |
| `danger-zone.tsx`       | The destructive end of a record, behind a danger rule.                                                                                                                                                                                                                                                            |

Add a leaf when the same look appears twice. Do not add a leaf to abstract a
single one-off — a view can carry a layout utility instead.

## Conventions

- Semantic tokens only (`bg-bg`, `bg-surface`, `text-fg`, `text-fg-muted`,
  `border-line`, `border-line-control`, `text-accent-text`, `bg-accent`). No
  raw hex, no `zinc-*`, no `white/*`. Roots live once in `styles.css`.
- Spacing on the 4px rhythm. No arbitrary values like `p-[13px]`.
- Controls have at least a 44px target (`min-h-11` / `size-11`); menu and select
  rows 44px; navigation rows 44px. Icon buttons are always 44px. The switch's
  visible track is 36×20 with a 14px thumb inside its 44×44 target; the focus
  ring hugs the track. Dense picker grids inside a picker overlay (calendar day
  cells and picker header controls) use 36px cells; the time row and footer
  actions stay 44px, and picker triggers stay 44px.
- Radius is a tactile signal: `rounded-sm` (4px) for controls, `rounded-md`
  (8px) for standalone panels and every floating overlay (dialogs, menus,
  selects, popovers, tooltips); structural rows, callouts and lattice cells
  stay square. No pills, no shadows.
- Alignment: the top bar inner row and `main` share `max-w-[90rem]` and the
  page gutter; list rows, table cells, empty/loading states and record fields
  align to the page edge with a 16px column gutter. Hoverable rows (list rows,
  desktop table rows, overview directory links) keep content on the page edge
  and bleed into the gutter so the hover fill carries 12–16px horizontal
  padding. Views use `PageStack` for the 24px rhythm, `Panel` (optionally
  `subgrid`) for sections, and `ui/table.tsx` for every table; charts stay
  monochrome and fixed in height.
- Overlays use `ui/overlay.ts`: `--surface-overlay` (darker than raised cards
  in dark mode), 6px trigger offset, 44px items. Anchored menus/selects match
  their trigger width (`--anchor-width`) and edge with no horizontal drift;
  selects open below the trigger. Modals share the `px-6` horizontal grid
  across header, body and footer; use the `sm`/`md`/`lg`/`xl` sizes instead of
  ad-hoc widths. Upload surfaces use `UploadField`.
- State changes never move anything. Reserve space by measuring the longest
  state: active markers (`border-l-2 border-transparent`), field error slots
  (`min-h-5`, below the hint), `InlineFeedback` (`line` 20px, `block` 32px,
  `tall` 48px), the Alert slot (`min-h-15`, 60px) and caller slots where a
  message wraps or carries actions (login 7rem, content form rail 8.5rem at
  the bottom of the action rail). Reserved space is invisible while empty;
  search fields carry no validation and opt out of the message slot with
  `reserveMessage={false}`.

## Shared `@oliumbi/ui`

`@oliumbi/ui` is the leaf layer for the public sites. Studio keeps its own
styled leaves and does not import the shared styled components.

**Why `alert.tsx` stays studio-local.** The shared `@oliumbi/ui/alert` carries
the same `role="alert"`/`status` and error/success tone contract, but pins a
`rounded-lg` public-site geometry that does not match Studio's callout shape.
Studio reserves a 60px minimum slot, uses the design.oliumbi callout (square
corners, 2px rule, status-subtle tint, glyph, mono label) and lets wrapped
messages grow inside caller-measured slots so feedback never clips and never
moves surrounding content. Re-exporting the shared component would
move Studio's visual detail out of this folder — the one rule this layer exists
to enforce.
