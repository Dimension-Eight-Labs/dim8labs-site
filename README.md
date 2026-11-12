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

The live Model 8 Pinball, Mem Block 8, and other DIM8 PWAs are independently deployed from their own repositories. This website only links to them.

## Production deployment

**Deploying: push to the `production` branch.** AWS Amplify (app `dim8labs-site`, `us-east-1`, branch `production`) auto-builds every push with `amplify.yml`: Node 24, `npm ci`, `npm run build`, publish `dist/`. It serves the result at `https://production.d11qruc2e34e5d.amplifyapp.com/`. The `main` branch still holds the legacy site that GitHub Pages serves at `dim8labs.com`, including the custom domain the two PWA paths rely on. Leave `main` and its Pages settings alone until the domain cutover (see `docs/ARCHITECTURE.md` → Hosting). `scripts/deploy-amplify.sh` is a fallback for when the app has no Git connection. No SSR adapter or backend is required. The primary domain and canonical origin are `https://dim8labs.com`.

Before connecting the production domain, decide how edge routing will preserve the independently hosted PWA paths, including `/model8-pinball/` and `/mem-block-8/`. Astro does not generate these paths, but a root deployment to Amplify would otherwise own requests for them. Configure the current authoritative edge/router to send those prefixes to their existing PWA origins, or migrate those PWA origins into an explicitly coordinated routing arrangement. Verify deep links, service-worker scopes, manifests, and asset requests for each PWA before changing traffic. Do not apply a broad Amplify fallback that captures these prefixes. Their current origin details are not encoded in this website repository, so routing targets must be confirmed with each PWA deployment before cutover.

The separate `https://dimensioneightlabs.com/` domain should eventually return a permanent redirect to `https://dim8labs.com/`. Configure that redirect at the domain/edge hosting layer after confirming ownership and TLS; it is not canonical and no DNS change is part of this repository setup.

Sitemap generation is configured in `astro.config.mjs` with `@astrojs/sitemap`. `public/robots.txt` advertises `https://dim8labs.com/sitemap-index.xml`. Canonical, Open Graph, X card, icon, and Organization/WebSite JSON-LD metadata live in `src/components/SiteMetadata.astro`; per-page titles and descriptions are set with each page's `SiteLayout` props.

The Amplify app (`dim8labs-site`, `us-east-1`, branch `production`) is provisioned from `infra/amplify-hosting.yml` and deployed manually with `scripts/deploy-amplify.sh`. It is live on its Amplify domain only; `dim8labs.com` is not attached (see `docs/ARCHITECTURE.md` → Hosting). `amplify.yml` and `customHttp.yml` hold the same build spec and headers for a later Git-connected build. The included CSP only denies framing; do not tighten script or connection policies without testing the inline intro and Cloudflare Turnstile/contact Worker flow. Immutable caching is limited to Astro's content-hashed `/_astro/` assets; public files should remain revalidatable unless their URLs are versioned.

### Production cutover checklist

- Both PWA paths are GitHub Pages project sites that rely on this repository's Pages custom domain (confirmed). Configure and test routing that keeps them live without this repository's Pages site before associating `dim8labs.com` with Amplify.
- Only then retire GitHub Pages here: disable Pages, and make `production` the default branch (or merge it into `main`).
- ~~Confirm Amplify's 404 handling~~ Verified on the Amplify domain: unknown paths serve `404.html` with HTTP 404 (rule `404-200`, see `infra/amplify-hosting.yml`).
- Test the contact dialog, Turnstile, and Worker from `https://dim8labs.com`.
- Associate `dim8labs.com` with Amplify and verify HTTPS/canonical redirects.
- Configure `dimensioneightlabs.com` as a permanent redirect to `https://dim8labs.com/`.
- Verify sitemap/robots, icons, page metadata, PWA deep links, and PWA service-worker updates after cutover.
