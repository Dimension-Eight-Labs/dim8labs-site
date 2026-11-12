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
 * Work and Products still point at /portfolio/ and /apps/; they move to
 * /work/ and /products/ (with permanent redirects) at the hosting cutover.
 * Website Examples left the nav in Design Pass 3: its content lives in Work
 * as Concept builds, and /website-examples/ stays reachable until the route
 * migration. Contact is reached through "Start a project →" (modal) and the
 * footer link to /contact/, not as a nav item.
 */
export const primaryNavigation = [
  { key: "portfolio", label: "Work", href: "/portfolio/" },
  { key: "apps", label: "Products", href: "/apps/" },
  { key: "services", label: "Services", href: "/services/" },
  { key: "about", label: "About", href: "/about/" },
] as const;

export type NavigationKey = (typeof primaryNavigation)[number]["key"];
