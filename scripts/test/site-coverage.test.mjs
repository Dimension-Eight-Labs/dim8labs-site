// Negative regression tests for scripts/lib/site-coverage.mjs (sitemap
// coverage, canonical consistency, indexability, reachability).
//
// Each test writes a tiny synthetic site (a handful of short HTML/XML files)
// into a fresh directory under $TMPDIR (os.tmpdir() honours TMPDIR), audits it
// and removes it in `finally`. No test reads or copies the real dist/.
//
// Run: npm test   (or: node --test "scripts/test/*.test.mjs")
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { auditSite, defaultPolicy } from "../lib/site-coverage.mjs";

const ORIGIN = defaultPolicy.origin;

// ---------------------------------------------------------------------------
// Fixture builders
// ---------------------------------------------------------------------------

/** Minimal HTML page. `canonical: null` omits the tag; `head` is raw extra head markup. */
function page({ route, canonical, robots, links = [], head = "", body = "" } = {}) {
  const canonicalHref = canonical === undefined ? `${ORIGIN}${route}` : canonical;
  return [
    "<!doctype html><html><head><title>t</title>",
    canonicalHref ? `<link rel="canonical" href="${canonicalHref}">` : "",
    robots ? `<meta name="robots" content="${robots}">` : "",
    head,
    "</head><body>",
    links.map((href) => `<a href="${href}">link</a>`).join(""),
    body,
    "</body></html>",
  ].join("");
}

/**
 * A valid miniature of the real site: five application pages, the two
 * intentional exclusions and one supporting HTML asset. Tests mutate it.
 */
function baseSpec() {
  return {
    pages: {
      "/": { links: ["/work/", "/products/", "/about/", "/images/diagram.html"] },
      "/work/": { links: ["/", "/work/case-a/"] },
      "/work/case-a/": { links: ["/work/"] },
      "/products/": { links: ["/"] },
      "/about/": { links: ["/"] },
      "/404.html": { canonical: null, robots: "noindex, nofollow", links: ["/work/"] },
      "/portfolio/projects/placeholder/": { canonical: `${ORIGIN}/work/`, robots: "noindex", links: ["/work/"] },
      "/images/diagram.html": { canonical: null, robots: "noindex" },
    },
    // One array per sitemap-N.xml document.
    sitemaps: [["/", "/work/", "/work/case-a/", "/products/", "/about/"].map((p) => `${ORIGIN}${p}`)],
    robotsTxt: `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap-index.xml\n`,
    // Source route files under src/pages; default mirrors the page routes.
    sourceFiles: null,
    extraFiles: {},
  };
}

function fileForRoute(route) {
  return route.endsWith("/") ? `${route.slice(1)}index.html` : route.slice(1);
}

function sourceFileForRoute(route) {
  if (route.startsWith("/images/")) return null; // copied from public/, not a page
  if (route === "/404.html") return "404.astro";
  return `${route.slice(1)}index.astro`;
}

function render(spec) {
  const files = {};
  for (const [route, options] of Object.entries(spec.pages)) {
    files[`dist/${fileForRoute(route)}`] = typeof options === "string" ? options : page({ route, ...options });
  }
  files["dist/sitemap-index.xml"] =
    '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    spec.sitemaps.map((_, i) => `<sitemap><loc>${ORIGIN}/sitemap-${i}.xml</loc></sitemap>`).join("") +
    "</sitemapindex>";
  spec.sitemaps.forEach((urls, i) => {
    files[`dist/sitemap-${i}.xml`] =
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map((url) => `<url><loc>${url}</loc></url>`).join("") +
      "</urlset>";
  });
  files["dist/robots.txt"] = spec.robotsTxt;
  const sources = spec.sourceFiles ?? Object.keys(spec.pages).map(sourceFileForRoute).filter(Boolean);
  for (const source of sources) files[`src/pages/${source}`] = "---\n---\n";
  Object.assign(files, spec.extraFiles);
  return files;
}

/** Writes the fixture under $TMPDIR, audits it, and always removes it. */
async function audit(spec) {
  const root = await mkdtemp(join(tmpdir(), "dim8-site-coverage-"));
  try {
    for (const [path, content] of Object.entries(render(spec))) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), content);
    }
    return await auditSite({ distDir: join(root, "dist"), pagesDir: join(root, "src/pages"), policy: defaultPolicy });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function assertClean(result) {
  assert.deepEqual(result.errors, [], `expected no errors, got:\n${result.errors.join("\n")}`);
}

