/*
 * DIM8 products — the single source for listing metadata used by Home
 * ("From the lab") and the Products page (/apps/ until the route migration).
 * Detail pages under /apps/<product>/ (ProductDetailLayout) read their
 * header, actions, platform line and screenshots from here and keep only
 * their long-form, product-specific content in the page.
 *
 * Public availability language only: every listed product is a real, usable
 * release, so listings say "Available" and never expose development-state
 * labels. Platform claims are limited to what the site already established
 * (Web/PWA available; native iOS/Android planned).
 *
 * playHref values are the published live URLs: all three PWAs are GitHub
 * Pages project sites under https://dimension-eight-labs.github.io/. This
 * site must still never generate /model8-pinball/ or /mem-block-8/
 * (AGENTS.md: protected paths).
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
    detailHref: "/apps/solitaire/",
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
    detailHref: "/apps/model-8-pinball/",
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
    detailHref: "/apps/mem-block-8/",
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
];
