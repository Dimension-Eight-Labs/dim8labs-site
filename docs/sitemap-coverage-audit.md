# Sitemap coverage audit — Phase 2 evidence (2026-12-11)

Regression protection for sitemap completeness, canonical consistency,
indexability and crawlable reachability. **No sitemap generation change was
made or needed.** This file records implementation, validation and independent
review evidence. No deployment has been performed.

## Baseline (verified before editing)

- Branch `production`, HEAD `6d3a1323b2d14fb96dd1346bb5f616d43e980c61`,
  `git status --short` and `git diff --stat` empty.
- Phase 1 (measured, recorded by the parent task): `src/pages` has 13
  canonical application routes plus `404` and the retired
  `/portfolio/projects/placeholder/` redirect stub. `dist/` additionally holds
  two standalone diagram HTML files copied from `public/images/interactive-diagrams/`.
  Both sitemap documents and all 13 live pages matched `dist/` byte for byte.

## Root-cause conclusion

No sitemap omission was reproduced. The fresh build lists all 13 application
routes, once each, and nothing else. The real gap was in the validator: it
required only seven fixed sitemap paths and merely checked that three case
study files existed, so a newly added page could silently be left out of the
sitemap, lose its canonical, gain `noindex` or become orphaned. A secondary
gap: the two diagram HTML files were indexable (no robots meta) although
they are supporting material, not destinations.

## What changed

| File | Change |
| --- | --- |
| `scripts/lib/site-coverage.mjs` (new) | Reusable audit: inventories generated HTML independently of the sitemap, classifies it by explicit policy (application page / intentional exclusion / supporting asset), checks sitemap membership, uniqueness and URL form, canonicals, robots meta, `robots.txt`, reachability from Home, and static `src/pages` routes against output. No fixed route list or count. After review: spec-following HTML tokenizer (effective head, inert content), `sax` XML parsing of sitemaps, RFC 9309 / Googlebot robots.txt groups. |
| `scripts/validate-static-output.mjs` | Calls the audit after the existing checks (all existing checks unchanged); fails the build listing every problem. Same `npm run build` integration. |
| `scripts/test/site-coverage.test.mjs` (new) | 52 negative/positive regression tests on tiny synthetic fixtures (Node `node:test`, no new dependency; 34 initial + 16 for the round-1 review blockers + 2 for the round-2 single-root finding). Each fixture lives in a fresh `$TMPDIR` directory removed in `finally`. |
| `package.json` | `"test": "node --test \"scripts/test/*.test.mjs\""`. No dependency or lockfile change. |
| `public/images/interactive-diagrams/*.html` (2) | Added `<meta name="robots" content="noindex">` (plus a one-line comment) in `<head>` only. URLs, content, links and behaviour unchanged. |
| `docs/ARCHITECTURE.md` | Replaced the stale "11 URLs" note; documented dynamic coverage, the indexing policy table and the new validator failures. |

Not changed: `astro.config.mjs`, sitemap generation, routes, navigation,
canonical origin, Amplify redirects/infra, dependencies.

Indexing policy: see `docs/ARCHITECTURE.md` → Metadata and SEO → Indexing
policy (canonical source: `defaultPolicy` in `scripts/lib/site-coverage.mjs`).

## RED → GREEN evidence (host, Node v24.18.0)

Tests were added in vertical slices against a stub that returned no errors;
each slice was run and failed on assertions before its implementation.

| Slice | Behaviour | RED (new tests failing) | GREEN (suite total) |
| --- | --- | --- | --- |
| 1 | Sitemap completeness, duplicates (also across files), unknown / redirect / excluded / supporting-asset URLs, non-canonical URL forms | 8 of 9 failed (split-sitemap positive test passed vacuously); first implementation then still failed 2 (duplicate wording, missing trailing-slash form check), fixed | 9/9 |
| 2 | Canonical missing (still classed as application page), wrong page, wrong origin / no trailing slash / relative, duplicate tags | 4 of 4 | 13/13 |
| 3 | App page with `noindex` (still required in sitemap), `none` / `googlebot`, excluded route or supporting asset without noindex, unclassified HTML, stale exclusion, `robots.txt` Disallow (group-aware) | 7 of 8 (indexable-directives guard passed as intended) | 21/21 |
| 4 | Orphan page; page linked only from excluded route / supporting asset; relative, absolute, query and fragment links; nofollow / other origin / `<link>` ignored | 3 of 4 (positive link-forms test passed vacuously) | 25/25 |
| 5 | Arbitrary future routes (`/services/…/`, `/articles/2027/…/`, `/products/new-thing/`) pass when wired and fail by name when omitted; static source route with no output; dynamic/partial/non-page sources ignored | 1 of 4 (future-route tests passed immediately because the inventory was already dist-derived; kept as guards) | 29/29 |
| 6 | Parser edges: attribute order, quoting, case, multi-line tags, HTML comments, `<loc>` whitespace and XML entities | 5 of 5 | 34/34 |

