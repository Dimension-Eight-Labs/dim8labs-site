# DIM8 Labs website — architecture

This document describes the website **as it exists in the repository today**
(November 2026). It is not a redesign plan; see `docs/SITE-DIRECTION.md` for
direction and `AGENTS.md` for agent rules. Statements marked *unverified* are
not provable from this repository and must be confirmed before relying on them.

## Summary

- Astro 7 static site (`astro@7.4.2`), `output: "static"`, no SSR or adapter.
- Canonical origin `https://dim8labs.com`, `trailingSlash: "always"`.
- Styling and behavior are plain CSS and small vanilla JS files served from `public/`.
- The contact form posts to a separately deployed Cloudflare Worker.
- The product PWAs (Solitaire, Model 8 Pinball, Mem Block 8, M8TRX) are hosted independently and are only linked.

## Repository layout

| Path | Purpose |
| --- | --- |
| `astro.config.mjs` | `site`, `output: "static"`, `trailingSlash: "always"`, `@astrojs/sitemap` integration |
| `package.json` | Scripts: `dev`, `build` (Astro build + validator), `preview` |
| `src/config/site.ts` | Company identity (`company`) and confirmed `socialProfiles` |
| `src/layouts/SiteLayout.astro` | Shared document shell for every page |
| `src/layouts/CaseStudyLayout.astro`, `ProductDetailLayout.astro` | Detail-page shells (Design Pass 4) built on `SiteLayout` |
| `src/components/` | Shared components (below) |
| `src/pages/` | File-based routes |
| `public/css/` | Hand-written stylesheets. `system.css` (tokens, header, footer, buttons, cards, contact dialog) is always linked first by `SiteLayout`; `home.css` and `intro.css` are Home-only; `aac-architecture.css` holds the Absurdly Accurate Clock diagram's scoped styles; the legacy `main.css`, `interior.css`, `project-detail.css` and `website-examples.css` were removed in the pre-deployment polish pass once every page used the shell |
| `public/js/` | `main.js` (intro), `interior.js` (contact dialog), `apps.js` (install-instruction tabs on product detail pages) |
| `public/images/` | Logo, project/app imagery, interactive architecture diagrams, résumé PDF |
| `public/robots.txt`, favicons | Copied verbatim to `dist/` (no `CNAME`: the site is not a GitHub Pages build; the validator rejects `dist/CNAME`) |
| `scripts/validate-static-output.mjs` | Post-build validator (run by `npm run build`) |
| `amplify.yml`, `customHttp.yml` | Amplify build spec and response headers for a future Git-connected build (mirrored in `infra/amplify-hosting.yml`) |
| `infra/amplify-hosting.yml` | CloudFormation for the Amplify Hosting app and `production` branch (headers, 404 rule, tags) |
| `scripts/deploy-amplify.sh` | Manual deployment of the local `dist/` to the Amplify `production` branch |
| `cloudflare/dim8-contact/` | Contact Worker source, tests, `wrangler.toml` — **not** part of the Astro build |
| `docs/contact-email-stack.md` | Contact email stack (Worker, Turnstile, Resend) |

`public/` assets are copied without optimization; there is no Astro image
pipeline in use. Pages reference `/css/*.css` and `/js/*.js` directly rather
than through Astro bundling, so these files are not content-hashed.

### Layout and components

- **`SiteLayout.astro`** — `<html>`/`<head>`, an optional `head` slot that
  runs before any stylesheet (used by the Home intro guard), `SiteMetadata`,
  `/css/system.css`, per-page stylesheets and deferred inline-src scripts,
  then the page slot, `Footer`, and `ContactDialog`. Props: `title`, `description`, `bodyClass`,
  `styles`, `scripts`, `image`/`imageAlt`/`imageWidth`/`imageHeight`, `ogType`,
  `noIndex`.
- **`SiteMetadata.astro`** — title, description, canonical, robots noindex,
  Open Graph, X card, icons, JSON-LD (see Metadata).
