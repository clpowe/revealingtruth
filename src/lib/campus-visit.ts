import type { ImageMetadata } from "astro";

interface VisitFields {
  slug: string | null;
  rotates_weekly?: boolean;
  lat?: number;
  lng?: number;
  map_zoom?: number;
  address_line_1?: string;
  address_line_2?: string;
  gathering_label?: string;
}

// Everything the "plan your visit" section needs. A campus that rotates weekly
// has no fixed place, so no section. Any other campus must be complete: it is an
// error rather than a section that silently vanishes
export function campusVisit(data: VisitFields, map?: ImageMetadata) {
  if (data.rotates_weekly === true) return undefined;

  const { lat, lng, address_line_1, address_line_2, gathering_label } = data;
  if (
    map &&
    gathering_label &&
    address_line_1 &&
    address_line_2 &&
    typeof lat === "number" &&
    typeof lng === "number"
  ) {
    const addressLines: [string, string] = [address_line_1, address_line_2];
    return {
      map,
      coordinates: { lat, lng, zoom: data.map_zoom ?? 15 },
      addressLines,
      gatheringLabel: gathering_label,
    };
  }

  const missing = [
    !gathering_label && "a gathering label",
    !address_line_1 && "address line 1",
    !address_line_2 && "address line 2",
    typeof lat !== "number" && "a latitude",
    typeof lng !== "number" && "a longitude",
    !map && "a map image in src/config/campus-artwork.ts",
  ].filter(Boolean);
  throw new Error(`campus: ${data.slug} needs ${missing.join(", ")}`);
}
