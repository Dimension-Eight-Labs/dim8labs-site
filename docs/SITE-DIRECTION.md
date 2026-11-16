# DIM8 Labs website — site direction

Authoritative product and design direction for the DIM8 Labs website.
Approved by Rob; written November 2026.

Sources: Rob's current intent, the *DIM8 Labs Website Redesign Brief*
(Nov 11, 2026, kept outside this repository as design input), and the current
Astro site. Where the brief conflicts with this document, `AGENTS.md`, or
`docs/ARCHITECTURE.md`, **this repository's documents win**. The brief is not
deleted or rewritten; it remains useful source material for layout ideas.

## Objective

**Move DIM8 Labs from a personal portfolio/CV presentation to a real
engineering-company website.**

Before the redesign, the intro handed off to `/portfolio/` (now `/work/`), whose first content is "Rob Haag",
a résumé link, and a location. The first impression was a job applicant. The
redesign makes the first impression a company.

## Company-first hierarchy

1. **The company is the headline.** DIM8 Labs, what it builds, and the motto.
2. **The work demonstrates credibility.** Real engineering case studies and products.
3. **Rob's history explains the experience behind DIM8 Labs** — secondary, on About.

- Do not call Rob a founder. If a title is needed: **Owner & Principal Engineer**.
- No personal photo is planned. Do not require, placeholder, or design around one.

## Motto

Use verbatim, typically as three lines:

**We build serious things.  
We build ridiculous things.  
We build ridiculous things seriously.**

This is the conceptual framework for the company and the site. It maps onto
the kinds of work already on the site:

| Line | Frames | Examples today |
| --- | --- | --- |
| We build serious things. | Precision engineering and client-style work | AAC Time Bridge, website builds |
| We build ridiculous things. | Lab experiments and in-house products | Bathroom Clock V2, the games |
| We build ridiculous things seriously. | The method: real architecture, qualification, failure handling | Absurdly Accurate Clock |

The mapping is a starting point for copy, not fixed classification.

## Intended information architecture

| Section | Purpose | Current equivalent |
| --- | --- | --- |
| **Home** | Company front door: positioning, motto, what we build, featured work, CTA | `/` (Design Pass 1, under review) |
| **Work** | Engineering case studies and web builds that prove capability | `/work/` (concept builds included at `#concept-builds`) |
| **Products** | DIM8's own apps, with live PWA and source links | `/products/` |
| **Services** | What a client can engage DIM8 Labs to do | `/services/` |
| **About** | What DIM8 Labs is, why it exists, its roots, and the engineer behind it | `/about/` (the only résumé link) |
| **Contact** | Full-page contact using the existing secure form | `/contact/` plus the modal |

**Lab** (bench notes, experiments, video) is optional and later. It must not
block the redesign.

## Home

Conceptual flow, top to bottom (no visual styling is decided here):

1. Motto / positioning hero
2. What we build
3. Featured work
4. How we work
5. Products / from the lab
6. Capabilities
7. Start-a-project CTA
8. Footer

The positioning sentence is still a draft for Rob to approve. The brief's
draft ("independent engineering studio in Grove City, Ohio…") is a candidate,
not approved copy.

The intro stays as-is. Implemented in Design Pass 1: Home renders at `/` with
the intro as an overlay; after it (and for returning visitors) the visitor is
on Home, and the header logo links to `/` without replaying the intro.

## Work

- Portfolio evolves into **Work**.
- Preserve the existing engineering content — narratives, architecture
  diagrams, measured results — and reframe it as case studies (e.g. summary,
  spec sheet, outcome), without deleting depth.
- Website examples become **Web-tagged Work entries**.
- Do not imply concept builds were paid client engagements unless they were.
  Label them honestly (e.g. "Concept build") until Rob confirms otherwise.
- (Done in Design Pass 2: the old placeholder URL is now a redirect stub.) The temporary `/portfolio/projects/placeholder/` page was a layout test and
  should not be carried forward as content (its URL handling is a Phase 2 decision).

## Products

- Apps evolves into **Products**.
- Current products:
  - **DIM8 Solitaire: Klondike**
  - **Model 8 Pinball**
  - **Mem Block 8**
  - **M8TRX** (loyalty-card wallet; added 2026-11-16 at `/products/m8trx/`, Web/PWA only)
- Keep their live Play Now links, source links, and existing technical/product
  content. All of them run as independently hosted GitHub Pages PWAs under
  `dimension-eight-labs.github.io`; this site must never generate the legacy
  `/model8-pinball/` or `/mem-block-8/` paths, nor M8TRX's
  `/dim8-m8trx-loyalty-card/`.