- **`Header.astro`** — logo + DIMENSION 8 LABS wordmark (links to `/`), nav
  from `primaryNavigation` in `src/config/site.ts` (Work → `/work/`,
  Products → `/products/`, Services → `/services/`, About → `/about/`), and a
  "Start a project →" button that opens the contact dialog. Website Examples
  left the nav in Design Pass 3 (its content is in Work → Concept builds).
  `aria-current` via `currentPage`. Sticky at ≥ 56rem. Each page renders
  `<Header>` itself (it is not in the layout).
- **`Footer.astro`** — brand mark + motto, Site links (Home, the nav items,
  Contact → `/contact/`), Start a project → (dialog), social profiles from config, location,
  trade-name statement, copyright, Replay Intro → (`/?intro=1`).
- **Shell components** — `PageHeader` (compact interior header), `ProductPanel`
  (Products page), plus the Design Pass 1 set below. Shell pages use
  `<body class="shell-page">`; shell styles (field, rail, page header, panels)
  live in `system.css`.
- **Design Pass 1 components** — `SectionHeading`, `WorkCard`, `ProductCard`,
  `StepsRow`, `CtaBand`, `ContactTrigger`. Used on Home; intended for
  Work/Products/Services in later phases.
- **`ContactDialog.astro`** + **`ContactForm.astro`** — the modal and the
  shared form fields used by both the modal and `/contact/` (see Contact).
- **`PlatformLine.astro`** — one-row platform states, shared by
  `ProductPanel` and the product detail header.
- **Detail-page components (`src/components/detail/`, Design Pass 4)** —
  `DetailHeader` (black header with ← Work / ← Products, tags, meta and
  action slots), `SpecPanel` (at-a-glance label/value panel),
  `DetailSection` (rail section, or `wide` for diagrams/galleries),
  `EvidenceLedger` (hardware / host-tested / open summary), `MetricGrid`
  (recorded measurements), `InstallTabs` (PWA install steps, enhanced by
  `apps.js`), `DetailNav` (previous / next from the centralized data).
- **Detail layouts** — `CaseStudyLayout` reads title, type, summary, tags
  and hero image from `src/data/work.ts`; `ProductDetailLayout` reads title,
  description, platform states, Play Now / Source URLs and screenshots from
  `src/data/products.ts`. Long-form technical content stays in each page.
  Detail pages use `<body class="shell-page detail-page">`; styles are the
  "Detail pages" section of `system.css`.
- (Removed: `PortfolioProject`, `AppEntry`, `ScreenshotPair` in Design
  Pass 3; `PlatformStatus`, `apps.css`, `bathroom-clock.css` in Design
  Pass 4.)

Listing data is centralized: `src/data/work.ts` (case studies and concept
builds, with `categories` stored for future filters) and
`src/data/products.ts` (descriptions, features, platform states, play/source
URLs, screenshots). Home, Work, Products and the detail layouts consume them. Detail pages
define their long-form content inline; there are no content collections.

## Routes

### Astro website routes (generated into `dist/`)

| Route | Source | Notes |
| --- | --- | --- |
| `/` | `src/pages/index.astro` | Home (company front page) with the intro as an overlay; uses `SiteLayout` |
| `/work/` | `src/pages/work/index.astro` | **Work** (shell page): case studies + concept builds (`#concept-builds`) |
| `/work/absurdly-accurate-clock/` | … | Case study + interactive diagram |
| `/work/aac-time-bridge/` | … | Case study + interactive diagram |
| `/work/bathroom-clock-v2/` | … | Case study |
| `/products/` | `src/pages/products/index.astro` | **Products** (shell page): one panel per product |
| `/products/solitaire/` | … | DIM8 Solitaire: Klondike detail |
| `/products/model-8-pinball/` | … | Model 8 Pinball detail |
| `/products/mem-block-8/` | … | Mem Block 8 detail |
| `/products/m8trx/` | … | M8TRX detail |
| `/services/` | `src/pages/services/index.astro` | **Services** (shell page): four service panels, engagement stages, FAQ |
| `/about/` | `src/pages/about/index.astro` | **About** (shell page): company, why it exists, the engineer behind DIM8 Labs (the only résumé link), principles |
| `/contact/` | `src/pages/contact/index.astro` | **Contact** (shell page): full-page contact form + info; no closing CTA band |
| `/portfolio/projects/placeholder/` | `src/pages/portfolio/projects/placeholder/index.astro` | Retired pre-Astro URL kept as a noindex redirect stub (`?project=2` → `/work/aac-time-bridge/`, else `/work/`); excluded from the sitemap. The only file left under `/portfolio/`: Amplify rules can't branch on the query string |
| `/404.html` | `src/pages/404.astro` | `noIndex`. Not served by the current Amplify catch-all, which serves Home with a 404 status |

