// Site coverage audit: sitemap completeness, canonical consistency,
// indexability and crawlable reachability for the static build in dist/.
//
// Why this exists: @astrojs/sitemap derives the sitemap from Astro's own route
// list, so a sitemap/route mismatch would not show up in the build. This
// module inventories the generated HTML *independently of the sitemap* and
// classifies every file with an explicit policy:
//
//   application page    every generated route not listed below. Must be
//                       indexable, carry exactly one self-referencing
//                       canonical in its effective <head>, appear in the
//                       sitemap exactly once, not be blocked by robots.txt
//                       and be reachable from Home through real, followable
//                       <a href> links.
//   intentional exclusion  listed in policy.excludedRoutes with a reason.
//   supporting asset    HTML under policy.supportingAssetPrefixes (standalone
//                       files copied from public/, e.g. interactive diagrams).
//                       Both must carry <meta name="robots" content="noindex">
//                       in the effective <head>, stay out of the sitemap and
//                       stay crawlable in robots.txt (a blocked page's noindex
//                       is never read).
//
// Anything else is an error. In particular an application page that acquires
// noindex or loses its canonical is reported, never silently reclassified as
// excluded. No route list or route count is hard-coded: new services,
// products, case studies or articles are covered as soon as they are built.
//
// Used by scripts/validate-static-output.mjs (build gate) and the tests in
// scripts/test/site-coverage.test.mjs. Uses Node built-ins and the already
// installed sax XML parser (see the sitemap section for why).
import { readdir, readFile } from "node:fs/promises";
import { join, sep } from "node:path";
import sax from "sax";

export const defaultPolicy = {
  origin: "https://dim8labs.com",
  // Generated routes that are intentionally not indexable. Keep reasons
  // current; a listed route that is no longer generated is reported as stale.
  excludedRoutes: {
    "/404.html": "error page (noindex); not a destination",
    "/portfolio/projects/placeholder/": "retired pre-Astro URL kept as a noindex redirect stub",
  },
  // Standalone HTML copied verbatim from public/ (not Astro pages). Linked
  // from case studies; they are supporting material, not search destinations.
  supportingAssetPrefixes: ["/images/"],
  // Old routes served as permanent redirects by the Amplify custom rules.
  redirectedRoutePrefixes: ["/portfolio/", "/apps/", "/website-examples/"],
  // robots.txt audiences checked: Googlebot's effective group (its own
  // groups, else "*") and the general "*" audience the sitemap is for.
  robotsCrawlers: ["googlebot", "*"],
};

// ---------------------------------------------------------------------------
// Character references
// ---------------------------------------------------------------------------

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Decodes named (amp/lt/gt/quot/apos) and numeric character references. */
export function decodeEntities(text) {
  return text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (match, hex, dec, name) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    if (dec) return String.fromCodePoint(Number(dec));
    return entities[name.toLowerCase()] ?? match;
  });
}

// ---------------------------------------------------------------------------
// HTML scanning
//
// A compact tokenizer following the WHATWG HTML tokenizer for the parts that
// decide where metadata and links really are, plus a minimal model of the
// tree builder's head/body insertion modes. Why not an installed parser:
// @astrojs/compiler-rs parses Astro/JSX, not HTML (probed 2026-12-11: it
// rejects valid HTML such as an unbalanced "{" in a highlighted code block,
// an omitted </p> or markup inside <textarea>, which future articles would
// hit), and ultrahtml mis-parses unquoted attributes, "x > y" in quoted
// values and <title> text. No new dependency was approved.
//
// Handled: quoted/unquoted attributes containing ">", attribute order and
// case, comments (including <!--> and --!>), doctype/bogus comments, raw-text
// and RCDATA elements whose content is never markup (script, style, textarea,
// title, xmp, iframe, noembed, noframes, noscript as with scripting enabled,
// plaintext), <template> contents (inert: not part of the document), and the
// effective <head>: explicit or implied, ended by </head>, <body>, any
// non-head start tag or non-whitespace text; head-content tags between
// </head> and the body still go into the head, as the spec requires.
// Not modelled: script-data escape states (<!-- <script> inside a script),
// SVG/MathML foreign-content parsing rules, character references beyond the
// named set in decodeEntities, and HTTP X-Robots-Tag headers (host side).
// ---------------------------------------------------------------------------