Real-build RED/GREEN: with the audit wired in, the validator run against the
existing Phase 1 `dist/` failed with exactly two errors
(`Supporting asset /images/interactive-diagrams/…html must carry robots
noindex.` for both diagrams). After adding the meta tags, the fresh build
passed.

## Independent review round 1: blockers and fixes

The first independent (Codex) review **failed** with four blockers. All four
were reproduced as failing tests before any fix.

| # | Blocker (as reported) | Fix |
| --- | --- | --- |
| 1 | Regex HTML parsing accepted inert or misplaced metadata: a diagram `noindex` only in a script string, `<template>` or the body passed; an application canonical in a script or the body passed; a quoted `>` in an attribute hid a real robots `noindex`. | Replaced the regex tag matcher with `scanHtml`, a compact tokenizer following the WHATWG tokenizer (quoted/unquoted attributes, comments, raw-text/RCDATA elements, `<template>` contents inert) plus a minimal head/body insertion-mode model. Supporting assets and exclusions now need a generic `<meta name="robots">` noindex/none **in the effective head**; canonicals count only in the effective head. Application `noindex` detection stays broad (robots or googlebot, anywhere active). |
| 2 | Reachability counted links in script strings, templates and quoted attributes and ignored page-level nofollow; a real `<a title='x > y'>` was missed. | Only active `<a href>` start tags from `scanHtml` count; none on a page whose robots/googlebot meta says `nofollow` or `none`; `rel=nofollow` anchors still skipped; first `<base href>` honoured. |
| 3 | `robots.txt`: only `*` groups were considered, so a Googlebot-specific Disallow slipped through; noindex pages could be blocked (noindex then unreadable). | `parseRobotsTxtGroups` / `effectiveRobotsRules`: groups of consecutive User-agent lines, merged groups naming the token, fallback to `*` only when none does. Checked for Googlebot and for `*`. Longest match wins, ties to Allow, `*` wildcard, trailing `$` (the old pattern escaper also failed to escape `$`). Exclusions and supporting assets must not be disallowed. |
| 4 | Sitemap regex accepted `<ignored><loc>…</loc></ignored>` as an entry; structure, roots and namespaces unchecked; index children trusted as arbitrary local paths. | `parseSitemapXml` (strict, namespace-aware `sax`): required `sitemapindex`/`urlset` root in the sitemaps.org 0.9 namespace, only `<sitemap>`/`<url>` children, exactly one `<loc>` per entry, only known sitemap fields, other-namespace extensions skipped with their content, malformed or empty XML reported (never thrown). `sitemapChildFile`: index children must be exactly `https://dim8labs.com/<name>.xml` (no query, fragment, credentials, sub-directory, dot segment or percent-encoding), present, not duplicated, not the index itself. |

Parser choice (measured by probes on Node v24.18.0, 2026-12-11). The parent
suggested the installed `@astrojs/compiler-rs` `parse`. It is an
Astro/JSX parser, not an HTML parser: it returned "Unexpected token" /
"Expected corresponding JSX closing tag" diagnostics for valid HTML such as
`<pre><code><span>if (x) {</span></code></pre>` (an unbalanced brace, which
is what a highlighted code sample in a future article produces), `<p>a<p>b`
(omitted end tag) and `<textarea><a href=…></textarea>`. Failing closed on
those diagnostics would break the build on valid future articles. The other
installed HTML parser, `ultrahtml`, mis-parsed `<meta name=robots …>`
(unquoted), `title='x > y'` and `<title>` text. Hence a small in-module
tokenizer (character state machine, not a tag regex). `sax` 1.6.1
(BlueOak-1.0.0) is already in `package-lock.json` via
`@astrojs/sitemap` → `sitemap` and via `svgo`; it is imported but not
declared in `package.json` (no dependency change was authorized). If a
future install stops hoisting it, the import fails and the build fails
loudly. Declaring it explicitly is a follow-up decision for Rob.