### Redirects (Amplify custom rules, `infra/amplify-hosting.yml`)

Route migration of 2026-11-12. All are HTTP 301, matched with and without the
trailing slash, and evaluated before the catch-all:

| Old URL | Redirects to |
| --- | --- |
| `/portfolio/` | `/work/` |
| `/portfolio/projects/absurdly-accurate-clock/` | `/work/absurdly-accurate-clock/` |
| `/portfolio/projects/aac-time-bridge/` | `/work/aac-time-bridge/` |
| `/portfolio/projects/bathroom-clock-v2/` | `/work/bathroom-clock-v2/` |
| `/apps/` | `/products/` |
| `/apps/solitaire/` | `/products/solitaire/` |
| `/apps/model-8-pinball/` | `/products/model-8-pinball/` |
| `/apps/mem-block-8/` | `/products/mem-block-8/` |
| `/website-examples/` | `/work/#concept-builds` |
| `/model8-pinball/…` | `https://dimension-eight-labs.github.io/model8-pinball/…` (path kept) |
| `/mem-block-8/…` | `https://dimension-eight-labs.github.io/mem-block-8/…` (path kept) |

The last rule, `/<*>` → `/index.html` with status `404-200`, serves Home with
an HTTP 404 for unknown paths.

Static files also published: `/images/…` (including
`/images/document-assets/Rob_Haag_Resume.pdf` and
`/images/interactive-diagrams/*.html`, which are noindex supporting assets;
see Metadata and SEO), `/css/…`, `/js/…`, `/robots.txt`,
`/sitemap-index.xml`, `/sitemap-0.xml`, favicons.

### Live PWAs (independently hosted, NOT owned by this site)

All product PWAs are GitHub Pages project sites (build from each repo's `main`
`/`, no custom domain), confirmed 2026-11-12 from the GitHub Pages API for the
three games. M8TRX was added 2026-11-16 at the URL below.
Play Now and the install instructions link to these URLs, which come from
`src/data/products.ts`:

| Product | Detail page (this site) | Play Now (live PWA) | Source repo |
| --- | --- | --- | --- |
| DIM8 Solitaire: Klondike | `/products/solitaire/` | `https://dimension-eight-labs.github.io/klondike/` | `github.com/Dimension-Eight-Labs/klondike` |
| Model 8 Pinball | `/products/model-8-pinball/` | `https://dimension-eight-labs.github.io/model8-pinball/` | `github.com/Dimension-Eight-Labs/model8-pinball` |
| Mem Block 8 | `/products/mem-block-8/` | `https://dimension-eight-labs.github.io/mem-block-8/` | `github.com/Dimension-Eight-Labs/mem-block-8` |
| M8TRX | `/products/m8trx/` | `https://dimension-eight-labs.github.io/dim8-m8trx-loyalty-card/` | `github.com/Dimension-Eight-Labs/dim8-m8trx-loyalty-card` |

History: until 2026-11-12, Solitaire played at `rhaag71.github.io/klondike/`
(the repo has since moved to the organization), and the other two appeared as
`dim8labs.com/model8-pinball/` and `dim8labs.com/mem-block-8/` only because
`dim8labs.com` was the custom domain of this repository's Pages site. That
custom domain has been removed, so those URLs no longer serve the apps.