const RAW_TEXT_ELEMENTS = new Set(["script", "style", "textarea", "title", "xmp", "iframe", "noembed", "noframes", "noscript"]);
const HEAD_CONTENT_ELEMENTS = new Set(["base", "basefont", "bgsound", "link", "meta", "noframes", "script", "style", "template", "title", "noscript"]);
const RECORDED_ELEMENTS = new Set(["a", "base", "link", "meta"]);
const isWhitespace = (char) => char === " " || char === "\t" || char === "\n" || char === "\f" || char === "\r";
const isAsciiAlpha = (char) => char !== undefined && /[a-z]/i.test(char);

/**
 * Reads a start or end tag beginning at `i` (the first tag-name character).
 * Returns { name, attributes, end } or null when the input ends inside the
 * tag (the spec drops such a tag).
 */
function readTag(html, i) {
  const n = html.length;
  let j = i;
  while (j < n && !isWhitespace(html[j]) && html[j] !== "/" && html[j] !== ">") j++;
  const name = html.slice(i, j).toLowerCase();
  const attributes = Object.create(null);
  for (;;) {
    while (j < n && (isWhitespace(html[j]) || html[j] === "/")) j++;
    if (j >= n) return null;
    if (html[j] === ">") return { name, attributes, end: j + 1 };
    let k = html[j] === "=" ? j + 1 : j; // a leading "=" belongs to the name
    while (k < n && !isWhitespace(html[k]) && html[k] !== "/" && html[k] !== ">" && html[k] !== "=") k++;
    const attributeName = html.slice(j, k).toLowerCase();
    j = k;
    while (j < n && isWhitespace(html[j])) j++;
    let value = "";
    if (html[j] === "=") {
      j++;
      while (j < n && isWhitespace(html[j])) j++;
      if (html[j] === '"' || html[j] === "'") {
        const close = html.indexOf(html[j], j + 1);
        if (close < 0) return null;
        value = html.slice(j + 1, close);
        j = close + 1;
      } else {
        k = j;
        while (k < n && !isWhitespace(html[k]) && html[k] !== ">") k++;
        value = html.slice(j, k);
        j = k;
      }
    }
    if (!Object.hasOwn(attributes, attributeName)) attributes[attributeName] = decodeEntities(value);
  }
}

