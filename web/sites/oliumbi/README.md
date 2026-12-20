# oliumbi

The root site at `oliumbi.ch`, built as a one-page expression of
`design.oliumbi`. It is a static English page with no content tables, no Java
service and no i18n package: the wording lives directly in the route. Its only
database use is the shared anonymous page counter, disclosed in the footer.

## Design

- `src/styles.css` carries the three color roots and every semantic token as an
  OKLCH formula, dark by default with an opt-in `[data-theme="light"]` block.
  The theme switch in the top bar persists the choice in `localStorage`; a tiny
  pre-paint script in `__root.tsx` applies it before first paint.
- Type: self-hosted Geist (interface), Geist Mono (labels and domains) and
  Newsreader (editorial statement and footer line) in `public/fonts/`,
  versioned query strings and `font-display: swap`. Only Geist is preloaded.
- One contained Signal-built atmosphere cover holds the chip and the `oliumbi`
  display title; the rest of the page stays monochrome on calm surfaces. A
  numbered destination index lists each family site and code destination with a
  short description, domain and instant full-row inversion on hover; canonical
  and `og:url` metadata point at `https://oliumbi.ch/`.
- The mark is the generated `oliumbi` notation (`arc 3-4,1-2 !tr` · `sqr 1,1` ·
  `arc 1-2,3-4 !bl`) as an adaptive inline SVG; `public/favicon.svg` is its
  standalone light-canvas export. The wordmark is the one-word Newsreader 500
  `oliumbi` with Geist Mono labels and no `.oliumbi` suffix.
- Not-found and error screens reuse the same page chrome and controls.

The site listens on port 8004.

## Run it

From `web/`:

```powershell
pnpm install
pnpm dev:oliumbi
```

Open <http://localhost:8004>. Analytics needs the database variables from the
root `.env`; without them the page still renders and the counter endpoint fails.
A production build is available with:

```powershell
pnpm --filter oliumbi build
pnpm --filter oliumbi start
```

The dev compose rig can build and run it as the `oliumbi` service on
`http://localhost:8004`:

```powershell
docker compose -f infrastructure/compose.dev.yaml --env-file .env up -d --build oliumbi
```

This page is the root identity and index of the family; the full personal site
(portfolio/CV, projects, writing, contact and legal pages) is later work and
does not require schema or service changes.
