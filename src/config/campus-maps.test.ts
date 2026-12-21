import { describe, expect, it } from "vitest";
import {
  campusCoordinates,
  getMapAssetUrls,
  isValidCampusCoordinates,
  MAP_ZOOM_LIMITS,
  resolveMapAssetsBaseUrl,
  TAMPA_BAY_BOUNDS,
} from "./campus-maps";

describe("campusCoordinates", () => {
  it("defines valid Tampa Bay coordinates for Tampa and Wesley Chapel", () => {
    expect(isValidCampusCoordinates(campusCoordinates.tp)).toBe(true);
    expect(isValidCampusCoordinates(campusCoordinates.wc)).toBe(true);

    for (const key of ["tp", "wc"] as const) {
      const coords = campusCoordinates[key]!;
      expect(coords.lat).toBeGreaterThanOrEqual(TAMPA_BAY_BOUNDS.south);
      expect(coords.lat).toBeLessThanOrEqual(TAMPA_BAY_BOUNDS.north);
      expect(coords.lng).toBeGreaterThanOrEqual(TAMPA_BAY_BOUNDS.west);
      expect(coords.lng).toBeLessThanOrEqual(TAMPA_BAY_BOUNDS.east);
      expect(coords.zoom).toBeGreaterThanOrEqual(MAP_ZOOM_LIMITS.min);
      expect(coords.zoom).toBeLessThanOrEqual(MAP_ZOOM_LIMITS.max);
    }
  });

  it("omits coordinates for St. Petersburg while its meeting location varies weekly", () => {
    expect(campusCoordinates.sp).toBeUndefined();
    expect(isValidCampusCoordinates(campusCoordinates.sp)).toBe(false);
  });

  it("rejects out-of-bounds or invalid coordinates", () => {
    expect(
      isValidCampusCoordinates({ lat: 40.7128, lng: -74.006, zoom: 15 }),
    ).toBe(false);
    expect(
      isValidCampusCoordinates({ lat: 27.99, lng: -82.48, zoom: 22 }),
    ).toBe(false);
    expect(
      isValidCampusCoordinates({ lat: Number.NaN, lng: -82.48, zoom: 15 }),
    ).toBe(false);
  });
});

describe("map asset URL resolution", () => {
  it("resolves default preview R2 URLs when no override is configured", () => {
    const base = resolveMapAssetsBaseUrl({});
    const urls = getMapAssetUrls(base);
    expect(urls?.pmtilesUrl).toMatch(/^https:\/\/.+\/maps\/tampa-bay\.pmtiles$/);
    expect(urls?.glyphsUrl).toMatch(
      /^https:\/\/.+\/maps\/fonts\/\{fontstack\}\/\{range\}\.pbf$/,
    );
  });

  it("prefers PUBLIC_MAP_ASSETS_BASE_URL and strips trailing slashes", () => {
    const base = resolveMapAssetsBaseUrl({
      PUBLIC_MAP_ASSETS_BASE_URL: "https://media.revealingtruth.org///",
      PUBLIC_HERO_VIDEO_BASE_URL: "https://other.example.com",
    });
    expect(getMapAssetUrls(base)).toEqual({
      pmtilesUrl: "https://media.revealingtruth.org/maps/tampa-bay.pmtiles",
      glyphsUrl:
        "https://media.revealingtruth.org/maps/fonts/{fontstack}/{range}.pbf",
    });
  });

  it("disables live map assets when explicitly set to empty string", () => {
    const base = resolveMapAssetsBaseUrl({ PUBLIC_MAP_ASSETS_BASE_URL: "" });
    expect(getMapAssetUrls(base)).toBeUndefined();
  });
});
