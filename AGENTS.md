# AGENTS.md — DIM8 Labs website

Operating contract for Claude, Codex, and any other coding agent working in this
repository. Read it before every task. It sits on top of the global DIM8
engineering instructions; where this file is more specific, it wins. Explicit
instructions from Rob in the current task take precedence.

Deeper references:

- `docs/ARCHITECTURE.md` — what the site is technically, today.
- `docs/SITE-DIRECTION.md` — approved product/design direction and phase plan.
- `docs/contact-email-stack.md` and `cloudflare/dim8-contact/README.md` — contact Worker.
- `DIM8 Labs Website Redesign Brief.md` (Nov 11, 2026) — design input only. It is
  not stored in this repository. Where it conflicts with this file or the two
  docs above, the repository docs are authoritative.

The current repository is the source of truth for what exists. Do not document,
link to, or depend on things that are not in the source.

## Project identity

| | |
| --- | --- |
| Legal company | **Dimension Eight Labs LLC** |
| Trade name / public brand | **DIM8 Labs** |
| Primary (canonical) domain | `https://dim8labs.com` |
| Full-name defensive domain | `https://dimensioneightlabs.com` — will permanently redirect to the primary domain; never canonical |
| Location | Grove City, Ohio |

Motto, verbatim — do not paraphrase, reorder, or re-punctuate:

**We build serious things. We build ridiculous things. We build ridiculous things seriously.**

Company identity values live in `src/config/site.ts`. Use them instead of
hard-coding names, the trade-name statement, or the copyright line.

## Public positioning

- DIM8 Labs is becoming a **company-first** website, not a personal
  résumé/portfolio site. The company and its work are the story.
- Rob's background is context and credibility, not the headline.
- **Never call Rob the "founder."** If a title is useful, use
  **Owner & Principal Engineer**; otherwise just **Rob Haag**.
- Avoid executive/startup vocabulary (CEO, founder story, visionary, etc.).

### Rob / résumé

- The résumé asset `public/images/document-assets/Rob_Haag_Resume.pdf` stays.
  Do not delete or rename it (it has a public URL).
