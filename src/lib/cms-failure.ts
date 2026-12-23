/** The part of Astro's cache object a failing page needs */
interface CacheControl {
  readonly enabled: boolean;
  set(input: false): void;
}

/**
 * Stops a CMS failure from being cached, then throws so Astro renders
 * 500.astro. Visitors get the error page, never stale or built-in content.
 */
export function cmsFailure(
  cache: CacheControl | undefined,
  message: string,
  cause?: unknown,
): never {
  if (cache?.enabled) cache.set(false);
  throw new Error(message, { cause });
}
