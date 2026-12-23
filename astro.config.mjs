// @ts-check
import react from "@astrojs/react";
import emdash from "emdash/astro";
import { d1, r2 } from "@emdash-cms/cloudflare";
import { defineConfig, fontProviders } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import { cacheCloudflare } from "@astrojs/cloudflare/cache";

import sitemap from "@astrojs/sitemap";
import { readFileSync } from "node:fs";

// Campus pages render on demand (see routeRules), so the sitemap lists them
// from the seed rather than from prerendered routes
/** @type {{ content: { campuses: { slug: string }[] } }} */
const seed = JSON.parse(
  readFileSync(new URL("./seed/seed.json", import.meta.url), "utf8"),
);
const campusSlugs = seed.content.campuses.map((campus) => campus.slug);

// https://astro.build/config
export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  site: "https://www.revealingtruth.org/",

  cache: {
    provider: cacheCloudflare(),
  },
  routeRules: {
    "/": { maxAge: 3600, swr: 86400, tags: ["pages", "all"] },
    "/privacy": { maxAge: 86400, swr: 604800, tags: ["pages", "all"] },
    "/locations/[campus]": {
      maxAge: 3600,
      swr: 86400,
      tags: ["campuses", "leaders", "all"],
    },
  },

  fonts: [
    {
      provider: fontProviders.google(),
      name: "Archivo",
      cssVariable: "--font-archivo",
      weights: ["100 900"],
      styles: ["normal"],
      fallbacks: ["Helvetica Neue", "Arial", "sans-serif"],
      options: {
        experimental: {
          // Width axis powers `font-stretch` in .font-display
          variableAxis: { wdth: [["62", "125"]] },
        },
      },
    },
    {
      provider: fontProviders.google(),
      name: "Instrument Serif",
      cssVariable: "--font-instrument-serif",
      weights: [400],
      styles: ["normal", "italic"],
      fallbacks: ["Times New Roman", "serif"],
    },
    {
      provider: fontProviders.google(),
      name: "DM Sans",
      cssVariable: "--font-dm-sans",
      weights: ["400 700"],
      styles: ["normal"],
      fallbacks: ["system-ui", "sans-serif"],
    },
  ],

  integrations: [
    react(),
    emdash({
      database: d1({ binding: "PRAYER_DB", session: "auto", coalesce: true }),
      storage: r2({ binding: "MEDIA" }),
      migrations: { runtime: "auto" },
      toolbar: "client",
    }),
    sitemap({
      customPages: campusSlugs.map(
        (slug) => `https://www.revealingtruth.org/locations/${slug}/`,
      ),
      filter: (page) =>
        !page.includes("/components") &&
        !page.includes("/prayer/thank-you") &&
        !page.includes("/_emdash"),
    }),
  ],

  security: {
    checkOrigin: true,
    actionBodySizeLimit: 16 * 1024,
  },
});
