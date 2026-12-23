import type { ImageMetadata } from "astro";
import type { FileValue, ImageValue } from "emdash";

export type AnyImage = ImageMetadata | ImageValue;

const INTERNAL_MEDIA_PREFIX = "/_emdash/api/media/file/";

export function isEmDashImage(image: AnyImage): image is ImageValue {
  return "id" in image && typeof image.id === "string";
}

/**
 * Render URL for an EmDash file. Mirrors EmDash's buildRenderMediaUrl: the
 * storage key wins (the proxy route is keyed by it, not by media id), then a
 * stored URL, then src, and a bare id only as a last resort. Pass
 * `Astro.locals.emdash?.getPublicMediaUrl` as `resolve` so a configured
 * public URL is used.
 */
export function getMediaFileUrl(
  file: FileValue | undefined,
  resolve?: (storageKey: string) => string,
): string | undefined {
  if (!file) return undefined;

  const storageKey = file.meta?.storageKey;
  if (typeof storageKey === "string" && storageKey) {
    return resolve
      ? resolve(storageKey)
      : `${INTERNAL_MEDIA_PREFIX}${encodeURIComponent(storageKey)}`;
  }

  const url = file.url ?? file.src;
  if (url) {
    if (resolve && url.startsWith(INTERNAL_MEDIA_PREFIX)) {
      const key = url.slice(INTERNAL_MEDIA_PREFIX.length);
      if (/^[A-Za-z0-9._-]+$/.test(key)) return resolve(key);
    }
    return url;
  }

  return file.id
    ? `${INTERNAL_MEDIA_PREFIX}${encodeURIComponent(file.id)}`
    : undefined;
}
