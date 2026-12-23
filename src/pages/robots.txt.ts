import type { APIRoute } from "astro";

export const prerender = true;

const getRobotsTxt = (sitemapURLs: URL[]) => `User-agent: *
Allow: /
Disallow: /components
Disallow: /_emdash/

${sitemapURLs.map((sitemapURL) => `Sitemap: ${sitemapURL.href}`).join("\n")}
`;

export const GET: APIRoute = ({ site }) => {
  const sitemapURLs = [
    new URL("sitemap-index.xml", site),
    new URL("sitemap-campuses.xml", site),
  ];
  return new Response(getRobotsTxt(sitemapURLs), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