/** Index of the "<" of the end tag closing raw-text element `name`, or the input length. */
function rawTextEnd(html, i, name) {
  const pattern = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])`, "gi");
  pattern.lastIndex = i;
  const match = pattern.exec(html);
  return match ? match.index : html.length;
}

function skipPast(html, i, terminator) {
  const close = html.indexOf(terminator, i);
  return close < 0 ? html.length : close + terminator.length;
}

/**
 * Scans an HTML document and returns the active <a>, <base>, <link> and
 * <meta> start tags as { name, attributes, inHead }. Tags inside comments,
 * raw text or <template> contents are not returned. `inHead` is true when
 * the tag lands in the document's effective <head>.
 */
export function scanHtml(html) {
  const tags = [];
  const n = html.length;
  // before-head -> in-head -> after-head -> body (insertion modes, simplified)
  let phase = "before-head";
  let templateDepth = 0;
  const active = () => templateDepth === 0;

  const onText = (text) => {
    if (active() && phase !== "body" && [...text].some((char) => !isWhitespace(char))) phase = "body";
  };
  const onStartTag = ({ name, attributes }) => {
    if (!active()) {
      if (name === "template") templateDepth++;
      return;
    }
    if (phase !== "body") {
      if (name === "html") return;
      if (name === "head") {
        if (phase === "before-head") phase = "in-head";
        return;
      }
      if (!HEAD_CONTENT_ELEMENTS.has(name)) phase = "body";
      else if (phase === "before-head") phase = "in-head";
    }
    if (RECORDED_ELEMENTS.has(name)) tags.push({ name, attributes, inHead: phase !== "body" });
    if (name === "template") templateDepth++;
  };
  const onEndTag = (name) => {
    if (name === "template") {
      if (templateDepth > 0) templateDepth--;
      return;
    }
    if (!active() || phase === "body") return;
    if (name === "head" && phase !== "after-head") phase = "after-head";
    else if (name === "body" || name === "html" || name === "br") phase = "body";
  };

  let i = 0;
  while (i < n) {
    const lt = html.indexOf("<", i);
    onText(html.slice(i, lt < 0 ? n : lt));
    if (lt < 0) break;
    i = lt;
    const next = html[i + 1];
    if (html.startsWith("<!--", i)) {
      if (html.startsWith("<!-->", i)) i += 5;
      else if (html.startsWith("<!--->", i)) i += 6;
      else {
        const dashes = html.indexOf("-->", i + 4);
        const bang = html.indexOf("--!>", i + 4);
        if (bang >= 0 && (dashes < 0 || bang < dashes)) i = bang + 4;
        else i = dashes < 0 ? n : dashes + 3;
      }
    } else if (next === "!" || next === "?") {
      i = skipPast(html, i + 2, ">"); // doctype, CDATA-in-HTML, processing instruction: bogus comments
    } else if (next === "/") {
      if (isAsciiAlpha(html[i + 2])) {
        const tag = readTag(html, i + 2);
        if (!tag) break;
        i = tag.end;
        onEndTag(tag.name);
      } else {
        i = html[i + 2] === ">" ? i + 3 : skipPast(html, i + 2, ">");
      }
    } else if (isAsciiAlpha(next)) {
      const tag = readTag(html, i + 1);
      if (!tag) break;
      i = tag.end;
      onStartTag(tag);
      if (tag.name === "plaintext") break;
      if (RAW_TEXT_ELEMENTS.has(tag.name)) i = rawTextEnd(html, i, tag.name);
    } else {
      onText("<");
      i++;
    }
  }
  return tags;
}

const relTokens = (attributes) => (attributes.rel ?? "").toLowerCase().split(/\s+/).filter(Boolean);
const robotsMeta = (tags, names) =>
  tags.filter((tag) => tag.name === "meta" && names.includes((tag.attributes.name ?? "").trim().toLowerCase()));
const directivesOf = (metas) =>
  metas.flatMap((tag) => (tag.attributes.content ?? "").toLowerCase().split(",").map((d) => d.trim()).filter(Boolean));

/** Canonical hrefs declared by <link rel="canonical"> in the effective head only (search engines ignore others). */
export function parseCanonicals(tags) {
  return tags.filter((tag) => tag.inHead && tag.name === "link" && relTokens(tag.attributes).includes("canonical")).map((tag) => tag.attributes.href ?? "");
}

/**
 * True when any active robots or googlebot meta (head or body) says noindex
 * or none. Deliberately broad: used to catch application pages that would
 * drop out of Google, so it errs towards reporting.
 */
export function hasAnyNoindex(tags) {
  const directives = directivesOf(robotsMeta(tags, ["robots", "googlebot"]));
  return directives.includes("noindex") || directives.includes("none");
}

/**
 * True only for a generic <meta name="robots"> noindex/none in the effective
 * head: the declaration every crawler honours. Used where noindex is
 * required (supporting assets, exclusions), so it errs towards rejecting.
 */
export function hasHeadRobotsNoindex(tags) {
  const directives = directivesOf(robotsMeta(tags.filter((tag) => tag.inHead), ["robots"]));
  return directives.includes("noindex") || directives.includes("none");
}

/** True when any active robots or googlebot meta says nofollow or none: none of the page's links are crawl paths. */
export function isPageNofollow(tags) {
  const directives = directivesOf(robotsMeta(tags, ["robots", "googlebot"]));
  return directives.includes("nofollow") || directives.includes("none");
}

/**
 * Hrefs of crawlable anchors: active <a href> without rel="nofollow", on a
 * page without page-level nofollow. Also returns the first <base href>, which
 * changes how relative links resolve.
 */
export function parseCrawlableLinks(tags) {
  const base = tags.find((tag) => tag.name === "base" && tag.attributes.href !== undefined)?.attributes.href;
  if (isPageNofollow(tags)) return { base, hrefs: [] };
  const hrefs = tags
    .filter((tag) => tag.name === "a" && tag.attributes.href !== undefined && !relTokens(tag.attributes).includes("nofollow"))
    .map((tag) => tag.attributes.href);
  return { base, hrefs };
}

// ---------------------------------------------------------------------------
// Sitemap XML (sitemaps.org protocol 0.9), parsed with sax in strict,
// namespace-aware mode. sax is already installed (dependency of
// @astrojs/sitemap's "sitemap" package and of svgo); it is not declared in
// package.json because no dependency change was approved, so if a future
// install stops hoisting it the import fails and the build fails loudly.
//
// Only a <loc> that is the direct child of a <sitemap> (index) or <url>
// (urlset) entry in the sitemap namespace counts. Elements in other
// namespaces (xhtml:link, image:, video:, news: extensions) are skipped with
// their contents. Any other sitemap-namespace element, non-whitespace text in
// a container, a wrong root or namespace, or malformed XML is an error.
// ---------------------------------------------------------------------------

export const SITEMAP_NAMESPACE = "http://www.sitemaps.org/schemas/sitemap/0.9";
const SITEMAP_SCHEMA = {
  sitemapindex: { entry: "sitemap", fields: new Set(["loc", "lastmod"]) },
  urlset: { entry: "url", fields: new Set(["loc", "lastmod", "changefreq", "priority"]) },
};

/** Parses a sitemap index ("sitemapindex") or urlset ("urlset"). Returns { locs, errors }; never throws. */
export function parseSitemapXml(xml, root) {
  const schema = SITEMAP_SCHEMA[root];
  const locs = [];
  const errors = [];
  const stack = []; // { local, role: "root" | "entry" | "field" | "loc" | "skip" }
  let entryLocs = 0;
  let locText = "";
  let sawRoot = false;
  const parser = sax.parser(true, { xmlns: true });
  const describe = (node) => (node.uri === SITEMAP_NAMESPACE ? `<${node.local}>` : `<${node.name}> (namespace "${node.uri}")`);

  parser.onopentag = (node) => {
    const parent = stack.at(-1);
    let role = "skip";
    if (!parent) {
      // XML permits exactly one root element, but sax strict mode does not
      // enforce it (it does reject stray text outside the root). A second root
      // is malformed; its contents are skipped, never counted.
      if (sawRoot) errors.push(`not well-formed XML: second root element ${describe(node)} after the document element`);
      else if (node.local === root && node.uri === SITEMAP_NAMESPACE) role = "root";
      else errors.push(`root element is ${describe(node)}; expected <${root} xmlns="${SITEMAP_NAMESPACE}">`);
      sawRoot = true;
    } else if (parent.role === "skip") {
      role = "skip";
    } else if (node.uri !== SITEMAP_NAMESPACE && parent.role !== "loc") {
      role = "skip"; // extension element in another namespace
    } else if (parent.role === "root") {
      if (node.local === schema.entry) {
        role = "entry";
        entryLocs = 0;
      } else errors.push(`unexpected element ${describe(node)} in <${root}>; only <${schema.entry}> entries are allowed`);
    } else if (parent.role === "entry") {
      if (node.local === "loc") {
        role = "loc";
        locText = "";
      } else if (schema.fields.has(node.local)) role = "field";
      else errors.push(`unexpected element ${describe(node)} in <${schema.entry}>`);
    } else {
      errors.push(`unexpected element ${describe(node)} inside <${parent.local}>`);
    }
    stack.push({ local: node.local, role });
  };
  parser.onclosetag = () => {
    const { role } = stack.pop();
    if (role === "loc") {
      entryLocs++;
      const loc = locText.trim();
      if (loc) locs.push(loc);
      else errors.push(`empty <loc> in <${schema.entry}>`);
    } else if (role === "entry" && entryLocs !== 1) {
      errors.push(`<${schema.entry}> must contain exactly one <loc>; found ${entryLocs}`);
    }
  };
  const onText = (text) => {
    const role = stack.at(-1)?.role;
    if (role === "loc") locText += text;
    else if ((role === "root" || role === "entry") && text.trim()) errors.push(`unexpected text "${text.trim().slice(0, 40)}" in <${stack.at(-1).local}>`);
  };
  parser.ontext = onText;
  parser.oncdata = (text) => {
    // A CDATA section is only legal inside an element; sax strict mode accepts
    // one before or after the root, so reject it here.
    if (!stack.length) errors.push("not well-formed XML: CDATA section outside the root element");
    else onText(text);
  };
  parser.onerror = (error) => {
    throw error;
  };
  try {
    parser.write(xml).close();
    if (!sawRoot) errors.push("document has no root element");
  } catch (error) {
    errors.push(`not well-formed XML: ${error.message.split("\n")[0]}`);
  }
  return { locs, errors };
}

/**
 * Maps a sitemap-index <loc> to a dist/ file name. Only absolute URLs on the
 * production origin naming a top-level .xml file are accepted (no query,
 * fragment, credentials, sub-directory, dot segment or percent-encoding), so
 * the index cannot point the audit at an arbitrary local path.
 */
export function sitemapChildFile(loc, origin) {
  let parsed;
  try {
    parsed = new URL(loc);
  } catch {
    return null;
  }
  const ok =
    parsed.origin === origin &&
    parsed.href === loc &&
    !parsed.username &&
    !parsed.password &&
    !parsed.search &&
    !parsed.hash &&
    /^\/[A-Za-z0-9][A-Za-z0-9_.-]*\.xml$/.test(parsed.pathname);
  return ok ? parsed.pathname.slice(1) : null;
}

// ---------------------------------------------------------------------------
// robots.txt (RFC 9309 with Google's documented behaviour)
//
// A group is one or more User-agent lines followed by Allow/Disallow rules.
// A crawler obeys every group naming its product token (merged), and only
// falls back to the "*" groups when none names it. Rules match the path
// prefix; "*" matches any sequence and a trailing "$" anchors the end. The
// longest matching pattern wins; on a tie Allow wins.
// ---------------------------------------------------------------------------

/** Returns [{ agents: [lower-case product tokens or "*"], rules: [{ allow, pattern }] }]. */
export function parseRobotsTxtGroups(text) {
  const groups = [];
  let current = null;
  for (const rawLine of text.replace(/^﻿/, "").split(/\r\n|\r|\n/)) {
    const match = rawLine.replace(/#.*/, "").trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!match) continue;
    const field = match[1].toLowerCase();
    const value = match[2].trim();
    if (field === "user-agent") {
      if (!current || current.hasRules) groups.push((current = { agents: [], rules: [], hasRules: false }));
      const token = value === "*" ? "*" : (value.toLowerCase().match(/^[a-z_-]+/)?.[0] ?? "");
      if (token) current.agents.push(token);
    } else if ((field === "allow" || field === "disallow") && current) {
      current.hasRules = true;
      if (value) current.rules.push({ allow: field === "allow", pattern: value.replace(/[^\x00-\x7f]+/g, encodeURIComponent) });
    }
  }
  return groups.map(({ agents, rules }) => ({ agents, rules }));
}

/** Rules a crawler obeys: groups naming its token, else the "*" groups. */
export function effectiveRobotsRules(groups, crawler) {
  const token = crawler.toLowerCase();
  const own = groups.filter((group) => group.agents.includes(token));
  return (own.length ? own : groups.filter((group) => group.agents.includes("*"))).flatMap((group) => group.rules);
}

function robotsPatternMatches(pattern, path) {
  const anchored = pattern.endsWith("$");
  const source = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${source}${anchored ? "$" : ""}`).test(path);
}