- Describe Mem Block 8 on its own terms; never compare it to Tetris or other
  commercial games.
- "No ads. No accounts. No tracking." is an existing product principle worth
  keeping where it is true for each app.

## Services

Initial service categories (current direction, not final copy):

- Embedded prototypes & proof-of-concepts
- Firmware & device software
- Web applications & PWAs
- Small-business websites

Each should eventually link to relevant Work examples.

## About

Explain:

- what DIM8 Labs is
- why it exists
- technical history and company roots
- the meaning/character of the DIM8 identity (VFD, seven-segment `8`) where it helps
- the experience behind the company

Include a section for Rob Haag — **not** a "Founder" section and **no**
portrait. A short background plus **View résumé →** linking to
`/images/document-assets/Rob_Haag_Resume.pdf` is sufficient. Suggested heading:
**The engineer behind DIM8 Labs** (or another natural phrasing without
startup/founder branding). Title, if needed: **Owner & Principal Engineer**.

The résumé exists so visitors can see the professional history behind DIM8
Labs; it is not job-seeking material and should not appear prominently on Home
or Work.

## Contact

- Plan a full `/contact/` page reusing the existing secure form behavior
  (Turnstile, honeypot, Cloudflare Worker endpoint). Reuse, do not fork, the
  form logic.
- The modal remains as a quick-contact mechanism.
- Any extra fields (project type, budget/timeline) would require matching
  Worker validation changes; treat that as a separate decision.

## Voice

- Company copy generally uses **we**.
- Technical project history may keep first-person writing where it adds
  authenticity, e.g. framed as **Notes from the bench — Rob**.
- Do not sanitize the existing personality out of the site. Humor sits next
  to rigor.
- Prefer measurements, components, constraints, architecture, and concrete
  results over adjectives. No *synergy, cutting-edge, innovative solutions,
  digital transformation, world-class, best-in-class*.

## Social direction

- Current: GitHub (`https://github.com/Dimension-Eight-Labs`).
- Future: X, YouTube, Instagram.
- Render an account only after its real URL exists (add it to
  `socialProfiles` in `src/config/site.ts`). No placeholders, no dead icons.
- No LinkedIn. No Bluesky.

## URL migration

Done 2026-11-12 (Amplify 301 rules; table in `docs/ARCHITECTURE.md` →
Redirects):

- `/portfolio/` → `/work/`, and each `/portfolio/projects/<slug>/` → `/work/<slug>/`
- `/apps/` → `/products/`, and each `/apps/<product>/` → `/products/<product>/`
- `/website-examples/` → `/work/#concept-builds`

Future route changes follow the same rule: they
must preserve every old public URL through **permanent redirects**, shipped in
the same change as the move. No redesign pass may silently break an existing
URL. Redirects are Amplify custom rules (`infra/amplify-hosting.yml`) and must be
tested on the host; the build validator's route lists must be updated alongside.

The legacy `/model8-pinball/` and `/mem-block-8/` paths are not part of any
route migration and must not be redirected to detail pages.

## Phased redesign plan

**Phase 0 — Documentation** *(done)*
- `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/SITE-DIRECTION.md`
- Reconcile stale redesign-brief assumptions

