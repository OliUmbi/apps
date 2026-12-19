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

| Element                | Purpose                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `text.tsx`             | The type scale: `Title`, `Kicker`, `Body`.                                                   |
| `field.tsx`            | Label, control and message slot. `controlClass` is the shared control shape.                 |
| `text-field.tsx`       | Single and multi-line text entry.                                                            |
| `date-field.tsx`       | Date/time entry: six-week calendar with month/year jumps.                                    |
| `checkbox.tsx`         | The only checkbox. `disabled` and `description` slots.                                       |
| `select.tsx`           | Dropdown with selection.                                                                     |
| `popover.tsx`          | Anchored panel; `calendar.tsx` is the picker that sits in it.                                |
| `file-input.tsx`       | File picker; a full-width `field` row or a large `tile` beside a picker action.              |
| `button.tsx`           | `Button` and `IconButton`: Signal primary, Default secondary, Ghost, Link, Danger.           |
| `filter-chip.tsx`      | Filter toggle: `selected` plus `tone` (`danger` marks the failure filter).                   |
| `alert.tsx`            | Status callout with reserved space: 2px rule, subtle tint, glyph, mono label and sentence.   |
| `panel.tsx`            | Base-layer section: strong top rule, header hairline, title, description, `aside`.           |
| `form.tsx`             | `Form`, `FormFields` and `FormActions`.                                                      |
| `form-footer.tsx`      | The divider row that closes a form and holds its buttons.                                    |
| `record-fields.tsx`    | Read-only detail: `RecordFields`, `RecordField`.                                             |
| `dialog.tsx`           | `ConfirmDialog` for destructive actions; `DialogRoot`/`DialogPanel` for roomy modal content. |
| `image-choice.tsx`     | One thumbnail in a picker grid, with its selected state.                                     |
| `badge.tsx`            | Quiet mono metadata marker; a status hue appears only with its geometric glyph.              |
| `list.tsx`             | Base-layer list chrome: `ListShell`, `ListRow`, `StaticListRow`, `ListMeta`, `Avatar`.       |
| `attempt-row.tsx`      | Delivery timeline row: mono index, outcome line, error `pre`.                                |
| `nav.tsx`              | Navigation: `Nav`, `NavSection`, `NavItem` with neutral active marker.                       |
| `sidebar.tsx`          | `Sidebar`, `SidebarHeader`, `SidebarFooter`.                                                 |
| `drawer.tsx`           | Off-canvas navigation for small screens.                                                     |
| `top-bar.tsx`          | Workspace context bar: site / section breadcrumb.                                            |
| `menu.tsx`             | The only dropdown menu.                                                                      |
| `brand.tsx`            | `StudioMark`, `StudioBrand` (studio.oliumbi lockup) and the site-switcher `Brand`.           |
| `page-header.tsx`      | The top of every screen: kicker, screen name, supporting copy, actions.                      |
| `split.tsx`            | Page-level split: scenery panel + form panel.                                                |
| `atmosphere-panel.tsx` | The single Signal-built atmosphere field, as login scenery or a contained site cover.        |
| `message-screen.tsx`   | Standalone panel for empty, not-found and failed screens.                                    |
| `danger-zone.tsx`      | The destructive end of a record, behind a danger rule.                                       |

Add a leaf when the same look appears twice. Do not add a leaf to abstract a
single one-off — a view can carry a layout utility instead.

## Conventions

- Semantic tokens only (`bg-bg`, `bg-surface`, `text-fg`, `text-fg-muted`,
  `border-line`, `border-line-control`, `text-accent-text`, `bg-accent`). No
  raw hex, no `zinc-*`, no `white/*`. Roots live once in `styles.css`.
- Spacing on the 4px rhythm. No arbitrary values like `p-[13px]`.
- Controls are at least 44px (`min-h-11` / `size-11`); menu and select rows
  44px; navigation rows 44px. Icon buttons are always 44px.
- Radius is a tactile signal: `rounded-sm` (4px) for controls, `rounded-md`
  (8px) for standalone panels, popovers and dialogs; structural rows, callouts
  and lattice cells stay square. No pills, no shadows.
- One Signal element per view. `primary` (Signal) is the single primary action;
  navigation active states use neutral inversion emphasis; links use
  `text-accent-text`. Status colors only with glyph + mono label + text.
- Boundaries that must be found use opaque `border-line-control`; translucent
  `border-line` is a hairline divider only.
- State changes never move anything. Active markers, error lines and alerts
  reserve their space up front (`border-l-2 border-transparent`, the error slot
  in `field`, the slot in `alert`).

## Shared `@oliumbi/ui`

`@oliumbi/ui` is the leaf layer for the public sites. Studio keeps its own
styled leaves and does not import the shared styled components.

**Why `alert.tsx` stays studio-local.** The shared `@oliumbi/ui/alert` carries
the same `role="alert"`/`status` and error/success tone contract, but pins a
`rounded-lg` public-site geometry that does not match Studio's callout shape.
Studio reserves a 44px minimum slot, uses the design.oliumbi callout (square
corners, 2px rule, status-subtle tint, glyph, mono label) and lets wrapped
messages grow so feedback never clips. Re-exporting the shared component would
move Studio's visual detail out of this folder — the one rule this layer exists
to enforce.