/** Longest matching rule wins; ties go to Allow. */
export function isBlockedByRobotsTxt(route, rules) {
  let best = null;
  for (const rule of rules) {
    if (!robotsPatternMatches(rule.pattern, route)) continue;
    if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow)) best = rule;
  }
  return Boolean(best && !best.allow);
}

/** Maps a dist-relative HTML file path to its public route. */
export function routeForHtmlFile(file) {
  const path = `/${file.split(sep).join("/")}`;
  const route = path.endsWith("/index.html") ? path.slice(0, -"index.html".length) : path;
  // Percent-encode like URL.pathname so routes compare with sitemap/canonical URLs.
  return new URL(route, "https://route.invalid").pathname;
}

/**
 * astro.config.mjs uses trailingSlash: "always", so a page route ends in "/".
 * File routes (e.g. /404.html) keep their extension.
 */
function isCanonicalRouteForm(route) {
  return route.endsWith("/") || /\.[a-z0-9]+$/i.test(route);
}

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

async function readIfPresent(path) {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
}

/**
 * Reads sitemap-index.xml and the child sitemaps it lists. Structural
 * problems are returned as sitemapErrors (not thrown) so every problem is
 * reported together with the coverage results.
 */
async function loadSitemaps(distDir, origin) {
  const sitemapErrors = [];
  const sitemapFiles = [];
  const sitemapUrls = [];
  const indexXml = await readIfPresent(join(distDir, "sitemap-index.xml"));
  if (indexXml === undefined) return { sitemapErrors: ["sitemap-index.xml is missing."], sitemapFiles, sitemapUrls };
  const index = parseSitemapXml(indexXml, "sitemapindex");
  sitemapErrors.push(...index.errors.map((error) => `sitemap-index.xml: ${error}.`));
  if (!index.locs.length) sitemapErrors.push("sitemap-index.xml lists no child sitemaps.");
  for (const loc of index.locs) {
    const file = sitemapChildFile(loc, origin);
    if (!file) {
      sitemapErrors.push(`sitemap-index.xml lists ${loc}; child sitemaps must be ${origin}/<name>.xml at the site root.`);
      continue;
    }
    if (file === "sitemap-index.xml") {
      sitemapErrors.push("sitemap-index.xml lists itself as a child sitemap.");
      continue;
    }
    if (sitemapFiles.includes(file)) {
      sitemapErrors.push(`sitemap-index.xml lists ${file} more than once.`);
      continue;
    }
    sitemapFiles.push(file);
    const xml = await readIfPresent(join(distDir, file));
    if (xml === undefined) {
      sitemapErrors.push(`sitemap-index.xml lists ${file}, which is not in the build output.`);
      continue;
    }
    const child = parseSitemapXml(xml, "urlset");
    sitemapErrors.push(...child.errors.map((error) => `${file}: ${error}.`));
    sitemapUrls.push(...child.locs);
  }
  return { sitemapErrors, sitemapFiles, sitemapUrls };
}

