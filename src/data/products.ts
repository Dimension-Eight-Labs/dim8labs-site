/*
 * DIM8 products — the single source for listing metadata used by Home
 * ("From the lab") and the Products page (/products/).
 * Detail pages under /products/<product>/ (ProductDetailLayout) read their
 * header, actions, platform line and screenshots from here and keep only
 * their long-form, product-specific content in the page.
 *
 * Public availability language only: every listed product is a real, usable
 * release, so listings say "Available" and never expose development-state
 * labels. Platform claims are limited to what the site already established
 * (Web/PWA available; native iOS/Android planned for the three games).
 * M8TRX lists Web/PWA only: no native release is planned or claimed for it.
 *
 * actionLabel is the visible text of the primary live-product CTA (the link
 * to playHref). It is explicit per product rather than inferred from names or
 * categories: games use "Play Now", utility apps such as M8TRX use "Open App",
 * and a future product can supply another label without touching the shared
 * renderers (ProductCard, ProductPanel, ProductDetailLayout). Renderers add
 * their own arrow glyph and build the accessible name from this value.
 *
 * playHref values are the published live URLs: every PWA is a GitHub Pages
 * project site under https://dimension-eight-labs.github.io/. This site must
 * never generate /model8-pinball/, /mem-block-8/ or /dim8-m8trx-loyalty-card/
 * (AGENTS.md: protected paths).
 *
 * Array order is the public product sequence: Home, /products/ and the
 * detail pages' previous/next navigation all follow it.
 */

export interface ProductShot {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Short mono label under the shot (Products page and detail pages). */
  caption: string;
  /** Optional longer caption shown on the product detail page. */
  detail?: string;
}

export interface PlatformState {
  name: string;
  state: "available" | "planned";
}

export interface Product {
  slug: string;
  title: string;
  /** Short summary for the Home teaser card. */
  summary: string;
  /** Panel description on the Products page. */
  description: string;
  /** 2–3 feature/principle lines drawn from the product's detail page. */
  features: string[];
  platforms: PlatformState[];
  detailHref: string;
  /** Visible primary-CTA text for the live app, e.g. "Play Now" or "Open App". */
  actionLabel: string;
  playHref: string;
  sourceHref: string;
  /** Single cropped image for the Home teaser card. */
  cardImage: { src: string; width: number; height: number; position?: string };
  /** Screenshot pair shown whole on the Products page. */
  screenshots: [ProductShot, ProductShot];
}

const standardPlatforms: PlatformState[] = [
  { name: "Web / PWA", state: "available" },
  { name: "iOS", state: "planned" },
  { name: "Android", state: "planned" },
];

