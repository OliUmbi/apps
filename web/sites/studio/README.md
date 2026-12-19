# studio.oliumbi

The shared content and account administration app at `studio.oliumbi.ch`. It is
the only site that authenticates users and can reach every site's data package.
It uses `@oliumbi/identity` for sessions and accounts, `@oliumbi/assets` for
uploads and `@oliumbi/messaging` for delivery history. Shared setup, environment
and verification are in [web/README.md](../../README.md).

## Design

Studio adopts `design.oliumbi` as **studio.oliumbi** (design ADR 0017):

- `src/styles.css` holds the three color roots and the dark semantic tokens as
  OKLCH formulas, mapped into Tailwind v4 through `@theme inline`. Raw hex lives
  only in the roots.
- Base UI stays the interaction primitive layer; every visual detail lives in
  `src/components/ui/` (see [its README](src/components/ui/README.md)). Views
  arrange layout only.
- The product is deliberately **dark-only** for now: fixed
  `data-theme="dark"`, no theme switch and no light branches. Adding light mode
  later is a deliberate token-block change, not a per-component patch.
- Controls are 44px with 4px corners; standalone panels, popovers and dialogs
  are 8px with a strong hairline and no shadows. Signal (`--accent`) marks the
  single primary action per view; the sidebar active item uses neutral emphasis.
- The login scenery and the per-site overview cover use the one Signal-built
  atmosphere field (pools, blur, grain, optional 25% grid). Content on the field
  is a short display statement and ink chips only.
- The mark is the generated `studio.oliumbi` notation
  (`sqr 1,1-2` · `tri 1-2,3-4 !br` · `sqr 3-4,1` · `sqr 3,2`); the favicon is
  its standalone light-canvas SVG. The UI lockup is mark + `studio.oliumbi` in
  the sans + mono pairing.

Navigation: one rail with the `studio.oliumbi` lockup, the site switcher, the
current site's sections, the administration section for administrators, and the
account/sign-out footer. The site overview opens with a contained atmosphere
cover and a numbered index of the site's sections; lists and forms sit on the
base canvas with hairline rules instead of boxed cards.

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
image, and sign out.

## Markdown content

The long-form body fields for Zelglihof articles and products, Unclet showcases
and Jublawoma stories use `MarkdownField`. It offers a small toolbar (bold,
italic, link, H2, H3, `-` list, quote, inline code), a live preview using the
same renderer as the public sites, and a syntax help panel.

The dialect has exactly one form per style: `*bold*`, `_italic_`, backtick
code, `[label](href)`, `##`/`###`, `-` lists, `>` quotes and `---`. HTML,
images, tables, ordered lists and doubled markers are not supported. The full
contract is in [simple markdown](../../../documentation/reference/simple-markdown.md).

Titles, teaser descriptions, promotion copy, review quotes, event short copy
and campaign emails stay plain text. If the public page does not render a field
with `SimpleMarkdown`, do not add markdown tools for it.
