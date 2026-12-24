/**
 * Absolute canonical URL for a request path. Pages are listed in the sitemap
 * with a trailing slash, so the canonical adds one, except for the root and
 * for paths that name a file (such as /sitemap.xml).
 */
export function canonicalUrl(pathname: string, origin: URL | string): string {
  const url = new URL(pathname, origin);
  const lastSegment = url.pathname.split("/").pop() ?? "";
  if (!url.pathname.endsWith("/") && !/\.[A-Za-z0-9]+$/.test(lastSegment)) {
    url.pathname += "/";
  }
  return url.href;
}
