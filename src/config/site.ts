export const company = {
  brandName: "DIM8 Labs",
  legalName: "Dimension Eight Labs LLC",
  tradeNameStatement: "DIM8 Labs is a trade name of Dimension Eight Labs LLC.",
  location: "Grove City, Ohio",
  primaryDomain: "https://dim8labs.com",
  copyright: "© 2026 Dimension Eight Labs LLC",
  // Verbatim motto (AGENTS.md). Rendered as three lines; the third carries the accent.
  motto: [
    "We build serious things.",
    "We build ridiculous things.",
    "We build ridiculous things seriously.",
  ],
  // Home hero positioning sentence (reviewed in the pre-deployment polish pass).
  // Kept short for the compact hero; it names the three core areas rather
  // than every service.
  positioning:
    "DIM8 Labs is an independent engineering company. We build embedded systems, firmware, and web and mobile software, from first proof-of-concept to documented, hardened product.",
} as const;

// Add a profile only after DIM8 Labs has a confirmed public account URL.
// Planned (not yet live): X, YouTube, Instagram. Do not add LinkedIn or Bluesky.
export const socialProfiles = [
  {
    label: "GitHub",
    url: "https://github.com/Dimension-Eight-Labs",
  },
] as const;

/*
 * Primary navigation, shared by the header and footer.
 *
 * Routes (final public structure, 2026-11-12): Work at /work/, Products at
 * /products/. The old /portfolio/, /apps/ and /website-examples/ URLs are
 * permanent redirects in the Amplify custom rules (infra/amplify-hosting.yml);
 * Website Examples now lives in Work as Concept builds (/work/#concept-builds).
 * Contact is reached through "Start a project →" (modal) and the
 * footer link to /contact/, not as a nav item.
 */
export const primaryNavigation = [
  { key: "work", label: "Work", href: "/work/" },
  { key: "products", label: "Products", href: "/products/" },
  { key: "services", label: "Services", href: "/services/" },
  { key: "about", label: "About", href: "/about/" },
] as const;

export type NavigationKey = (typeof primaryNavigation)[number]["key"];