### Review round 1 RED → GREEN (host, Node v24.18.0)

16 tests were added (B1–B4 in the test file) and run against the unchanged
round-1 implementation: **15 of 16 failed**. The sixteenth (other-namespace
sitemap extensions such as `xhtml:link` and `image:image/image:loc` must be
allowed and not counted) passed because the old regex ignored them; it is
kept as a guard against an over-strict XML check.

| Group | Behaviour | RED | GREEN |
| --- | --- | --- | --- |
| B1 | Supporting-asset noindex only in script / head template / head noscript / title / body / after an implicit head end / googlebot-only is rejected; real head noindex with quoted `>`, implicit head, after `</head>` or after a template passes; quoted `>` cannot hide an app noindex; app canonical only in script / template / body is "no canonical"; inert copies do not count against an app page | 5 of 5 | 5/5 |
| B2 | Links in script strings, templates, quoted attributes, textarea, noscript, comments/style do not count; robots `nofollow`, googlebot `nofollow`, `none` stop a page's links; `<a title='x > y'>` and unquoted `href` count | 3 of 3 | 3/3 |
| B3 | Googlebot-specific Disallow (also case-insensitive, multi-agent group) reported; Googlebot-News group does not apply to Googlebot; fallback to `*` only without an own group; `*` still checked; longest match; `*` and `$`; blocked noindex asset / 404 reported | 4 of 4 | 4/4 |
| B4 | `<loc>` in a non-entry element; wrong root, no / wrong namespace, malformed, empty, nested index, two or zero `<loc>`; index as urlset, no namespace, stray loc, malformed, other origin, sub-directory, traversal, query, non-XML, missing, duplicate, self reference, no children; extension namespaces allowed | 3 of 4 | 4/4 |

The fix was implemented in one pass after recording RED; the full suite
then passed 50/50 with no further change.

Real-output cross-check (static, host): `scanHtml` was run over all 17 HTML
files of the fresh `dist/`. Active `<a href>` counts matched a naive count
on every file (no anchor dropped); every application page has exactly one
head canonical; the 4 noindex files (`404.html`, the placeholder stub, both
diagrams) carry head robots noindex; only `404.html` is page-level nofollow
(it is an exclusion and is not traversed). The two diagram files were not
changed in this round.

## Independent review round 2: single-root finding and fix

The Codex re-review confirmed the four round-1 blockers fixed and the 50
tests passing, and raised one remaining blocker: `parseSitemapXml` set
`sawRoot` but never rejected a **second root element**. Appending
`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"/>` after a valid
`sitemap-0.xml` produced malformed multiple-root XML that the production
validator accepted while reporting valid coverage. sax strict mode does not
enforce a single document element.

