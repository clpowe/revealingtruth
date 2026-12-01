export interface CampusCoordinates {
  lat: number;
  lng: number;
  zoom: number;
}

export type CampusKey = "tp" | "wc" | "sp";

// Matches the bounding box extracted into maps/tampa-bay.pmtiles on R2.
export const TAMPA_BAY_BOUNDS = {
  west: -82.88,
  south: 27.65,
  east: -82.1,
  north: 28.42,
} as const;

export const MAP_ZOOM_LIMITS = {
  min: 9,
  max: 18,
} as const;

// Census-verified street coordinates for fixed-address campuses.
// St. Petersburg (sp) rotates weekly and intentionally omits coordinates.
export const campusCoordinates: Partial<Record<CampusKey, CampusCoordinates>> = {
  tp: {
    lat: 27.993877,
    lng: -82.484392,
    zoom: 15,
  },
  wc: {
    lat: 28.192523,
    lng: -82.377772,
    zoom: 15,
  },
};

export function isValidCampusCoordinates(
  coords: CampusCoordinates | undefined,
): coords is CampusCoordinates {
  if (!coords) return false;
  const { lat, lng, zoom } = coords;
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Number.isFinite(zoom) &&
    lat >= TAMPA_BAY_BOUNDS.south &&
    lat <= TAMPA_BAY_BOUNDS.north &&
    lng >= TAMPA_BAY_BOUNDS.west &&
    lng <= TAMPA_BAY_BOUNDS.east &&
    zoom >= MAP_ZOOM_LIMITS.min &&
    zoom <= MAP_ZOOM_LIMITS.max
  );
}

// Same public R2 preview origin used by hero-video.ts. Override with a cached
// custom domain before launch via PUBLIC_MAP_ASSETS_BASE_URL (or
// PUBLIC_HERO_VIDEO_BASE_URL). Set to empty string to force static fallback.
const previewOrigin = "https://pub-67c32fbe2c6e4b858c94913f928e6e5f.r2.dev";

export function resolveMapAssetsBaseUrl(
  env: Record<string, string | boolean | undefined> = import.meta.env ?? {},
): string {
  const configured =
    (typeof env.PUBLIC_MAP_ASSETS_BASE_URL === "string"
      ? env.PUBLIC_MAP_ASSETS_BASE_URL
      : undefined) ??
    (typeof env.PUBLIC_HERO_VIDEO_BASE_URL === "string"
      ? env.PUBLIC_HERO_VIDEO_BASE_URL
      : undefined) ??
    previewOrigin;
  return configured.trim().replace(/\/+$/, "");
}

export function getMapAssetUrls(baseUrl = resolveMapAssetsBaseUrl()) {
  if (!baseUrl) return undefined;
  return {
    pmtilesUrl: `${baseUrl}/maps/tampa-bay.pmtiles`,
    glyphsUrl: `${baseUrl}/maps/fonts/{fontstack}/{range}.pbf`,
  };
}