Astro must still never emit `/model8-pinball/`, `/mem-block-8/` or
`/dim8-m8trx-loyalty-card/`, and no page may link to the retired URLs; the
validator enforces both. M8TRX was never served from `dim8labs.com`, so it
has no redirect rule.

Other external links: website examples link to `foodtruck.`, `repair.`,
`lantern.`, and `ledger.dim8labs.com`; the Absurdly Accurate Clock and AAC
Time Bridge source repos remain under `github.com/rhaag71/`.

## Intro architecture

Files: `src/pages/index.astro`, `public/js/main.js`, `public/css/intro.css`.

Home renders at `/`; the intro is a fixed overlay (`[data-vfd-startup]`,
shipped with `hidden`) on top of it.

1. An inline script in `<head>` (via `SiteLayout`'s `head` slot, before any
   stylesheet) reads `localStorage["dim8labs_intro_seen"]`, the `intro` query
   parameter. It plays the intro when `?intro=1` or on a first visit;
   `prefers-reduced-motion` deliberately does not suppress it. It publishes
   `window.dim8IntroConfig = { storageKey, forceIntro, playIntro }` and, if
   playing, adds `html.vfd-intro-pending` (which shows the black overlay and
   hides Home before first paint). Storage errors count as a first visit.
2. A 2 s fallback timer reveals Home if `main.js` never starts.
3. `main.js` (deferred) returns immediately unless `playIntro`. Otherwise it
   aligns the animated display to an invisible layout stage
   (`[data-vfd-startup-anchor]`) that reproduces the retired standalone intro
   page's logo position, then runs the unchanged timed state sequence.
4. Completion (overlay opacity `transitionend`, with a timeout fallback) and
   **SKIP INTRO →** both call `revealHome()`: hide the overlay, remove the
   pending class, set the localStorage key, move focus to `#main-content` if
   focus was inside the overlay, and strip `?intro=1` from the URL with
   `history.replaceState`.
5. The hero motto lines wait while the overlay is active and animate in as it
   fades (CSS only, `prefers-reduced-motion` respected).
6. Footer **Replay Intro →** links to `/?intro=1`. The header logo links to
   `/` and never forces a replay.

No JavaScript: the overlay stays `hidden` and Home is shown.

## Metadata and SEO

All in `src/components/SiteMetadata.astro`, fed by `SiteLayout` props.

- **Canonical:** `new URL(Astro.url.pathname, Astro.site)` → always
  `https://dim8labs.com/…/`. Omitted on `noIndex` pages, which instead get
  `<meta name="robots" content="noindex, nofollow">`.
- **Open Graph:** title, description, type (`website` default, `article`
  allowed), url, site_name `DIM8 Labs`, image (default `/images/dim8-vfd-logo.png`
  1254×1254) with alt/width/height.
- **X card:** `summary_large_image` when image aspect ≥ 1.4, else `summary`;
  title, description, image, alt.
- **JSON-LD:** `@graph` with `Organization` (legal name, `alternateName`
  DIM8 Labs, logo, Grove City/Ohio/US address, `sameAs` from `socialProfiles`)
  and `WebSite` (publisher → Organization). Omitted on `noIndex` pages.
- **Icons:** favicon-32x32.png, favicon.ico, apple-touch-icon.png.
- **Sitemap:** official `@astrojs/sitemap` integration generates
  `dist/sitemap-index.xml` → `dist/sitemap-0.xml` from Astro's route list
  (13 URLs as of 2026-12-11; the count is not fixed and is not hard-coded
  anywhere). A `<link rel="sitemap">` is emitted on every page.
  The placeholder redirect stub is excluded by the sitemap `filter` in
  `astro.config.mjs`; `404.html` is not listed by the integration.
