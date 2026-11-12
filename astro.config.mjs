import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://dim8labs.com",
  output: "static",
  trailingSlash: "always",
  integrations: [
    sitemap({
      // Retired placeholder URL: a redirect stub only (see its page source).
      filter: (page) => !page.includes("/portfolio/projects/placeholder/"),
    }),
  ],
});