**Phase 1 — Home + global design system** *(Design Pass 1 implemented; awaiting Rob's visual review)*
- Home page
- Header and footer presentation
- Typography, grid, cards, CTA system (design tokens)
- Review visually with Rob before propagating broadly

**Phase 2 — Work + Products** *(Design Pass 2: Work and Products redesigned in place on `/portfolio/` and `/apps/`, concept builds in Work; route moves and redirects deferred to the hosting cutover, since GitHub Pages cannot issue true permanent redirects)*
- New listing pages
- Shared cards
- Case-study and product templates
- Permanent redirects from old URLs

**Phase 3 — Services + About + Contact** *(Design Pass 3: implemented at `/services/`, `/about/`, `/contact/`; nav is Work · Products · Services · About; Website Examples left the nav)*
- Services page
- Company story
- Rob / résumé section
- Full contact page

**Phase 4 — Polish**
- Case-study structure, spec sheets *(Design Pass 4: all three case studies and all three product detail pages moved onto the shell system in place, with spec panels, evidence ledgers and previous/next navigation)*
- Filters, related projects
- Restrained motion (respecting `prefers-reduced-motion`)
- Optional Lab

Stop at the authorized phase; do not start the next one automatically.

## Explicit non-goals (at this stage)

- No founder branding
- No portrait requirement
- No fake or placeholder social profiles
- No generic agency redesign
- No deletion of valuable engineering content
- No PWA migration
- No Amplify production cutover
- No DNS changes

## Corrections to the redesign brief

The brief remains design input. These assumptions in it are superseded:

| Brief says | Current direction |
| --- | --- |
| `/apps/` has one app; Pinball and Mem Block 8 are "slots"/"In the lab" | All three products exist with detail pages and live PWAs |
| Keep "social placeholders for X, YouTube and Instagram" and show those icons | Only GitHub is confirmed; no placeholders; X/YouTube/Instagram only once real |
| About has a "Founder block: Rob, photo…" | No founder wording; no photo; "The engineer behind DIM8 Labs" with résumé link |
| Acceptance: "X, YouTube, Instagram and GitHub icons in footer and on Contact" | Only confirmed profiles render |
| Footer today has no visible socials | Footer renders GitHub from `src/config/site.ts` |
| `/products/solitaire/` with "slots for Pinball, Mem Block 8" | Product routes for all three; Play Now URLs unchanged |
| Lab in nav | Lab is optional/later; not required in Phase 1 nav |
| Positioning sentence and service list as written | Drafts; service categories above are current direction; copy needs Rob's approval |

## Decisions made in Design Pass 1 (open to Rob's review)

- **Home mechanism:** Home renders at `/`; the intro is an overlay on it.
- **Navigation labels:** future labels on current routes — Work → `/portfolio/`,
  Products → `/apps/`, plus transitional Website Examples. Services/About are
  added only when those pages exist.
- **Reduced motion:** ~~a first visit with reduced motion requested skips the
  intro~~ — superseded in the pre-deployment polish pass: the intro plays on a
  first visit regardless of `prefers-reduced-motion` (Rob's decision); Skip
  Intro is always available.
- **Website examples:** labeled "Concept build" on Home.

## Decisions made in Design Passes 2–3

- Work and Products redesigned in place; concept builds live in Work.
- Public product listings use availability language only ("Available").
- Services, About and Contact exist; About is the only page linking the
  résumé; Contact reuses the modal's form and Worker contract unchanged.

## Decisions made in Design Pass 4

- Detail pages stay on their existing URLs; no route changes or redirects.
- Case studies end on previous / next / All work + Start a project, not
  the large CTA band. Product pages lead with Play Now ↗ and Source ↗.
- First-person engineering narrative (Absurdly Accurate Clock) is kept in
  Rob's voice under "Notes from the bench — Rob".
- "Current state" sections separate hardware-recorded, host-tested and
  open items using only the evidence each page already stated.

## Decisions made in the pre-deployment polish pass

- `/website-examples/` and 404 moved onto the shell; every page now uses
  `system.css` and the legacy `main.css` / `interior.css` /
  `project-detail.css` / `website-examples.css` were deleted.
- Website Examples renders the same `conceptBuilds` as Work, labeled as
  self-initiated concept builds. The route stays, with no redirect.
- In-page links target sections (`DetailSection` `anchor`), not sticky
  headings, so `scroll-padding-top` clears the sticky header.
- The intro plays on a first visit regardless of `prefers-reduced-motion`
  (Rob's decision); the validator fails the build if the guard checks it again.
- Case-study spec panels dropped the "Type" row (it repeated the header).
  Evidence-ledger labels now read "Recorded on hardware" / "Host-tested" /
  "Not yet established", with Bathroom Clock's wording adapted to its evidence.

## Hosting status (2026-11-12)

The current site deploys to AWS Amplify (`dim8labs-site`, `us-east-1`)
from the GitHub branch `production` on every push, at
`https://production.d11qruc2e34e5d.amplifyapp.com/`. The PWAs moved to
GitHub Pages project sites under `dimension-eight-labs.github.io`
(2026-11-12), which removes the PWA-routing blocker. Attaching
`dim8labs.com` to Amplify is Rob's step; see `docs/ARCHITECTURE.md` → Hosting.

## Open decisions before hosting cutover

- **Copy sign-off (pre-deployment polish pass).** Home positioning, Services,
  About and the six detail pages were reviewed and tightened (see the pass's
  report); they still need Rob's final read. Long-form technical text on the
  case studies is unchanged.
- ~~**Route migration**~~ Done 2026-11-12: `/work/`, `/products/`,
  `/website-examples/` → `/work/#concept-builds`, with Amplify 301 redirects.