async function loadDist(distDir, origin) {
  const files = (await readdir(distDir, { recursive: true })).filter((file) => file.endsWith(".html")).sort();
  const pages = await Promise.all(
    files.map(async (file) => ({ file, route: routeForHtmlFile(file), html: await readFile(join(distDir, file), "utf8") })),
  );
  const robotsTxt = await readFile(join(distDir, "robots.txt"), "utf8");
  return { pages, robotsTxt, ...(await loadSitemaps(distDir, origin)) };
}

/**
 * Lists static page routes from src/pages as a cross-check that every source
 * page produced HTML. Dynamic ([param]) routes, "_"-prefixed files/directories
 * and non-page modules are skipped; dynamic output is still covered because
 * the dist/ inventory, not this list, defines the application pages.
 */
export async function listStaticSourceRoutes(pagesDir) {
  const files = await readdir(pagesDir, { recursive: true });
  return files.flatMap((file) => {
    const segments = file.split(sep);
    if (segments.some((segment) => segment.startsWith("_") || segment.includes("["))) return [];
    const match = segments.join("/").match(/^(.*?)\.(?:astro|md|mdx|html)$/);
    if (!match) return [];
    const path = match[1];
    if (path === "404") return [{ file, route: "/404.html" }];
    const route = path === "index" ? "/" : path.endsWith("/index") ? `/${path.slice(0, -"index".length)}` : `/${path}/`;
    return [{ file, route: new URL(route, "https://route.invalid").pathname }];
  });
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

/**
 * Pure audit over an already-loaded inventory. Returns { errors, summary };
 * never throws for policy violations so callers can report every problem.
 */
export function auditCoverage({ pages, sitemapUrls, sitemapErrors = [], robotsTxt, sourceRoutes = [], policy = defaultPolicy }) {
  const errors = [...sitemapErrors];
  const tagsByRoute = new Map(pages.map((page) => [page.route, scanHtml(page.html)]));
  const noindexReliant = []; // exclusions and supporting assets: their noindex must stay crawlable
  const { origin } = policy;
  const isSupporting = (route) => policy.supportingAssetPrefixes.some((prefix) => route.startsWith(prefix));
  const isExcluded = (route) => Object.hasOwn(policy.excludedRoutes, route);

  // Classify every generated HTML file. Classification is by policy only
  // (route), never by the page's own robots/canonical markup.
  const application = new Map();
  const generated = new Set(pages.map((page) => page.route));
  for (const page of pages) {
    const { route } = page;
    const tags = tagsByRoute.get(route);
    const noindexRule = 'robots noindex: <meta name="robots" content="noindex"> in its effective <head>';
    if (isSupporting(route)) {
      noindexReliant.push(route);
      if (!hasHeadRobotsNoindex(tags)) errors.push(`Supporting asset ${route} must carry ${noindexRule}.`);
    } else if (isExcluded(route)) {
      noindexReliant.push(route);
      if (!hasHeadRobotsNoindex(tags)) errors.push(`Excluded route ${route} must carry ${noindexRule} (${policy.excludedRoutes[route]}).`);
    } else if (!route.endsWith("/")) {
      errors.push(`Generated HTML ${route} is unclassified: not an application route, exclusion or supporting asset.`);
    } else {
      application.set(route, page);
      if (hasAnyNoindex(tags)) errors.push(`Application page ${route} is marked noindex; it must be indexable (or be added to the explicit exclusions).`);
    }
  }
  for (const { file, route } of sourceRoutes) {
    if (!generated.has(route)) errors.push(`Source page src/pages/${file.split(sep).join("/")} (route ${route}) has no generated HTML.`);
  }
  for (const route of Object.keys(policy.excludedRoutes)) {
    if (!generated.has(route)) errors.push(`Exclusion entry ${route} is stale: no such generated HTML.`);
  }

  // robots.txt must not block an application page, nor a noindex-reliant
  // page (a blocked URL is never fetched, so its noindex is never read), for
  // any audience in policy.robotsCrawlers.
  if (robotsTxt !== undefined) {
    const groups = parseRobotsTxtGroups(robotsTxt);
    for (const crawler of policy.robotsCrawlers) {
      const rules = effectiveRobotsRules(groups, crawler);
      const audience = crawler === "*" ? "User-agent: *" : `${crawler[0].toUpperCase()}${crawler.slice(1)} (its own group, else *)`;
      for (const route of application.keys()) {
        if (isBlockedByRobotsTxt(route, rules)) errors.push(`robots.txt disallows application page ${route} for ${audience}.`);
      }
      for (const route of noindexReliant) {
        if (isBlockedByRobotsTxt(route, rules))
          errors.push(`robots.txt disallows ${route} for ${audience}; noindex pages must stay crawlable so the noindex can be read.`);
      }
    }
  }

  // Canonical: exactly one in the effective head, self-referencing, absolute
  // on the production origin.
  for (const route of application.keys()) {
    const canonicals = parseCanonicals(tagsByRoute.get(route));
    const expected = `${origin}${route}`;
    if (!canonicals.length) errors.push(`Application page ${route} has no canonical link (expected ${expected}).`);
    else if (canonicals.length > 1) errors.push(`Application page ${route} declares ${canonicals.length} canonical links; expected one.`);
    else if (canonicals[0] !== expected) errors.push(`Application page ${route} canonical is ${canonicals[0]}; expected ${expected}.`);
  }

  // Reachability: breadth-first crawl from Home over application pages only.
  // Excluded routes and supporting assets are not traversed: they are noindex
  // (and 404 is not a destination), so they cannot be the only path to a page.
  // Only real, active anchors count (not script strings, templates, raw text
  // or attribute values), and none on a page with robots/googlebot nofollow.
  // Query strings and fragments are dropped; the route must match exactly.
  const reachable = new Set();
  if (application.has("/")) {
    const queue = ["/"];
    reachable.add("/");
    while (queue.length) {
      const route = queue.shift();
      const links = parseCrawlableLinks(tagsByRoute.get(route));
      let base = `${origin}${route}`;
      try {
        if (links.base !== undefined) base = new URL(links.base, base).href;
      } catch {
        // An unparseable <base href> is ignored by browsers too.
      }
      for (const href of links.hrefs) {
        let target;
        try {
          target = new URL(href, base);
        } catch {
          continue;
        }
        if (target.origin !== origin || reachable.has(target.pathname) || !application.has(target.pathname)) continue;
        reachable.add(target.pathname);
        queue.push(target.pathname);
      }
    }
  } else {
    errors.push("Home (/) is not a generated application page; reachability cannot be checked.");
  }
  for (const route of application.keys()) {
    if (!reachable.has(route)) errors.push(`Application page ${route} is not reachable from Home through crawlable links.`);
  }

  // Sitemap: canonical URL form, uniqueness, and membership.
  const listed = new Set();
  for (const loc of sitemapUrls) {
    let parsed;
    try {
      parsed = new URL(loc);
    } catch {
      errors.push(`Unparseable sitemap URL: ${loc}`);
      continue;
    }
    const route = parsed.pathname;
    if (parsed.origin !== origin || parsed.search || parsed.hash || loc !== `${origin}${route}` || !isCanonicalRouteForm(route)) {
      errors.push(`non-canonical sitemap URL ${loc}; expected ${origin}<route>/ with no query or fragment`);
      continue;
    }
    if (listed.has(route)) {
      errors.push(`Duplicate sitemap entry for ${route}.`);
      continue;
    }
    listed.add(route);
    if (application.has(route)) continue;
    if (isExcluded(route)) errors.push(`Sitemap lists ${route}, an intentionally excluded route (${policy.excludedRoutes[route]}).`);
    else if (isSupporting(route)) errors.push(`Sitemap lists ${route}, a supporting asset that must stay out of the sitemap.`);
    else if (policy.redirectedRoutePrefixes.some((prefix) => route.startsWith(prefix)))
      errors.push(`Sitemap lists ${route}, a redirect route that is not canonical.`);
    else errors.push(`Sitemap lists ${route}, which is not a generated application page.`);
  }
  for (const route of application.keys()) {
    if (!listed.has(route)) errors.push(`Application page ${route} is missing from the sitemap.`);
  }

  return {
    errors,
    summary: {
      htmlFiles: pages.length,
      applicationPages: application.size,
      sitemapUrls: sitemapUrls.length,
    },
  };
}

/** Loads dist/ (and optionally src/pages/) and runs auditCoverage. */
export async function auditSite({ distDir = "dist", pagesDir, policy = defaultPolicy } = {}) {
  const inventory = await loadDist(distDir, policy.origin);
  const sourceRoutes = pagesDir ? await listStaticSourceRoutes(pagesDir) : [];
  const result = auditCoverage({ ...inventory, sourceRoutes, policy });
  result.summary.staticSourceRoutes = sourceRoutes.length;
  result.summary.sitemapFiles = inventory.sitemapFiles.length;
  return result;
}
