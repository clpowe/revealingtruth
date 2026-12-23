import { getSiteSettingsWithCacheHint, type CacheHint } from "emdash";

interface CacheControl {
  set(hint: CacheHint): void;
}

/** The part of an EmDash entry or collection result the loader reads */
interface QueryResult {
  error?: Error;
  cacheHint: CacheHint;
}

/**
 * Runs a page's EmDash queries and sets their cache hints. Any failure throws
 * so Astro renders 500.astro, never stale or built-in content.
 */
export async function loadCmsPage<
  Queries extends Record<string, Promise<QueryResult>>,
>(
  cache: CacheControl,
  label: string,
  queries: Queries,
): Promise<{ [Name in keyof Queries]: Awaited<Queries[Name]> }> {
  const [settings, ...results] = await Promise.all([
    // Site settings drive the noindex of EmDashHead, so a failed lookup is fatal
    getSiteSettingsWithCacheHint(),
    ...Object.entries(queries).map(
      async ([name, query]) => [name, await query] as const,
    ),
  ]);

  for (const [name, { error }] of results) {
    if (error) {
      throw new Error(`${label}: ${name} query failed`, { cause: error });
    }
  }

  // Settings tag first, so the page is purged when settings change
  cache.set(settings.cacheHint);
  for (const [, { cacheHint }] of results) cache.set(cacheHint);

  // fromEntries drops the per-name types, which the return type restores
  return Object.fromEntries(results) as {
    [Name in keyof Queries]: Awaited<Queries[Name]>;
  };
}
