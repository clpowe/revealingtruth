import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";
import { canonicalUrl } from "../lib/canonical-url";

// EmDash's built-in /sitemap.xml is not used because it lists the home entry as
// /home and omits the trailing slash our canonicals use. This static route
// deliberately takes precedence over EmDash's /sitemap-[collection].xml.

export const prerender = false;

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = async ({ site, url }) => {
  const { entries, error } = await getEmDashCollection("campuses", {
    orderBy: { sort_order: "asc" },
  });
  if (error) {
    throw new Error("sitemap-campuses: campuses query failed", { cause: error });
  }

  const urls = entries
    .filter((entry) => entry.data.slug)
    .map(
      (entry) =>
        `  <url><loc>${escapeXml(canonicalUrl(`/locations/${entry.data.slug}`, site ?? url))}</loc></url>`,
    );

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
