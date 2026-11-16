import { access, readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const protectedPaths = ["model8-pinball", "mem-block-8", "dim8-m8trx-loyalty-card"];
for (const path of protectedPaths) {
  try {
    await access(resolve("dist", path));
    throw new Error(`Astro output contains independently hosted PWA path: /${path}/`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

// GitHub Pages is no longer the host (AWS Amplify is); a CNAME file would be
// a stale Pages artifact published as a public file.
try {
  await access(resolve("dist", "CNAME"));
  throw new Error("dist/CNAME exists; GitHub Pages hosting files must not be published.");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const robots = await readFile("dist/robots.txt", "utf8");
const sitemapIndexUrl = "https://dim8labs.com/sitemap-index.xml";
if (!robots.includes(`Sitemap: ${sitemapIndexUrl}`)) throw new Error("robots.txt does not advertise the production sitemap index.");

const index = await readFile("dist/sitemap-index.xml", "utf8");
const sitemapPaths = [...index.matchAll(/<loc>https:\/\/dim8labs\.com(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
if (!sitemapPaths.length || sitemapPaths.some((path) => !/^\/sitemap-\d+\.xml$/.test(path))) {
  throw new Error("Sitemap index contains no valid production sitemap URLs.");
}

const sitemapDocuments = await Promise.all(sitemapPaths.map((path) => readFile(resolve("dist", path.slice(1)), "utf8")));
const sitemapUrls = sitemapDocuments.flatMap((document) =>
  [...document.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
);
if (!sitemapUrls.length || sitemapUrls.some((url) => new URL(url).origin !== "https://dim8labs.com")) {
  throw new Error("Sitemap contains no production URLs or includes a non-canonical origin.");
}
for (const path of ["/", "/work/", "/products/", "/products/m8trx/", "/services/", "/about/", "/contact/"]) {
  if (!sitemapUrls.includes(`https://dim8labs.com${path}`)) throw new Error(`Sitemap is missing required route: ${path}`);
}
for (const url of sitemapUrls) {
  if (!url.startsWith("https://dim8labs.com/")) throw new Error(`Non-production URL in sitemap: ${url}`);
  const pathname = new URL(url).pathname;
  if (protectedPaths.some((path) => pathname === `/${path}/` || pathname.startsWith(`/${path}/`))) {
    throw new Error(`Sitemap claims independently hosted PWA path: ${pathname}`);
  }
}

// Home intro handoff (Design Pass 1): Home renders at "/" under the intro
// overlay. Guard against regressions to the old redirect-to-/portfolio/ flow
// and against losing the persistence key or the overlay markup.
const home = await readFile("dist/index.html", "utf8");
if (!home.includes("dim8labs_intro_seen")) throw new Error("Home is missing the dim8labs_intro_seen intro guard.");
if (!home.includes("data-vfd-startup")) throw new Error("Home is missing the intro overlay.");
if (!home.includes('id="main-content"')) throw new Error("Home is missing its main content landmark.");
// prefers-reduced-motion must not suppress the first-visit intro (Rob's decision).
const homeGuard = home.match(/dim8labs_intro_seen[\s\S]*?vfd-intro-pending/)?.[0] ?? "";
if (!homeGuard || /matchMedia[^;]*reduced-motion/.test(homeGuard)) {
  throw new Error("Home intro guard is missing or gates the intro on prefers-reduced-motion.");
}
if (/location\.replace\(\s*["']\/portfolio\/["']\s*\)|url=\/portfolio\//.test(home)) {
  throw new Error("Home redirects to /portfolio/; the intro must reveal Home in place.");
}

// The retired placeholder URL is a redirect stub only and must stay out of the sitemap.
// Final public routes (2026-11-12): /portfolio/, /apps/ and /website-examples/
// are permanent redirects (Amplify custom rules) and must not be canonical.
const retiredRoutePrefixes = ["/portfolio/", "/apps/", "/website-examples/"];
for (const url of sitemapUrls) {
  const pathname = new URL(url).pathname;
  if (retiredRoutePrefixes.some((prefix) => pathname.startsWith(prefix))) {
    throw new Error(`Sitemap includes retired route ${pathname}; it redirects and is not canonical.`);
  }
}
for (const dir of ["apps", "website-examples"]) {
  try {
    await access(resolve("dist", dir));
    throw new Error(`dist/${dir} exists; that route is now a redirect, not a page.`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
try {
  await access(resolve("dist", "portfolio/index.html"));
  throw new Error("dist/portfolio/index.html exists; /portfolio/ redirects to /work/.");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

if (sitemapUrls.some((url) => url.includes("/portfolio/projects/placeholder/"))) {
  throw new Error("Sitemap includes the retired placeholder redirect stub.");
}

// Detail pages (Design Pass 4): every case study and product detail page
// must exist, products must keep their published Play Now / Source URLs,
// and public product pages must not show development-state labels.
const productDetails = {
  "products/solitaire": ["https://dimension-eight-labs.github.io/klondike/", "https://github.com/Dimension-Eight-Labs/klondike"],
  "products/model-8-pinball": ["https://dimension-eight-labs.github.io/model8-pinball/", "https://github.com/Dimension-Eight-Labs/model8-pinball"],
  "products/mem-block-8": ["https://dimension-eight-labs.github.io/mem-block-8/", "https://github.com/Dimension-Eight-Labs/mem-block-8"],
  "products/m8trx": [
    "https://dimension-eight-labs.github.io/dim8-m8trx-loyalty-card/",
    "https://github.com/Dimension-Eight-Labs/dim8-m8trx-loyalty-card",
  ],
};
for (const [path, urls] of Object.entries(productDetails)) {
  const html = await readFile(resolve("dist", path, "index.html"), "utf8");
  for (const url of urls) {
    if (!html.includes(`href="${url}"`)) throw new Error(`/${path}/ is missing its published link ${url}`);
  }
  if (/in development|\bbeta\b|\bpreview\b|\bprototype\b/i.test(html.replace(/<[^>]+>/g, " "))) {
    throw new Error(`/${path}/ shows a development-state label.`);
  }
}
// The PWAs moved to GitHub Pages project sites under
// dimension-eight-labs.github.io (2026-11-12). No generated HTML may link
// to their retired live URLs.
const retiredPlayUrls = [
  "rhaag71.github.io/klondike",
  "dim8labs.com/model8-pinball",
  "dim8labs.com/mem-block-8",
];
const htmlFiles = (await readdir("dist", { recursive: true })).filter((file) => file.endsWith(".html"));
for (const file of htmlFiles) {
  const html = await readFile(resolve("dist", file), "utf8");
  const stale = retiredPlayUrls.find((url) => html.includes(url));
  if (stale) throw new Error(`dist/${file} links to retired PWA URL ${stale}`);
  // Internal links and canonicals must use the final routes, not redirects.
  const oldRoute = html.match(/(?:href|content)="(?:https:\/\/dim8labs\.com)?\/(?:portfolio|apps|website-examples)\/[^"]*"/);
  if (oldRoute) throw new Error(`dist/${file} links to a redirected route: ${oldRoute[0]}`);
}

const memBlock = await readFile(resolve("dist", "products/mem-block-8/index.html"), "utf8");
if (/tetris|tetromino/i.test(memBlock)) throw new Error("Mem Block 8 page compares itself to another game.");
for (const slug of ["absurdly-accurate-clock", "aac-time-bridge", "bathroom-clock-v2"]) {
  await access(resolve("dist", "work", slug, "index.html"));
}

await access(resolve("dist/404.html"));
console.log(`Validated ${sitemapUrls.length} sitemap URLs across ${sitemapPaths.length} sitemap file(s).`);