- It is linked **only from About** ("View résumé →" under "The engineer
  behind DIM8 Labs"). Do not add résumé links to Home, Work, Services,
  Products or the footer. Do not repeat the résumé's phone/email on pages.
- There is **no owner photograph planned**. Do not add photo placeholders,
  portrait slots, or layouts that require a portrait.

## Brand constraints

Preserve:

- seven-segment `8` mark and the **DIMENSION 8 LABS** wordmark (`public/images/dim8-vfd-logo.png`)
- near-black visual identity with a teal/cyan VFD-style accent (tokens in
  `public/css/system.css`; do not introduce competing brand colors)
- restrained typography and monospace technical labels
- `→` link language (`.dim8-link`)
- technical specificity and dry, human humor

Do not turn the site into a generic startup, SaaS, consultancy, or agency
template. Do not use marketing filler: *synergy, cutting-edge, innovative
solutions, digital transformation, world-class, best-in-class*. Prefer
measurements, components, constraints, architecture, and concrete results.

## Intro behavior (protected)

The VFD intro animation (`src/pages/index.astro` + `public/js/main.js` +
`public/css/intro.css`) is protected. Do not redesign it, retime it, or
change its visuals unless explicitly asked.

Home renders at `/`; the intro is an overlay on top of it (Design Pass 1).

| Case | Behavior |
| --- | --- |
| First visit to `/` | Intro plays, then fades to reveal Home |
| Skip Intro | Home revealed immediately; focus moves to `#main-content` |
| Returning visitor | Home immediately, no overlay |
| `/?intro=1` | Intro replays, then Home; `?intro=1` is removed from the URL afterwards |
| `prefers-reduced-motion: reduce` | Same as above: a first visit still plays the intro (Rob's decision); Skip Intro is always available |
| No JavaScript / `main.js` fails | Home (overlay stays hidden / 2 s fallback reveals Home) |

- Persistence key stays **`dim8labs_intro_seen`** (localStorage, value `"1"`).
- Replay query parameter stays **`intro=1`**; the footer's "Replay Intro →" uses it.
- `prefers-reduced-motion` must not cause a first-time visitor to skip the
  intro, make explicit replay (`/?intro=1`) unavailable, or route visitors
  away from Home.
- There is no separate `/home/` route; the logo links to `/`.
- `scripts/validate-static-output.mjs` fails the build if Home loses the
  guard/overlay or reintroduces a redirect to `/portfolio/` (now `/work/`).

## Architecture rules

- Astro, `output: "static"`, `trailingSlash: "always"`, site `https://dim8labs.com`.
- No SSR, no adapter, no server endpoints.
- Minimal client-side JavaScript (plain scripts in `public/js/`).
- No React/Vue/Svelte or other hydrated framework unless explicitly justified and approved.
- No Tailwind, Bootstrap, or other UI/CSS framework.
- Do not add dependencies without a concrete need and a maintenance/license check.
- Prefer shared components and `src/config/site.ts` over copy/paste.

Commands (from repo root):

```sh
npm ci          # install from package-lock.json
npm run dev     # local dev server (Astro default http://localhost:4321)
npm run build   # astro build + scripts/validate-static-output.mjs
npm run preview # serve dist/
```

Output: `dist/`. Contact Worker tests (separate, no network):
`node cloudflare/dim8-contact/test/worker.test.mjs`.

## Protected independent PWA deployments

The product PWAs live in separate repositories and are hosted independently
as GitHub Pages project sites under `dimension-eight-labs.github.io` (the
three games since 2026-11-12; they were previously reached at
`rhaag71.github.io/klondike/`, `dim8labs.com/model8-pinball/` and
`dim8labs.com/mem-block-8/`; M8TRX has only ever been served from GitHub
Pages). Their live URLs are listed under Products below and come from
`src/data/products.ts`. Never move or proxy a PWA under `dim8labs.com`.

This site still does **not** own the legacy paths `/model8-pinball/` and
`/mem-block-8/`:

- Never generate Astro pages, files, or directories at these paths.
- On Amplify they permanently redirect (custom rules) to the matching
  GitHub Pages app, deep links included. Never point them at `/products/*`
  detail pages.
- Do not add catch-all rewrites/fallbacks ahead of those redirects.
- Never change the Play Now URLs without Rob's instruction; link to the
  live PWA, never to a path on this site.

Note the product *detail* pages use different paths (`/products/model-8-pinball/`,
`/products/mem-block-8/`) — those are Astro pages and are fine.

`scripts/validate-static-output.mjs` fails the build if `dist/` or the sitemap
contains either protected path (or M8TRX's `/dim8-m8trx-loyalty-card/` root,
which this site must never generate either; it was never served from
`dim8labs.com`, so it has no redirect), or if any page links to a retired PWA URL.
Keep those checks; extend the lists if more independently hosted paths are
added.

## Products

Current real products (all Web/PWA available; native iOS/Android planned for
the three games only; M8TRX lists Web/PWA alone). Listing order, which also
drives previous/next navigation, is the order of this table:

| Product | Detail page (this site) | Play Now (live PWA) | Source repo |
| --- | --- | --- | --- |
| DIM8 Solitaire: Klondike | `/products/solitaire/` | `https://dimension-eight-labs.github.io/klondike/` | `github.com/Dimension-Eight-Labs/klondike` |
| Model 8 Pinball | `/products/model-8-pinball/` | `https://dimension-eight-labs.github.io/model8-pinball/` | `github.com/Dimension-Eight-Labs/model8-pinball` |
| Mem Block 8 | `/products/mem-block-8/` | `https://dimension-eight-labs.github.io/mem-block-8/` | `github.com/Dimension-Eight-Labs/mem-block-8` |
| M8TRX | `/products/m8trx/` | `https://dimension-eight-labs.github.io/dim8-m8trx-loyalty-card/` | `github.com/Dimension-Eight-Labs/dim8-m8trx-loyalty-card` |

- Listing data lives in `src/data/products.ts` (and Work entries in
  `src/data/work.ts`); Home and the listing pages consume it. Edit there,
  not in page markup.
- Public listings use availability language only ("Available"). Do not show
  development-state labels (in development, beta, preview, prototype) unless
  Rob asks for one on a specific product. Platform claims stay limited to
  Web/PWA available, iOS/Android planned (M8TRX: Web/PWA only; never claim
  App Store, Google Play, or native availability).
- "No ads / accounts / tracking" claims only where the product's own page
  documents them (currently Solitaire, Mem Block 8 and M8TRX, not Model 8 Pinball).
- Do not assume only Solitaire exists (the redesign brief is stale on this).
- Describe Mem Block 8 entirely on its own terms. **Never mention or compare it
  to Tetris or any other commercial game.**

## Social profiles

- Confirmed: GitHub — `https://github.com/Dimension-Eight-Labs`.
- Planned, not yet live: X, YouTube, Instagram.
- Do not create placeholder or dead social links. Add a profile to
  `socialProfiles` in `src/config/site.ts` only after Rob supplies the real URL
  (it then flows into the footer and JSON-LD `sameAs`).
- Do not add LinkedIn. Do not add Bluesky.

## Navigation and pages

- Primary nav (`primaryNavigation` in `src/config/site.ts`): Work, Products,
  Services, About, plus "Start a project →" (opens the contact modal).
- `/contact/` is linked from the footer and is not a nav item.
- Public routes (final, 2026-11-12): `/`, `/work/`, `/work/<case-study>/`,
  `/products/`, `/products/<product>/`, `/services/`, `/about/`, `/contact/`.
  The former `/portfolio/…`, `/apps/…` and `/website-examples/` URLs are
  permanent redirects in the Amplify custom rules (`infra/amplify-hosting.yml`);
  Website Examples lives in Work → Concept builds (`/work/#concept-builds`).
  Internal links must use the final routes, never a redirecting one (the
  validator enforces this).
- Shell pages (`<body class="shell-page">`): Home, Work, Products, Services,
  About, Contact, the case-study and product detail pages via
  `CaseStudyLayout` / `ProductDetailLayout`, and 404. No page uses the old `main.css` / `interior.css` any more.
- The contact modal and `/contact/` share `ContactForm.astro` and one
  controller in `public/js/interior.js`. Do not change the submitted fields
  without a coordinated Worker change (Rob deploys the Worker).

## Stable URLs

Existing public URLs must keep working. Any route rename must ship with
permanent redirects for every old URL in the same change (as the 2026-11-12
`/portfolio/` → `/work/`, `/apps/` → `/products/` move did). Redirects live in
the Amplify custom rules, before the catch-all. Never silently break a URL.

## Git, deployment, and infrastructure

Rob handles git and releases. Unless explicitly instructed, agents must not:

- stage, commit, push, tag, or open PRs
- deploy (Amplify, GitHub Pages, Cloudflare/Wrangler). **A push to the
  `production` branch is a deployment:** Amplify auto-builds and publishes it.
- modify DNS or domain configuration
- modify cloud infrastructure or secrets

Before editing, run `git status --short` and `git diff --stat`, and preserve
pre-existing work.

Branches (2026-11-12): `production` holds the Astro site and deploys to AWS
Amplify on push. `main` holds the legacy hand-written site; GitHub Pages
still builds it at `dimension-eight-labs.github.io` (no custom domain). The
PWAs do not depend on `main` or on `dim8labs.com`. Do not merge into `main`
or change Pages settings without Rob's instruction; see
`docs/ARCHITECTURE.md` → Hosting.

## Validation before claiming done

1. `npm run build` (includes the static-output validator) succeeds.
2. `git diff --check` is clean; finish with `git status --short`.
3. Where routes or links changed: check generated routes in `dist/`, internal
   links, sitemap contents, and redirects.
4. Protected PWA path checks still pass and are not weakened.
5. If contact code changed: `node cloudflare/dim8-contact/test/worker.test.mjs`.

Be explicit about what kind of validation ran. **Never claim browser
verification when only a build, static inspection, or harness check occurred.**
State when browser/runtime validation was unavailable.

## Scope discipline

- Smallest correct change; no opportunistic refactors or redesigns.
- Report questions, risks, and alternatives instead of expanding scope.
- Stop at the authorized phase in `docs/SITE-DIRECTION.md`.
