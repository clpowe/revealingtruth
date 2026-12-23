import { describe, expect, it } from "vitest";
import { campusVisit } from "./campus-visit";

const map = { src: "/map.webp", width: 1, height: 1, format: "webp" as const };
const campus = {
  slug: "tampa",
  lat: 0,
  lng: -82,
  address_line_1: "1 Main St",
  address_line_2: "Tampa, FL",
  gathering_label: "Sunday gatherings",
};

describe("campusVisit", () => {
  it("builds the visit details", () => {
    expect(campusVisit(campus, map)).toEqual({
      map,
      coordinates: { lat: 0, lng: -82, zoom: 15 },
      addressLines: ["1 Main St", "Tampa, FL"],
      gatheringLabel: "Sunday gatherings",
    });
  });

  it("has none for a campus that rotates weekly", () => {
    expect(campusVisit({ slug: "sp", rotates_weekly: true })).toBeUndefined();
  });

  it("names every missing piece", () => {
    expect(() =>
      campusVisit({ ...campus, address_line_2: "", lat: undefined }),
    ).toThrow(
      "campus: tampa needs address line 2, a latitude, a map image in src/config/campus-artwork.ts",
    );
  });
});
