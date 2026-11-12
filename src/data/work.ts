/*
 * Work entries — the single source for project metadata shown on Home
 * (Featured work) and the Work page (/portfolio/ until the route migration).
 *
 * Long narratives stay on each case-study page; entries here carry only what
 * listings need. `categories` is stored now so filters, related projects,
 * and Services examples can be added later without restructuring content.
 * There are intentionally no status badges or repository links here: source
 * links live on the case-study pages.
 */

export type WorkCategory = "embedded" | "firmware" | "web" | "lab";

export interface WorkImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Optional CSS object-position for the card crop. */
  position?: string;
}

export interface WorkEntry {
  slug: string;
  title: string;
  /** Display type label, e.g. "Network appliance" or "Website · Concept build". */
  type: string;
  categories: WorkCategory[];
  /** 25–35 word outcome-style summary for cards. */
  summary: string;
  /** 2–4 technical (or, for concept builds, sector) tags. */
  tags: string[];
  image: WorkImage;
  /** Case-study path, or the live demo URL for concept builds. */
  href: string;
  /** True when href leaves the site (concept-build live demos). */
  external?: boolean;
}

/* Engineering case studies, flagship first. */
export const caseStudies: WorkEntry[] = [
  {
    slug: "absurdly-accurate-clock",
    title: "Absurdly Accurate Clock",
    type: "Embedded system · Timing",
    categories: ["embedded", "firmware"],
    summary:
      "A GPS/PPS-disciplined clock on a Raspberry Pi Pico 2. Firmware keeps authoritative UTC independent of the display, drives a serial VFD over RS-232, and serves a read-only network-time interface.",
    tags: ["RP2350", "GPS / PPS", "RS-232 VFD", "SPI"],
    image: {
      src: "/images/AAC-Clock-Project-Page-Image.png",
      width: 1672,
      height: 941,
      alt: "Absurdly Accurate Clock project visualization showing the VFD and prototype electronics on a workbench.",
    },
    href: "/portfolio/projects/absurdly-accurate-clock/",
  },
  {
    slug: "aac-time-bridge",
    title: "AAC Time Bridge",
    type: "Network appliance",
    categories: ["embedded", "firmware"],
    summary:
      "An ESP32 appliance that qualifies UTC from the clock over SPI and serves it to the local network as NTP, with a WebUI for source qualification, network state, and diagnostics.",
    tags: ["ESP32", "NTP", "SPI", "WebUI"],
    image: {
      src: "/images/AAC-BRIDGE-WEBUI-Screenshot.png",
      width: 1350,
      height: 1511,
      alt: "AAC Time Bridge WebUI showing source qualification, network state, and timing diagnostics.",
      position: "center top",
    },
    href: "/portfolio/projects/aac-time-bridge/",
  },
  {
    slug: "bathroom-clock-v2",
    title: "Bathroom Clock V2",
    type: "Embedded appliance",
    categories: ["embedded", "firmware", "lab"],
    summary:
      "A Raspberry Pi Pico W clock with animated aquarium graphics, calibrated ambient-light sensing, network time, and a local WebUI, plus an alarm for anyone who falls asleep on the toilet.",
    tags: ["Pico W", "TFT", "NTP", "WebUI"],
    image: {
      src: "/images/portfolio/bathroom-clock-v2/normal-day-composition.png",
      width: 1448,
      height: 1086,
      alt: "Bathroom Clock V2 daytime aquarium scene with an octopus, clownfish, turtle, and coral reef.",
    },
    href: "/portfolio/projects/bathroom-clock-v2/",
  },
];

/*
 * Concept builds: self-initiated demonstration websites, not client
 * engagements. Each links to its live demo. These also remain on
 * /website-examples/ until the route migration.
 */
export const conceptBuilds: WorkEntry[] = [
  {
    slug: "hearts-a-fire",
    title: "Hearts-a-Fire",
    type: "Website · Concept build",
    categories: ["web"],
    summary: "A bold, mobile-friendly food truck site built around menu, location, and event discovery.",
    tags: ["Food service"],
    image: {
      src: "/images/website-examples/foodTruck.png",
      width: 1899,
      height: 959,
      alt: "Screenshot of the Hearts-a-Fire food truck concept website",
      position: "left top",
    },
    href: "https://foodtruck.dim8labs.com",
    external: true,
  },
  {
    slug: "small-engine-repair",
    title: "Small Engine Repair",
    type: "Website · Concept build",
    categories: ["web"],
    summary: "A straightforward service-business site focused on repairs, availability, and customer contact.",
    tags: ["Repair services"],
    image: {
      src: "/images/website-examples/smallEngine.png",
      width: 1920,
      height: 964,
      alt: "Screenshot of the Small Engine Repair concept website",
      position: "left top",
    },
    href: "https://repair.dim8labs.com",
    external: true,
  },
  {
    slug: "lantern-and-line",
    title: "Lantern & Line",
    type: "Website · Concept build",
    categories: ["web"],
    summary: "An event-focused arts festival site with schedules, artist information, and visitor details.",
    tags: ["Arts & events"],
    image: {
      src: "/images/website-examples/artFestival.png",
      width: 1903,
      height: 917,
      alt: "Screenshot of the Lantern & Line art festival concept website",
      position: "left top",
    },
    href: "https://lantern.dim8labs.com",
    external: true,
  },
  {
    slug: "north-ledger",
    title: "North Ledger",
    type: "Website · Concept build",
    categories: ["web"],
    summary: "A clean professional-services site presenting bookkeeping services and client information.",
    tags: ["Professional services"],
    image: {
      src: "/images/website-examples/Bookkeeper.png",
      width: 1901,
      height: 958,
      alt: "Screenshot of the North Ledger bookkeeping concept website",
      position: "left top",
    },
    href: "https://ledger.dim8labs.com",
    external: true,
  },
];

/** Anchor for the Concept builds section on the Work page. */
export const conceptBuildsHref = "/portfolio/#concept-builds";
