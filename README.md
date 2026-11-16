# DIM8 Labs website

The static website for Dimension Eight Labs LLC, operating under the registered trade name DIM8 Labs. The public site is <https://dim8labs.com>.

## Project documentation

- `AGENTS.md` — rules for coding agents (identity, protected intro and PWA paths, git policy, validation).
- `docs/ARCHITECTURE.md` — current technical architecture, routes, metadata, contact, and hosting.
- `docs/SITE-DIRECTION.md` — approved company-first site direction and phased redesign plan.
- `docs/contact-email-stack.md` — contact form Worker and email delivery.

## Local development

Install dependencies and start Astro's development server:

```sh
npm ci
npm run dev
```

Create the production site with:

```sh
npm run build
```

Astro writes the static output to `dist/`.

## Architecture

- `src/pages/` defines the public routes. Astro is configured for static output with trailing-slash URLs.
- `src/layouts/` contains the shared document shell and metadata support.
- `src/components/` contains shared navigation, contact, portfolio, and app presentation components.
- `public/` contains the existing CSS, minimal client-side JavaScript, images, documents, and icons. Files are copied to `dist/` without image conversion or optimization.
- `cloudflare/dim8-contact/` contains the separately deployed contact-form Worker; it is not part of the Astro build.

The live Model 8 Pinball, Mem Block 8, M8TRX, and other DIM8 PWAs are independently deployed from their own repositories. This website only links to them.

## Production deployment

**Deploying: push to the `production` branch.** AWS Amplify (app `dim8labs-site`, `us-east-1`, branch `production`) auto-builds every push with `amplify.yml`: Node 24, `npm ci`, `npm run build`, publish `dist/`. It serves the result at `https://production.d11qruc2e34e5d.amplifyapp.com/`. The `main` branch holds the legacy site, which GitHub Pages builds at `https://dimension-eight-labs.github.io/` with no custom domain. Do not merge into `main` or change its Pages settings without Rob's instruction (see `docs/ARCHITECTURE.md` → Hosting). `scripts/deploy-amplify.sh` is a fallback for when the app has no Git connection. No SSR adapter or backend is required. The primary domain and canonical origin are `https://dim8labs.com`.

The product PWAs are hosted independently as GitHub Pages project sites, and Play Now links to them directly (URLs in `src/data/products.ts`):

- DIM8 Solitaire: Klondike: `https://dimension-eight-labs.github.io/klondike/`
- Model 8 Pinball: `https://dimension-eight-labs.github.io/model8-pinball/`
- Mem Block 8: `https://dimension-eight-labs.github.io/mem-block-8/`
- M8TRX: `https://dimension-eight-labs.github.io/dim8-m8trx-loyalty-card/`

The company site still never generates `/model8-pinball/`, `/mem-block-8/` or `/dim8-m8trx-loyalty-card/` (the validator enforces this), and no page may link to the retired `dim8labs.com/model8-pinball/`, `dim8labs.com/mem-block-8/` or `rhaag71.github.io/klondike/` URLs. Do not add a broad Amplify fallback that captures those prefixes.

The separate `https://dimensioneightlabs.com/` domain should eventually return a permanent redirect to `https://dim8labs.com/`. Configure that redirect at the domain/edge hosting layer after confirming ownership and TLS; it is not canonical and no DNS change is part of this repository setup.

Sitemap generation is configured in `astro.config.mjs` with `@astrojs/sitemap`. `public/robots.txt` advertises `https://dim8labs.com/sitemap-index.xml`. Canonical, Open Graph, X card, icon, and Organization/WebSite JSON-LD metadata live in `src/components/SiteMetadata.astro`; per-page titles and descriptions are set with each page's `SiteLayout` props.

The Amplify app (`dim8labs-site`, `us-east-1`, branch `production`) is provisioned from `infra/amplify-hosting.yml` and builds from Git (see above). It serves `https://dim8labs.com` and `https://www.dim8labs.com` (see `docs/ARCHITECTURE.md` → Hosting). `amplify.yml` and `customHttp.yml` hold the build spec and headers the Git build uses. The included CSP only denies framing; do not tighten script or connection policies without testing the inline intro and Cloudflare Turnstile/contact Worker flow. Immutable caching is limited to Astro's content-hashed `/_astro/` assets; public files should remain revalidatable unless their URLs are versioned.

### Production cutover checklist

- ~~Move the PWAs off this repository's Pages custom domain~~ Done 2026-11-12: all three are served under `dimension-eight-labs.github.io` and Play Now links there.
- ~~Redirect the retired `dim8labs.com/model8-pinball/` and `/mem-block-8/` URLs~~ Done 2026-11-12: explicit 301 prefix rules to the GitHub Pages apps.
- Decide when to retire this repository's Pages site (it still builds `main` at `dimension-eight-labs.github.io`) and make `production` the default branch.
- ~~Confirm Amplify's 404 handling~~ Unknown paths serve Home with HTTP 404 (rule `404-200` → `/index.html`, see `infra/amplify-hosting.yml`).
- ~~Route migration~~ Done 2026-11-12: `/work/`, `/products/`; old `/portfolio/`, `/apps/`, `/website-examples/` URLs 301 (table in `docs/ARCHITECTURE.md` → Redirects).
- Test the contact dialog, Turnstile, and Worker from `https://dim8labs.com`.
- ~~Associate `dim8labs.com` with Amplify~~ Done 2026-11-12 (apex + `www`). Open: decide whether `www` should 301 to the apex.
- ~~Import the `production` branch into the stack~~ Done 2026-11-12 (branch drift resolved). Known, intentional `SiteApp` drift remains; read `docs/ARCHITECTURE.md` → CloudFormation state before any stack change.
- Configure `dimensioneightlabs.com` as a permanent redirect to `https://dim8labs.com/`.
- Verify sitemap/robots, icons, page metadata, and Play Now links after cutover.