export const products: Product[] = [
  {
    slug: "solitaire",
    title: "DIM8 Solitaire: Klondike",
    summary:
      "Classic Klondike: just the cards and the game. Green felt or DIM8 dark mode, installable for offline play, with no ads, accounts, or tracking.",
    description:
      "Classic Klondike Solitaire. Just the cards and the game, in the familiar green-felt look or DIM8 dark mode.",
    features: [
      "Draw-one and draw-three modes.",
      "Offline play once installed as a Progressive Web App.",
      "No advertisements, accounts, leaderboards, tracking, or data collection.",
    ],
    platforms: standardPlatforms,
    detailHref: "/products/solitaire/",
    actionLabel: "Play Now",
    playHref: "https://dimension-eight-labs.github.io/klondike/",
    sourceHref: "https://github.com/Dimension-Eight-Labs/klondike",
    cardImage: { src: "/images/mobile-apps/solitaire-klondike/dim8-theme-dark.JPEG", width: 1170, height: 2124 },
    screenshots: [
      {
        src: "/images/mobile-apps/solitaire-klondike/regular-theme-light.JPEG",
        width: 1170,
        height: 2144,
        alt: "DIM8 Solitaire classic light theme showing a newly dealt Klondike game on green felt.",
        caption: "Classic",
        detail: "Classic light theme on green felt.",
      },
      {
        src: "/images/mobile-apps/solitaire-klondike/dim8-theme-dark.JPEG",
        width: 1170,
        height: 2124,
        alt: "DIM8 Solitaire dark theme showing a newly dealt Klondike game with glowing card faces and DIM8 seven-segment artwork.",
        caption: "DIM8 dark",
        detail: "DIM8 dark theme with illuminated seven-segment branding.",
      },
    ],
  },
  {
    slug: "model-8-pinball",
    title: "Model 8 Pinball",
    summary: "A vintage-computer-inspired pinball table, playable in the browser and installable as a Progressive Web App.",
    description: "A vintage-computer-inspired pinball game, playable in the browser and installable as a Progressive Web App.",
    features: [
      "A table with flippers, bumpers, a plunger, and a score display.",
      "Local best score on the start screen.",
      "Installs from the browser on iPhone, iPad, and Android.",
    ],
    platforms: standardPlatforms,
    detailHref: "/products/model-8-pinball/",
    actionLabel: "Play Now",
    playHref: "https://dimension-eight-labs.github.io/model8-pinball/",
    sourceHref: "https://github.com/Dimension-Eight-Labs/model8-pinball",
    cardImage: { src: "/images/mobile-apps/model-8-pinball/model-8-pinball-startScreen.jpg", width: 1170, height: 2391 },
    screenshots: [
      {
        src: "/images/mobile-apps/model-8-pinball/model-8-pinball-startScreen.jpg",
        width: 1170,
        height: 2391,
        alt: "Model 8 Pinball start screen with a glowing Model 8 logo, local best score, and Boot button.",
        caption: "Start",
        detail: "Start screen.",
      },
      {
        src: "/images/mobile-apps/model-8-pinball/model-8-pinball-playScreen.jpg",
        width: 1170,
        height: 2391,
        alt: "Model 8 Pinball play screen with a vintage-computer-inspired table, score display, flippers, bumpers, and plunger.",
        caption: "Play",
        detail: "Pinball table during play.",
      },
    ],
  },
  {
    slug: "mem-block-8",
    title: "Mem Block 8",
    summary:
      "A cell-based puzzle game with memory-bank progression, a register-style HUD in hex, binary, or decimal, and microchip bonuses.",
    description:
      "A colorful cell-based puzzle game built around memory banks, computer registers, and deliberate software architecture.",
    features: [
      "Memory banks change the piece mix, speed, and playfield color as you progress.",
      "A register-style HUD switches every value between hexadecimal, binary, and decimal.",
      "Works offline after the first load, with no ads, leaderboards, tracking, or data collection.",
    ],
    platforms: standardPlatforms,
    detailHref: "/products/mem-block-8/",
    actionLabel: "Play Now",
    playHref: "https://dimension-eight-labs.github.io/mem-block-8/",
    sourceHref: "https://github.com/Dimension-Eight-Labs/mem-block-8",
    // Start screen, cropped to its title block for the Home card.
    cardImage: {
      src: "/images/mobile-apps/mem-block-8/mem-block-8-startScreen.jpg",
      width: 1170,
      height: 2391,
      position: "center 48%",
    },
    screenshots: [
      {
        src: "/images/mobile-apps/mem-block-8/mem-block-8-startScreen.jpg",
        width: 1170,
        height: 2391,
        alt: "Mem Block 8 start screen with score, memory-bank, line, and microchip registers above a blue memory grid.",
        caption: "Start",
        detail: "Start screen with the register-style HUD and memory grid.",
      },
      {
        src: "/images/mobile-apps/mem-block-8/mem-block-8-playScreen.jpg",
        width: 1170,
        height: 2391,
        alt: "Mem Block 8 play screen with colorful cell pieces arranged in the memory well and the next piece preview above.",
        caption: "Play",
        detail: "Memory well during play.",
      },
    ],
  },
  {
    slug: "m8trx",
    title: "M8TRX",
    summary:
      "A loyalty-card wallet. Keep membership barcodes and QR codes on your device and show a clean, redrawn code at checkout.",
    description:
      "A loyalty and membership card wallet. Capture a card's barcode or QR code once, then show a clean, freshly drawn code at checkout.",
    features: [
      "Add cards by scanning with the camera, importing a screenshot or photo, or entering the value by hand.",
      "Checkout mode shows one card at a time; swipe or use the chevrons to move between cards.",
      "Cards stay on the device, with portable backup and restore and no accounts, ads, analytics, or cloud sync.",
    ],
    // Web/PWA only: M8TRX has no planned native release to list.
    platforms: [{ name: "Web / PWA", state: "available" }],
    detailHref: "/products/m8trx/",
    actionLabel: "Open App",
    playHref: "https://dimension-eight-labs.github.io/dim8-m8trx-loyalty-card/",
    sourceHref: "https://github.com/Dimension-Eight-Labs/dim8-m8trx-loyalty-card",
    // 390 × 844 screenshots supplied by the M8TRX project, kept full-frame so
    // the bottom row of wallet tiles stays visible.
    cardImage: { src: "/images/mobile-apps/m8trx/m8trx-wallet.jpg", width: 390, height: 844 },
    screenshots: [
      {
        src: "/images/mobile-apps/m8trx/m8trx-wallet.jpg",
        width: 390,
        height: 844,
        alt: "M8TRX wallet screen with eight colored loyalty-card tiles, each showing a category icon and store name, over a dark circuit-board backdrop.",
        caption: "Wallet",
        detail: "Wallet grid of colored card tiles.",
      },
      {
        src: "/images/mobile-apps/m8trx/m8trx-checkout.jpg",
        width: 390,
        height: 844,
        alt: "M8TRX checkout screen showing one loyalty card with its store name above a large barcode on white, with page dots and chevrons below.",
        caption: "Checkout",
        detail: "Checkout mode with a redrawn barcode.",
      },
    ],
  },
];