- **Indexing policy.** The validator inventories every generated `.html` file
  in `dist/` independently of the sitemap and classifies it by route only,
  using `defaultPolicy` in `scripts/lib/site-coverage.mjs`:

  | Class | Which files | Requirements |
  | --- | --- | --- |
  | Application page | Every generated `…/index.html` route not listed below (all current and future Home, Work, case-study, product, service or article pages) | No robots/googlebot `noindex` anywhere in the active document; exactly one canonical in the effective `<head>`, equal to `https://dim8labs.com<route>`; listed in the sitemap exactly once; reachable from Home through real `<a href>` links (not in scripts, templates, raw text or attribute values; not `rel=nofollow`; not on a page with robots/googlebot `nofollow`/`none`) between application pages; not disallowed by `robots.txt` for Googlebot (its own group, else `*`) or for `*` |
  | Intentional exclusion | `policy.excludedRoutes`, each with a reason: `/404.html`, `/portfolio/projects/placeholder/` | Must carry `<meta name="robots" content="noindex">` (or `none`) in the effective `<head>`; must not be in the sitemap; must not be disallowed by `robots.txt` (the noindex must stay readable); an entry whose file is no longer generated is reported as stale |
  | Supporting HTML asset | Standalone HTML under `policy.supportingAssetPrefixes` (`/images/`), copied verbatim from `public/`; currently the two `/images/interactive-diagrams/*.html` diagrams linked from case studies | Must carry `<meta name="robots" content="noindex">` in its effective `<head>` (a googlebot-only, body, script or template copy does not count; `nofollow` is not required); must not be in the sitemap; must not be disallowed by `robots.txt` |

  Any other generated HTML (a non-`index.html` file outside `/images/`) is an
  error. An application page that gains `noindex` or loses its canonical is
  reported, never reclassified as excluded: exclusions are explicit policy
  entries, not inferred from page markup. New standalone HTML under
  `public/images/` must carry the noindex meta; a new intentionally
  non-indexed page must be added to `excludedRoutes` with its reason.

  HTML is read with a small spec-following tokenizer in the same module
  (quoted attributes, comments, raw-text elements, `<template>`, effective
  head); sitemaps are parsed as XML with the already-installed `sax`
  package (sitemaps.org 0.9 roots and namespace, `<loc>` only inside real
  `<sitemap>`/`<url>` entries, malformed XML fails). Child sitemaps must be
  top-level `https://dim8labs.com/<name>.xml` files.
- **robots.txt:** allow all; `Sitemap: https://dim8labs.com/sitemap-index.xml`.
- **404:** `src/pages/404.astro` → `dist/404.html`, noindex, links to Work and Products. (The current Amplify catch-all serves Home instead; see Hosting.)

## Build validation

`scripts/validate-static-output.mjs` runs after `astro build` and fails the
build if:

- `dist/model8-pinball`, `dist/mem-block-8` or `dist/dim8-m8trx-loyalty-card` exists;
- `dist/apps`, `dist/website-examples` or `dist/portfolio/index.html` exists, or
  the sitemap contains a `/portfolio/`, `/apps/` or `/website-examples/` URL;
- any generated HTML links (`href`/`content`) to one of those redirected routes,
  or to a retired PWA URL;
- `robots.txt` does not advertise the production sitemap index;
- the sitemap index/sitemaps are empty or contain non-`https://dim8labs.com` URLs;
- `/`, `/work/`, `/products/`, `/products/m8trx/`, `/services/`, `/about/`, or `/contact/` is missing from the sitemap;
- the placeholder redirect stub appears in the sitemap;
- any sitemap URL falls under a protected PWA path;
- `dist/404.html` is missing;
- the site coverage audit (`scripts/lib/site-coverage.mjs`, policy above)
  finds any problem: an application page missing from the sitemap, listed
  twice, marked noindex, without exactly one correct self canonical in its
  head, disallowed by `robots.txt` (Googlebot or `*`), or unreachable from
  Home; a malformed or structurally invalid sitemap index or child sitemap,
  or a child sitemap location outside the site root; a sitemap URL that is
  not a generated application page (unknown, redirected, excluded or a
  supporting asset) or not in canonical form (`https://dim8labs.com`, trailing
  slash, no query/fragment); an excluded route or supporting asset without
  head noindex, or blocked by `robots.txt`; unclassified generated HTML; a stale exclusion; or a static
  `src/pages` route that produced no HTML;