While probing the same well-formedness seam (host, Node v24.18.0): sax strict
already rejects non-whitespace text before the first tag ("Non-whitespace
before first tag") and after the root ("Text data outside of root node"), but
**accepts a CDATA section before or after the root**, which XML forbids.
Comments, processing instructions and whitespace outside the root are legal
and remain accepted.

Fix (`scripts/lib/site-coverage.mjs`, `parseSitemapXml` only): a top-level
start tag after the first root is reported as `not well-formed XML: second
root element <…> after the document element` (its contents are skipped, never
counted); a CDATA section with an empty element stack is reported as `not
well-formed XML: CDATA section outside the root element`. Both apply to the
sitemap index and child sitemaps (same parser).

Tests (2 added, 52 total):

| Test | Cases | RED | GREEN |
| --- | --- | --- | --- |
| Second root or stray text outside the root is reported | Child: second `<urlset>` root, second foreign root, trailing text, trailing CDATA, preamble text, preamble CDATA, whitespace-only trailing CDATA. Index: second `<sitemapindex>` root, second foreign root, trailing text, trailing CDATA, preamble text | Failed (second `<urlset>` root: no errors). After the single-root fix alone it still failed on trailing CDATA; the CDATA cases were confirmed accepted by a direct parser probe before the CDATA fix. Text cases passed throughout (sax), kept as guards | Pass |
| Comments, PIs and whitespace around the single root are allowed | Leading comment after the XML declaration, trailing comment + PI + whitespace | Pass (guard against an over-strict check) | Pass |

Suite: RED 51/52 pass, 1 fail; GREEN 52/52.

Real-output reproduction (host, scratch copy of only the HTML/XML/robots.txt
files of the existing `dist/`, 420 KiB, deleted afterwards): with the
reviewer's `<urlset …/>` appended to `sitemap-0.xml`, `auditSite` now returns
exactly one error: `sitemap-0.xml: not well-formed XML: second root element
<urlset> after the document element.` The unmodified `dist/` still validates.

No fresh build was run for round 2: only validation code and tests changed,
and the existing `dist/` was validated directly.

## Final verification

| Command | Result |
| --- | --- |
| `npm run build` (Node v24.18.0, fresh, after review fixes) | Pass; 15 pages built; validator: `Validated 13 sitemap URLs across 1 sitemap file(s); 13 application pages indexable, canonical, listed once and reachable from Home (17 HTML files, 15 static source routes).` No warnings in output. |
| `npm test` (after round-2 fix) | 52 tests, 52 pass, 0 fail |
| `node scripts/validate-static-output.mjs` (after round-2 fix, existing `dist/`) | Exit 0; same `Validated 13 sitemap URLs …` summary as above |
| `node cloudflare/dim8-contact/test/worker.test.mjs` | 9 tests, 9 pass, 0 fail |
| `git diff --check` | Clean |
| Leftover test fixtures in `$TMPDIR` | 0 |

All validation is host-side static inspection of build output. No browser,
crawler or live-site verification was performed.

## Final independent review and handoff

Final independent Codex verdict: **REVIEW PASSED**. No material blocker
remains within the approved scope. Codex verified the baseline, reproduced
single-root acceptance and second-root rejection for both the index and child
sitemaps, ran all 52 filesystem regression tests (52 pass, 0 fail), validated
the existing build and ran `git diff --check`. The original four findings
are covered by the passing regression suite. Final review was deliberately
bounded to the concrete findings and fixes, not an open-ended parser audit.

The parent independently ran a fresh Node v24.18.0 build after the first
review fixes, all then-current 50 tests, and all 9 Contact Worker tests; all
passed with no build warnings. The subsequent single-root change affects
validation code only, not generated artifacts. The final 52-test suite and
validator were rerun after that change. No browser testing or production
changes are claimed.

Git HEAD remains `6d3a1323b2d14fb96dd1346bb5f616d43e980c61` on
`production`; changes are unstaged. Main repository and implementation
location: `/home/rob/Projects/dim8labs-site` (no Cezar worktree). Application
package version remains `1.0.0`; no application behavior or release change
was made. No staging, commits, pushes, merges or deployment were performed.

Reproduce with the existing environment:

```sh
cd /home/rob/Projects/dim8labs-site
. "$HOME/.nvm/nvm.sh"
nvm use 24
npm run build
npm test
node cloudflare/dim8-contact/test/worker.test.mjs
git diff --check
```

Owner-controlled next step: review/integrate/deploy if desired, then retrieve
production `sitemap-index.xml` and every referenced child, repeat production
coverage/status/canonical/robots/link checks, and verify both diagram URLs
serve their new noindex directives. WWW-to-apex changes remain deferred.
Production indexability and Google indexing are not guaranteed by a local
build; the low-indexing cause in Search Console remains unestablished.

## Limitations

- The HTML tokenizer is deliberately partial, not a browser: script-data
  escape states (`<!-- <script>` inside a script), SVG/MathML foreign-content
  rules and character references beyond `&amp; &lt; &gt; &quot; &apos;` and
  numeric ones are not modelled. A tag left unterminated at end of file is
  dropped, as the spec does.
- HTTP `X-Robots-Tag` headers and host redirects are not visible in `dist/`.
- `robots.txt` is checked for Googlebot and `*` only; percent-encoding
  normalisation is limited to encoding non-ASCII pattern characters.
- `sax` is used as an undeclared, already-installed transitive package (see
  above).
- Reachability follows only static `<a href>` links between application
  pages; JavaScript-driven navigation is not modelled (by design: crawlers
  may not execute it).
- The Amplify redirects and the deferred www → apex redirect are host-side and
  not tested here.