function assertError(result, pattern) {
  assert.ok(
    result.errors.some((error) => pattern.test(error)),
    `expected an error matching ${pattern}, got:\n${result.errors.join("\n") || "(no errors)"}`,
  );
}

const url = (path) => `${ORIGIN}${path}`;

// ---------------------------------------------------------------------------
// Slice 1: sitemap coverage and uniqueness
// ---------------------------------------------------------------------------

test("valid miniature site passes", async () => {
  const result = await audit(baseSpec());
  assertClean(result);
  assert.equal(result.summary.applicationPages, 5);
  assert.equal(result.summary.sitemapUrls, 5);
});

test("application page missing from the sitemap is reported", async () => {
  const spec = baseSpec();
  spec.sitemaps[0] = spec.sitemaps[0].filter((u) => u !== url("/about/"));
  assertError(await audit(spec), /\/about\/.*missing from the sitemap/);
});

test("duplicate sitemap entry is reported, including across sitemap files", async () => {
  const spec = baseSpec();
  spec.sitemaps.push([url("/work/")]);
  assertError(await audit(spec), /duplicate.*\/work\//i);
});

test("complete coverage split across two sitemap files passes", async () => {
  const spec = baseSpec();
  const all = spec.sitemaps[0];
  spec.sitemaps = [all.slice(0, 2), all.slice(2)];
  assertClean(await audit(spec));
});

test("sitemap URL with no generated page is reported", async () => {
  const spec = baseSpec();
  spec.sitemaps[0].push(url("/services/"));
  assertError(await audit(spec), /\/services\/.*not a generated application page/);
});

test("redirected route in the sitemap is reported", async () => {
  const spec = baseSpec();
  spec.sitemaps[0].push(url("/apps/solitaire/"));
  assertError(await audit(spec), /\/apps\/solitaire\/.*redirect/);
});

test("intentionally excluded route in the sitemap is reported", async () => {
  const spec = baseSpec();
  spec.sitemaps[0].push(url("/404.html"));
  assertError(await audit(spec), /\/404\.html.*excluded/);
});

test("supporting HTML asset in the sitemap is reported", async () => {
  const spec = baseSpec();
  spec.sitemaps[0].push(url("/images/diagram.html"));
  assertError(await audit(spec), /\/images\/diagram\.html.*supporting asset/);
});

test("non-canonical sitemap URL forms are reported", async () => {
  for (const bad of ["https://www.dim8labs.com/about/", "http://dim8labs.com/about/", url("/about"), url("/about/?x=1")]) {
    const spec = baseSpec();
    spec.sitemaps[0] = spec.sitemaps[0].map((u) => (u === url("/about/") ? bad : u));
    const result = await audit(spec);
    assertError(result, /non-canonical sitemap URL/);
    assertError(result, /\/about\/.*missing from the sitemap/);
  }
});

// ---------------------------------------------------------------------------
// Slice 2: canonical consistency
// ---------------------------------------------------------------------------

test("application page without a canonical is reported, not excluded", async () => {
  const spec = baseSpec();
  spec.pages["/products/"].canonical = null;
  const result = await audit(spec);
  assertError(result, /\/products\/.*no canonical/);
  assert.equal(result.summary.applicationPages, 5);
});

test("canonical pointing at another page is reported", async () => {
  const spec = baseSpec();
  spec.pages["/about/"].canonical = url("/work/");
  assertError(await audit(spec), /\/about\/.*canonical.*\/work\/.*expected.*\/about\//);
});

test("canonical on a non-production origin or without the trailing slash is reported", async () => {
  for (const bad of ["https://www.dim8labs.com/about/", "http://dim8labs.com/about/", url("/about"), "/about/"]) {
    const spec = baseSpec();
    spec.pages["/about/"].canonical = bad;
    assertError(await audit(spec), /\/about\/.*canonical/);
  }
});

test("duplicate canonical tags are reported even when both are correct", async () => {
  const spec = baseSpec();
  spec.pages["/work/"].head = `<link rel="canonical" href="${url("/work/")}">`;
  assertError(await audit(spec), /\/work\/.*2 canonical/);
});

// ---------------------------------------------------------------------------
// Slice 3: indexability (robots meta, exclusions, supporting assets, robots.txt)
// ---------------------------------------------------------------------------

test("application page that acquires noindex is reported and still required in the sitemap", async () => {
  const spec = baseSpec();
  spec.pages["/about/"].robots = "noindex, nofollow";
  spec.sitemaps[0] = spec.sitemaps[0].filter((u) => u !== url("/about/"));
  const result = await audit(spec);
  assertError(result, /\/about\/.*noindex/);
  assertError(result, /\/about\/.*missing from the sitemap/);
});

test("robots 'none' and googlebot noindex count as noindex", async () => {
  for (const head of ['<meta name="robots" content="none">', '<meta name="googlebot" content="noindex">']) {
    const spec = baseSpec();
    spec.pages["/about/"].head = head;
    assertError(await audit(spec), /\/about\/.*noindex/);
  }
});

test("indexable robots directives on an application page pass", async () => {
  const spec = baseSpec();
  spec.pages["/about/"].robots = "index, follow, max-image-preview:large";
  assertClean(await audit(spec));
});

test("intentionally excluded route without noindex is reported", async () => {
  const spec = baseSpec();
  spec.pages["/404.html"].robots = undefined;
  assertError(await audit(spec), /\/404\.html.*must carry robots noindex/);
});

test("supporting HTML asset without noindex is reported", async () => {
  const spec = baseSpec();
  spec.pages["/images/diagram.html"].robots = undefined;
  assertError(await audit(spec), /\/images\/diagram\.html.*must carry robots noindex/);
});

test("unclassified standalone HTML file outside the supporting-asset prefixes is reported", async () => {
  const spec = baseSpec();
  spec.pages["/downloads/notes.html"] = { canonical: null, robots: "noindex" };
  assertError(await audit(spec), /\/downloads\/notes\.html.*unclassified/);
});

test("stale exclusion entry (route no longer generated) is reported", async () => {
  const spec = baseSpec();
  delete spec.pages["/portfolio/projects/placeholder/"];
  assertError(await audit(spec), /\/portfolio\/projects\/placeholder\/.*stale/);
});

test("robots.txt Disallow covering an application page is reported", async () => {
  const spec = baseSpec();
  spec.robotsTxt = `User-agent: *\nDisallow: /work/\n\nSitemap: ${ORIGIN}/sitemap-index.xml\n`;
  const result = await audit(spec);
  assertError(result, /robots\.txt.*\/work\/case-a\//);
  // Disallow rules for other crawlers do not block the general audience.
  spec.robotsTxt = `User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n`;
  assertClean(await audit(spec));
});

// ---------------------------------------------------------------------------
// Slice 4: crawlable internal reachability from Home
// ---------------------------------------------------------------------------

test("orphan application page (in sitemap, valid canonical, no inbound links) is reported", async () => {
  const spec = baseSpec();
  spec.pages["/work/"].links = ["/"];
  assertError(await audit(spec), /\/work\/case-a\/.*not reachable from Home/);
});

test("page linked only from an excluded route or a supporting asset is still an orphan", async () => {
  const spec = baseSpec();
  spec.pages["/work/"].links = ["/"];
  spec.pages["/404.html"].links = ["/work/case-a/"];
  spec.pages["/images/diagram.html"].links = ["/work/case-a/"];
  assertError(await audit(spec), /\/work\/case-a\/.*not reachable from Home/);
});

test("relative, absolute-origin, query and fragment links all count as crawlable", async () => {
  const spec = baseSpec();
  spec.pages["/"].links = ["work/", `${ORIGIN}/products/?ref=home`, "/about/#team"];
  spec.pages["/work/"].links = ["case-a/"];
  assertClean(await audit(spec));
});

test("rel=nofollow, other-origin and non-anchor links do not make a page reachable", async () => {
  const spec = baseSpec();
  spec.pages["/"].links = ["/work/", "/products/"];
  spec.pages["/"].body =
    '<a rel="nofollow" href="/about/">x</a><a href="https://www.dim8labs.com/about/">x</a><link rel="prefetch" href="/about/">';
  assertError(await audit(spec), /\/about\/.*not reachable from Home/);
});

// ---------------------------------------------------------------------------
// Slice 5: future routes (no fixed list or count) and source-route cross-check
// ---------------------------------------------------------------------------

function withFutureRoutes() {
  const spec = baseSpec();
  const future = ["/services/firmware-review/", "/articles/", "/articles/2027/a-very-serious-clock/", "/products/new-thing/"];
  spec.pages["/"].links.push("/services/firmware-review/", "/articles/", "/products/new-thing/");
  spec.pages["/articles/"] = { links: ["/articles/2027/a-very-serious-clock/"] };
  for (const route of future) spec.pages[route] ??= { links: ["/"] };
  spec.sitemaps[0].push(...future.map(url));
  return { spec, future };
}

test("arbitrary new services/products/articles that are fully wired pass", async () => {
  const { spec } = withFutureRoutes();
  const result = await audit(spec);
  assertClean(result);
  assert.equal(result.summary.applicationPages, 9);
});

test("arbitrary new route omitted from the sitemap is reported by name", async () => {
  const { spec } = withFutureRoutes();
  spec.sitemaps[0] = spec.sitemaps[0].filter((u) => u !== url("/articles/2027/a-very-serious-clock/"));
  assertError(await audit(spec), /\/articles\/2027\/a-very-serious-clock\/.*missing from the sitemap/);
});

test("static source route that produced no HTML is reported", async () => {
  const spec = baseSpec();
  spec.sourceFiles = [...Object.keys(spec.pages).map(sourceFileForRoute).filter(Boolean), "services/index.astro", "team.astro"];
  const result = await audit(spec);
  assertError(result, /src\/pages\/services\/index\.astro.*\/services\/.*no generated HTML/);
  assertError(result, /src\/pages\/team\.astro.*\/team\/.*no generated HTML/);
});

test("dynamic, partial and non-page source files are not treated as static routes", async () => {
  const spec = baseSpec();
  spec.sourceFiles = [
    ...Object.keys(spec.pages).map(sourceFileForRoute).filter(Boolean),
    "articles/[slug].astro",
    "[...rest]/index.astro",
    "_partial.astro",
    "_drafts/index.astro",
    "products/data.ts",
  ];
  assertClean(await audit(spec));
});

// ---------------------------------------------------------------------------
// Slice 6: parser edge cases
// ---------------------------------------------------------------------------

test("noindex is detected regardless of attribute order, quoting and case", async () => {
  for (const head of [
    '<meta content="noindex" name="robots">',
    "<meta name='robots' content='NOINDEX, follow'>",
    '<META NAME="Robots" CONTENT="noindex" />',
    '<meta data-x="1"\n  name="robots"\n  content="nofollow,noindex">',
  ]) {
    const spec = baseSpec();
    spec.pages["/about/"].head = head;
    assertError(await audit(spec), /\/about\/.*noindex/);
  }
});

test("canonical is detected regardless of attribute order, quoting and case", async () => {
  for (const tag of [
    `<link href="${url("/www-wrong/")}" rel="canonical">`,
    `<link rel='canonical' href='${url("/www-wrong/")}'>`,
    `<LINK REL="Canonical" HREF="${url("/www-wrong/")}" />`,
  ]) {
    const spec = baseSpec();
    spec.pages["/about/"].canonical = null;
    spec.pages["/about/"].head = tag;
    assertError(await audit(spec), /\/about\/.*canonical is .*\/www-wrong\//);
  }
});

test("markup inside HTML comments is ignored", async () => {
  const spec = baseSpec();
  spec.pages["/about/"].head = '<!-- <meta name="robots" content="noindex"> <link rel="canonical" href="/x/"> -->';
  assertClean(await audit(spec));
  const orphan = baseSpec();
  orphan.pages["/work/"].links = ["/"];
  orphan.pages["/work/"].body = '<!-- <a href="/work/case-a/">old link</a> -->';
  assertError(await audit(orphan), /\/work\/case-a\/.*not reachable/);
});

test("anchor attribute order and single quotes do not hide crawlable links", async () => {
  const spec = baseSpec();
  spec.pages["/"].links = [];
  spec.pages["/"].body =
    "<a class='x' href='/work/'>w</a><A HREF=\"/products/\">p</A><a\n  data-y=\"1\"\n  href=\"/about/\"\n>a</a>";
  assertClean(await audit(spec));
});

test("sitemap <loc> whitespace and XML entities are normalised", async () => {
  const spec = baseSpec();
  spec.sitemaps[0] = spec.sitemaps[0].map((u) => (u === url("/about/") ? `\n    ${u}\n  ` : u));
  assertClean(await audit(spec));
  const entity = baseSpec();
  entity.pages["/"].links.push("/q&a/");
  entity.pages["/q&a/"] = { canonical: url("/q&amp;a/"), links: ["/"] };
  entity.sitemaps[0].push(url("/q&amp;a/"));
  assertClean(await audit(entity));
});

// ---------------------------------------------------------------------------
// Review blockers (independent review, 2026-12-11). Each group was added
// failing (RED) before the fix; see docs/sitemap-coverage-audit.md.
// ---------------------------------------------------------------------------

function assertNoError(result, pattern) {
  const hit = result.errors.filter((error) => pattern.test(error));
  assert.deepEqual(hit, [], `expected no error matching ${pattern}, got:\n${hit.join("\n")}`);
}

const DIAGRAM = "/images/diagram.html";
const SM_NS = "http://www.sitemaps.org/schemas/sitemap/0.9";
const urlsetXml = (inner, attrs = `xmlns="${SM_NS}"`) => `<?xml version="1.0" encoding="UTF-8"?><urlset ${attrs}>${inner}</urlset>`;
const urlEntries = (paths) => paths.map((p) => `<url><loc>${url(p)}</loc></url>`).join("");
const ALL = ["/", "/work/", "/work/case-a/", "/products/", "/about/"];
const indexXml = (locs, attrs = `xmlns="${SM_NS}"`) =>
  `<?xml version="1.0" encoding="UTF-8"?><sitemapindex ${attrs}>${locs.map((l) => `<sitemap><loc>${l}</loc></sitemap>`).join("")}</sitemapindex>`;

// Blocker 1: robots/canonical metadata must come from the effective <head>,
// never from inert script/template/raw text or the body.

test("B1: supporting asset noindex only in inert markup, the body or a googlebot-only meta is rejected", async () => {
  const cases = {
    "script string": `<!doctype html><html><head><script>var s='<meta name="robots" content="noindex">';</script></head><body></body></html>`,
    "head template": `<!doctype html><html><head><template><meta name="robots" content="noindex"></template></head><body></body></html>`,
    "head noscript": `<!doctype html><html><head><noscript><meta name="robots" content="noindex"></noscript></head><body></body></html>`,
    "title text": `<!doctype html><html><head><title><meta name="robots" content="noindex"></title></head><body></body></html>`,
    body: `<!doctype html><html><head><title>t</title></head><body><meta name="robots" content="noindex"></body></html>`,
    "head ended implicitly by <img>": `<!doctype html><html><head><img src="x.png"><meta name="robots" content="noindex"></head><body></body></html>`,
    "googlebot only": `<!doctype html><html><head><meta name="googlebot" content="noindex"></head><body></body></html>`,
  };
  for (const [label, html] of Object.entries(cases)) {
    const spec = baseSpec();
    spec.pages[DIAGRAM] = html;
    assertError(await audit(spec), new RegExp(`${DIAGRAM.replace(/\./g, "\\.")}.*must carry robots noindex`), label);
  }
});

test("B1: real head noindex passes for a supporting asset (quoted '>', implicit head, after </head>)", async () => {
  for (const html of [
    `<!doctype html><html><head><meta data-note="a > b" name="robots" content="noindex"></head><body></body></html>`,
    `<!doctype html><meta charset=utf-8><meta name=robots content=noindex><title>t</title><p>diagram`,
    `<!doctype html><html><head><title>t</title></head>\n<meta name="robots" content="noindex"><body></body></html>`,
    `<!doctype html><html><head><template><div></div></template><meta name="robots" content="none"></head><body></body></html>`,
  ]) {
    const spec = baseSpec();
    spec.pages[DIAGRAM] = html;
    assertClean(await audit(spec));
  }
});

test("B1: a quoted '>' in a robots meta attribute does not hide an application page noindex", async () => {
  const spec = baseSpec();
  spec.pages["/about/"].head = '<meta data-x="a > b" name="robots" content="noindex">';
  assertError(await audit(spec), /\/about\/.*noindex/);
});

test("B1: application canonical only in a script string, template or the body is not a canonical", async () => {
  for (const [where, markup] of [
    ["head", `<script>document.write('<link rel="canonical" href="${url("/about/")}">')</script>`],
    ["head", `<template><link rel="canonical" href="${url("/about/")}"></template>`],
    ["body", `<link rel="canonical" href="${url("/about/")}">`],
  ]) {
    const spec = baseSpec();
    spec.pages["/about/"].canonical = null;
    spec.pages["/about/"][where] = markup;
    assertError(await audit(spec), /\/about\/.*no canonical/);
  }
});

test("B1: inert copies of canonical/noindex do not count against an application page", async () => {
  const spec = baseSpec();
  spec.pages["/about/"].head =
    `<script>const tpl = '<link rel="canonical" href="${url("/other/")}"><meta name="robots" content="noindex">';</script>` +
    `<template><meta name="robots" content="noindex"></template>`;
  assertClean(await audit(spec));
});

// Blocker 2: only real, active anchors on followable pages are crawl paths.

test("B2: links inside script strings, templates, quoted attributes or raw text do not make a page reachable", async () => {
  for (const body of [
    `<script>nav.innerHTML = '<a href="/about/">About</a>';</script>`,
    `<template><a href="/about/">About</a></template>`,
    `<div data-html='<a href="/about/">About</a>'></div>`,
    `<textarea><a href="/about/">About</a></textarea>`,
    `<noscript><a href="/about/">About</a></noscript>`,
    `<!-- <a href="/about/"> --><style>a[href="/about/"]{}</style>`,
  ]) {
    const spec = baseSpec();
    spec.pages["/"].links = ["/work/", "/products/"];
    spec.pages["/"].body = body;
    assertError(await audit(spec), /\/about\/.*not reachable from Home/, body);
  }
});

test("B2: page-level robots/googlebot nofollow (or none) stops links on that page counting", async () => {
  for (const head of [
    '<meta name="robots" content="nofollow">',
    '<meta name="googlebot" content="index, nofollow">',
    '<meta name="robots" content="none">',
  ]) {
    const spec = baseSpec();
    spec.pages["/work/"].head = head;
    const result = await audit(spec);
    assertError(result, /\/work\/case-a\/.*not reachable from Home/, head);
  }
});

test("B2: real anchors with '>' in a quoted attribute or unquoted href are crawlable", async () => {
  const spec = baseSpec();
  spec.pages["/"].links = ["/work/", "/products/"];
  spec.pages["/"].body = `<a title='x > y' href="/about/">About</a>`;
  assertClean(await audit(spec));
  const unquoted = baseSpec();
  unquoted.pages["/"].links = ["/work/", "/products/"];
  unquoted.pages["/"].body = `<p>Read <a class=x href=/about/>about</a>`;
  assertClean(await audit(unquoted));
});

// Blocker 3: robots.txt is evaluated for Googlebot's effective group
// (falling back to *) as well as for *; noindex-reliant HTML stays crawlable.

test("B3: a Googlebot-specific Disallow is reported even when * allows everything", async () => {
  for (const robotsTxt of [
    "User-agent: Googlebot\nDisallow: /work/\n\nUser-agent: *\nAllow: /\n",
    "User-agent: *\nAllow: /\n\nUser-agent: bingbot\nUser-agent: GoogleBot\nDisallow: /work/\n",
  ]) {
    const spec = baseSpec();
    spec.robotsTxt = robotsTxt;
    assertError(await audit(spec), /robots\.txt.*\/work\/case-a\/.*Googlebot/i, robotsTxt);
  }
});

test("B3: Googlebot falls back to * only when it has no group of its own; * is still checked", async () => {
  const fallback = baseSpec();
  fallback.robotsTxt = "User-agent: Googlebot-News\nDisallow: /\n\nUser-agent: *\nDisallow: /about/\n";
  const result = await audit(fallback);
  assertError(result, /robots\.txt.*\/about\/.*Googlebot/i);
  assertError(result, /robots\.txt.*\/about\/.*User-agent: \*/);
  assertNoError(result, /robots\.txt.*\/work\//);
  const ownGroup = baseSpec();
  ownGroup.robotsTxt = "User-agent: Googlebot\nAllow: /\n\nUser-agent: *\nDisallow: /about/\n";
  const own = await audit(ownGroup);
  assertNoError(own, /robots\.txt.*Googlebot/i);
  assertError(own, /robots\.txt.*\/about\/.*User-agent: \*/);
});

test("B3: longest match wins; '*' and '$' patterns are honoured", async () => {
  const longest = baseSpec();
  longest.robotsTxt = "User-agent: *\nDisallow: /work/\nAllow: /work/case-a/\n";
  const result = await audit(longest);
  assertError(result, /robots\.txt.*\/work\/ /);
  assertNoError(result, /robots\.txt.*\/work\/case-a\//);
  const wildcard = baseSpec();
  wildcard.robotsTxt = "User-agent: *\nDisallow: /*-a/$\nDisallow: /pro*s/\nDisallow: /about$\n";
  const wild = await audit(wildcard);
  assertError(wild, /robots\.txt.*\/work\/case-a\//);
  assertError(wild, /robots\.txt.*\/products\//);
  assertNoError(wild, /robots\.txt.*\/about\//);
});

test("B3: robots.txt must not block noindex supporting assets or exclusions (crawlers must read the noindex)", async () => {
  const spec = baseSpec();
  spec.robotsTxt = "User-agent: Googlebot\nDisallow: /images/\nDisallow: /404.html\n\nUser-agent: *\nAllow: /\n";
  const result = await audit(spec);
  assertError(result, /robots\.txt.*\/images\/diagram\.html.*crawlable/);
  assertError(result, /robots\.txt.*\/404\.html.*crawlable/);
});

// Blocker 4: sitemap XML structure (index + children) is validated; only
// <loc> in real <sitemap>/<url> entries counts.

test("B4: <loc> outside a real <url> entry is not counted and is reported", async () => {
  const spec = baseSpec();
  spec.extraFiles["dist/sitemap-0.xml"] = urlsetXml(urlEntries(ALL.filter((p) => p !== "/about/")) + `<ignored><loc>${url("/about/")}</loc></ignored>`);
  const result = await audit(spec);
  assertError(result, /sitemap-0\.xml.*ignored/);
  assertError(result, /\/about\/.*missing from the sitemap/);
});

test("B4: wrong roots, missing namespaces, malformed XML and bad <url> entries are reported", async () => {
  const cases = {
    "wrong root": `<?xml version="1.0"?><pages xmlns="${SM_NS}">${urlEntries(ALL)}</pages>`,
    "no namespace": urlsetXml(urlEntries(ALL), ""),
    "wrong namespace": urlsetXml(urlEntries(ALL), 'xmlns="http://example.com/ns"'),
    malformed: urlsetXml(urlEntries(ALL)).replace("</urlset>", ""),
    "nested index": indexXml([url("/sitemap-1.xml")]),
    "two locs": urlsetXml(urlEntries(ALL).replace("</loc></url>", `</loc><loc>${url("/x/")}</loc></url>`)),
    "no loc": urlsetXml(urlEntries(ALL) + "<url><lastmod>2026-01-01</lastmod></url>"),
    empty: "",
  };
  for (const [label, xml] of Object.entries(cases)) {
    const spec = baseSpec();
    spec.extraFiles["dist/sitemap-0.xml"] = xml;
    assertError(await audit(spec), /sitemap-0\.xml/, label);
  }
});

test("B4: sitemap index structure and child locations are validated", async () => {
  const cases = {
    "urlset as index": urlsetXml(`<url><loc>${url("/sitemap-0.xml")}</loc></url>`),
    "no namespace": indexXml([url("/sitemap-0.xml")], ""),
    "stray loc": indexXml([url("/sitemap-0.xml")]).replace("</sitemapindex>", `<other><loc>${url("/sitemap-9.xml")}</loc></other></sitemapindex>`),
    malformed: indexXml([url("/sitemap-0.xml")]).replace("</sitemapindex>", "<sitemap>"),
    "other origin": indexXml([url("/sitemap-0.xml"), "https://evil.example/sitemap-0.xml"]),
    "sub-directory": indexXml([url("/sitemap-0.xml"), url("/nested/sitemap-0.xml")]),
    traversal: indexXml([url("/sitemap-0.xml"), `${ORIGIN}/../src/sitemap-0.xml`]),
    "query string": indexXml([url("/sitemap-0.xml?x=1")]),
    "not xml": indexXml([url("/sitemap-0.xml"), url("/index.html")]),
    missing: indexXml([url("/sitemap-0.xml"), url("/sitemap-7.xml")]),
    duplicate: indexXml([url("/sitemap-0.xml"), url("/sitemap-0.xml")]),
    "self reference": indexXml([url("/sitemap-0.xml"), url("/sitemap-index.xml")]),
    "no children": indexXml([]),
  };
  for (const [label, xml] of Object.entries(cases)) {
    const spec = baseSpec();
    spec.extraFiles["dist/sitemap-index.xml"] = xml;
    assertError(await audit(spec), /sitemap-index\.xml/, label);
  }
});

// Review finding 2: XML allows exactly one root element; sax strict mode does
// not enforce that, so a second root after a valid document must be rejected.
// Stray text before/after the root is rejected by sax itself; locked here too.

test("B4: a second root element or stray text outside the root is reported (index and child)", async () => {
  const childCases = {
    "second urlset root": urlsetXml(urlEntries(ALL)) + `<urlset xmlns="${SM_NS}"/>`,
    "second foreign root": urlsetXml(urlEntries(ALL)) + "<other/>",
    "trailing text": urlsetXml(urlEntries(ALL)) + "junk",
    "trailing cdata": urlsetXml(urlEntries(ALL)) + "<![CDATA[junk]]>",
    "preamble text": "junk" + urlsetXml(urlEntries(ALL)),
    "preamble cdata": urlsetXml(urlEntries(ALL)).replace("?><urlset", "?><![CDATA[junk]]><urlset"),
    "whitespace-only trailing cdata": urlsetXml(urlEntries(ALL)) + "<![CDATA[ ]]>",
  };
  for (const [label, xml] of Object.entries(childCases)) {
    const spec = baseSpec();
    spec.extraFiles["dist/sitemap-0.xml"] = xml;
    assertError(await audit(spec), /sitemap-0\.xml/, label);
  }
  const indexCases = {
    "second index root": indexXml([url("/sitemap-0.xml")]) + `<sitemapindex xmlns="${SM_NS}"/>`,
    "second foreign root": indexXml([url("/sitemap-0.xml")]) + "<other/>",
    "trailing text": indexXml([url("/sitemap-0.xml")]) + "junk",
    "trailing cdata": indexXml([url("/sitemap-0.xml")]) + "<![CDATA[junk]]>",
    "preamble text": "junk" + indexXml([url("/sitemap-0.xml")]),
  };
  for (const [label, xml] of Object.entries(indexCases)) {
    const spec = baseSpec();
    spec.extraFiles["dist/sitemap-index.xml"] = xml;
    assertError(await audit(spec), /sitemap-index\.xml/, label);
  }
});

test("B4: comments, processing instructions and whitespace around the single root are allowed", async () => {
  const spec = baseSpec();
  spec.extraFiles["dist/sitemap-0.xml"] = urlsetXml(urlEntries(ALL)).replace("?><urlset", "?>\n<!-- lead -->\n<urlset") +"\n<!-- trail --><?pi x?>\n";
  assertClean(await audit(spec));
});

test("B4: extension elements in other namespaces are allowed and their URLs are not page entries", async () => {
  const spec = baseSpec();
  spec.extraFiles["dist/sitemap-0.xml"] = urlsetXml(
    ALL.map(
      (p) =>
        `<url><loc>${url(p)}</loc><lastmod>2026-12-11</lastmod><xhtml:link rel="alternate" hreflang="en" href="${url(p)}"/>` +
        `<image:image><image:loc>${url("/images/x.png")}</image:loc></image:image></url>`,
    ).join(""),
    `xmlns="${SM_NS}" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`,
  );
  assertClean(await audit(spec));
});