- Home (`dist/index.html`) lacks the intro guard, overlay, or `#main-content`,
  or redirects to `/portfolio/`.

The audit is covered by focused negative regression tests on tiny synthetic
fixtures: `npm test` (`node --test "scripts/test/*.test.mjs"`, Node built-ins
plus the installed `sax`; fixtures are created under `$TMPDIR` and removed after each test).
Evidence for its introduction: `docs/sitemap-coverage-audit.md`.

It does not test the Amplify redirects themselves (they exist only on the
host); check them with `curl -I` after deploying. When routes are renamed,
update its route lists together with the redirect rules.

## Contact architecture

- `ContactForm.astro` holds the fields: name, email, subject, message, a
  hidden honeypot (`website`), a Turnstile mount (`[data-contact-turnstile]`,
  public site key in `data-sitekey`) and a status line. An `idPrefix` keeps ids
  unique: the modal uses `contact-*` (so `#contact-turnstile` still exists for
  the Worker README's smoke test), the page uses `contact-page-*`.
- `ContactDialog.astro` wraps it in a native `<dialog>`, included on every
  `SiteLayout` page. Any `[data-contact-open]` element opens it: the header
  and page "Start a project →" buttons, CTA bands, and the footer.
- `/contact/` (`src/pages/contact/index.astro`) renders the same form as a
  full page (`[data-contact-page-form]`). Its submit button ships `disabled`
  and is enabled by JS, so a visitor without JavaScript can't submit it as a
  plain form post.
- `public/js/interior.js` runs one controller per form: lazily loads one
  shared Turnstile script (one widget per form; the modal's on first open, the
  page's on load), and POSTs the unchanged JSON contract
  (`name, email, subject, message, website, turnstileToken`) to:
  - production: `https://dim8-contact.rhaag71.workers.dev/submit`
  - `localhost`/`127.0.0.1`: `http://<host>:8787/submit` (local `wrangler dev`)
- The Worker (`cloudflare/dim8-contact/`) checks CORS origin, validates input,
  verifies Turnstile, and sends mail via Resend. Submissions are not stored.
  Allowed origins: `https://dim8labs.com`, `http://localhost:8088`,
  `http://127.0.0.1:8088`. `/contact/` is on the production origin, so no
  Worker change was needed.
- **Local form testing without weakening production:** don't add port 4321
  to the Worker's allowlist. Serve the site on an already-allowed port
  instead, e.g. `npm run build && npx astro preview --port 8088` (or
  `npx astro dev --port 8088`), run `npx wrangler dev --local` in
  `cloudflare/dim8-contact/`, and follow the README's Turnstile test-key steps.
  The production site key is not authorized for localhost, so without the
  test key the widget shows a connection error locally; that is expected.
- The Worker is deployed separately with Wrangler and must stay separate from
  the Astro build unless explicitly changed. Details:
  `cloudflare/dim8-contact/README.md`, `docs/contact-email-stack.md`.

## Hosting

### Branches and what each one serves (since 2026-11-12)

| Git branch | Serves | Notes |
| --- | --- | --- |
| `production` | **The Astro site** → Amplify auto-build → `https://production.d11qruc2e34e5d.amplifyapp.com/` | The normal deployment branch. Push here to deploy |
| `main` | The legacy hand-written site, still built by GitHub Pages at `https://dimension-eight-labs.github.io/` | No longer serves `dim8labs.com` and no longer carries the PWAs. Do not merge `production` into it or change its Pages settings without Rob's instruction |

GitHub Pages settings on this repository (observed 2026-11-12): source `main`
`/` (legacy build), **no custom domain**, HTTPS enforced. The PWA
project sites are served under `dimension-eight-labs.github.io` and do not
depend on a custom domain. At the time of writing, Cloudflare DNS has no
`dim8labs.com` A record (domain cutover in progress, handled by Rob).

### AWS Amplify Hosting (production candidate, live on the Amplify domain)

Provisioned 2026-11-12; connected to GitHub the same day. **Production:**
`dim8labs.com` and `www.dim8labs.com` are associated with this app (Amplify
managed certificate; Cloudflare DNS, records DNS-only). `www` serves the same
site; canonicals point to the apex. `dimensioneightlabs.com` is not attached
(planned Cloudflare redirect).

**Normal deployment: push to the GitHub branch `production` → Amplify
auto-build → Amplify deploy.** Amplify builds with the repository's
`amplify.yml`: Node 24 via `nvm`, `npm ci`, `npm run build` (including the
static-output validator), then publishes `dist/`. Custom headers come from
`customHttp.yml` in the repository, which matches the app-level headers in
`infra/amplify-hosting.yml`. Keep the two in sync.

| | |
| --- | --- |
| Amplify app | `dim8labs-site` |
| Region | `us-east-1` (the existing DIM8 Amplify region) |
| Branch / environment | Amplify branch `production` ← GitHub branch `production` (stage PRODUCTION, auto-build on) |
| Production URL | `https://dim8labs.com/` (also `https://www.dim8labs.com/`) |
| Amplify default URL | `https://production.d11qruc2e34e5d.amplifyapp.com/` |
| Domain association | `dim8labs.com` (apex + `www` → `production`), created with `aws amplify create-domain-association`, outside CloudFormation |
| Infrastructure | CloudFormation stack `Dim8LabsSite-production` from `infra/amplify-hosting.yml`; manages `SiteApp` (the app) and `ProductionBranch` (the `production` branch, imported 2026-11-12) |
| Tags | `ManagedBy=Dim8`, `Project=DIM8LabsWebsite`, `Environment=production`, `Service=Amplify` |
| Git connection | `github.com/Dimension-Eight-Labs/dimension-eight-labs.github.io` through the AWS Amplify GitHub App (org installation). Set with `aws amplify update-app`, deliberately outside CloudFormation (see the template's ownership note) |

**Recovery and fallback.** To rebuild the current commit, run
`aws amplify start-job --app-id d11qruc2e34e5d --branch-name production
--job-type RELEASE`. To roll back, revert and push, or add `--commit-id <sha>`
to redeploy an earlier commit. `scripts/deploy-amplify.sh` (a zip upload of
the local `dist/`) only works while the app has **no** Git connection,
because Amplify rejects manual deployments for connected apps. The script
detects this and stops. It was used for the first deployment (job 1, before
the connection) and stays as a fallback for the disconnected case.

**Infrastructure changes** (headers, rules, tags) belong in the template.
Always go through a change set and read it at property level before
executing; do not use `aws cloudformation deploy` (it executes immediately):

```sh
aws cloudformation create-change-set --region us-east-1 \
  --stack-name Dim8LabsSite-production --change-set-name <name> \
  --change-set-type UPDATE --template-body file://infra/amplify-hosting.yml
aws cloudformation describe-change-set --region us-east-1 \
  --stack-name Dim8LabsSite-production --change-set-name <name>
```

**CloudFormation state (2026-11-12).**

- **Branch: resolved.** The `production` branch was recreated outside the
  stack during the GitHub migration and has been **imported** into
  `Dim8LabsSite-production` as `ProductionBranch` (resource import,
  identifier = branch ARN). The import change set contained only that
  import. Drift detection reports the branch `IN_SYNC`. It carries
  `DeletionPolicy: Retain` and `UpdateReplacePolicy: Retain`. A stack deploy
  no longer tries to create a duplicate branch.
- **App rules: matched in the repository.** The live app's 23 custom rules
  (route-migration redirects, legacy PWA-path redirects, the Home/404
  catch-all) were applied with `aws amplify update-app --custom-rules`.
  `infra/amplify-hosting.yml` matches them exactly, in order.
- **Deployed `SiteApp`: known drift, left on purpose.** The stack's deployed
  template still has the older app configuration (one catch-all rule
  targeting `/404.html` and the old description), so drift detection reports
  `SiteApp` as `MODIFIED`. `CustomHeaders` also shows as different, but that
  is formatting only (Amplify returns JSON where the template has YAML; the
  content is identical). Applying the repository template was not executed,
  because its change set showed `Replacement=Conditional` on
  `ProductionBranch` (see below). The live app is correct; only the stack's
  record of it is stale.

⚠ **`Replacement=Conditional` on `ProductionBranch`.** The branch's `AppId`
is `!GetAtt SiteApp.AppId`, and `AppId` is create-only. Any change set that
modifies `SiteApp` therefore lists `ProductionBranch` as `Modify`,
`Replacement=Conditional` (`AppId`, evaluation `Dynamic`), even when
`SiteApp` itself is `Replacement=False`. **Do not execute such a change set
without reviewing it property by property.** Do not "fix" this by replacing
the `GetAtt` with the literal app ID: CloudFormation reported that as
`Replacement=True` even though the value is the same.

Behavior verified on the Amplify domain:

- Response headers mirror `customHttp.yml`: `nosniff`,
  `strict-origin-when-cross-origin`, the restrictive `Permissions-Policy`,
  `X-Frame-Options: DENY`, and CSP `frame-ancestors 'none'` only. There is no
  script/connect CSP, so Turnstile and the Worker are unaffected.
  Amplify's CDN sends `public, max-age=0, s-maxage=31536000` by default and
  invalidates on each deployment.
- **Rules:** the 301 redirects listed under Redirects above, then the
  catch-all `/<*>` → `/index.html`, type `404-200`: unknown paths serve Home
  with a real **HTTP 404** (not an SPA fallback). (Type `404` was tried first;
  Amplify answered it with a 302 redirect.) Directory URLs without a trailing
  slash (e.g. `/about`) 301-redirect to `/about/`.
- On the `amplifyapp.com` hostname, Cloudflare Turnstile rejects the contact
  form (error 110200, hostname not allowed for the site key). That is
  expected; the form is meant to work from `dim8labs.com`.
- No `CNAME` is published (`public/CNAME` was removed on the `production` branch; `main` dropped its `CNAME` too, on 2026-11-12).

### Production cutover (done 2026-11-12)

`dim8labs.com` serves this Amplify app. The former PWA-routing blocker no
longer applies: the PWAs live at their own `dimension-eight-labs.github.io`
URLs, and the legacy `dim8labs.com/model8-pinball/` and `/mem-block-8/` paths
301 to them (explicit prefix rules, ahead of the catch-all).

Still open: the `dimensioneightlabs.com` redirect (Cloudflare), the
known `SiteApp` drift above, and whether `www` should 301 to the apex. See the README's checklist.

## Domains

| Domain | Role | Planned behavior |
| --- | --- | --- |
| `dim8labs.com` | Primary, canonical | Serves the site; all canonical/OG/sitemap URLs use it |
| `dimensioneightlabs.com` | Full-name defensive domain | Permanent redirect → `https://dim8labs.com/` (configured at the domain/edge layer later) |

`dimensioneightlabs.com` must never be used as a canonical, sitemap, or
metadata origin. No DNS changes are made from this repository.

## Architectural principles

- **Static-first.** Every route is prebuilt HTML; no runtime server.
- **Minimal JavaScript.** Small vanilla scripts; pages remain readable without JS
  (intro has `<noscript>` fallback; tabs degrade to visible panels).
- **No framework hydration without reason.** No React/Vue/Svelte islands, no CSS frameworks.
- **Stable public URLs.** Keep existing URLs, or add permanent redirects in the
  same change that moves them.
- **Products are independently deployable.** PWAs live in their own repos and
  hosting; this site links to them and never shadows their paths.
- **External services stay at the boundary.** The contact Worker is a separate
  deployment reached by one HTTP endpoint.
- **Shared components and config over copy/paste.** Identity in
  `src/config/site.ts`; repeated UI in `src/components/`.
- **Content not unnecessarily coupled to layout.** Today content is inline in
  page frontmatter; moving it to data files or content collections is a
  reasonable future step but has not been done.
