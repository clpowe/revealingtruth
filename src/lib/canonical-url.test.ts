import { describe, expect, it } from "vitest";
import { canonicalUrl } from "./canonical-url";

const origin = "https://www.revealingtruth.org";

describe("canonicalUrl", () => {
  it("adds a trailing slash to a page path", () => {
    expect(canonicalUrl("/locations/tampa", origin)).toBe(
      "https://www.revealingtruth.org/locations/tampa/",
    );
    expect(canonicalUrl("/privacy", origin)).toBe(
      "https://www.revealingtruth.org/privacy/",
    );
  });

  it("leaves a path that already ends in a slash alone", () => {
    expect(canonicalUrl("/locations/tampa/", origin)).toBe(
      "https://www.revealingtruth.org/locations/tampa/",
    );
  });

  it("keeps the root as /", () => {
    expect(canonicalUrl("/", origin)).toBe("https://www.revealingtruth.org/");
  });

  it("leaves paths whose last segment has a file extension untouched", () => {
    expect(canonicalUrl("/sitemap-index.xml", origin)).toBe(
      "https://www.revealingtruth.org/sitemap-index.xml",
    );
    expect(canonicalUrl("/favicon.ico", origin)).toBe(
      "https://www.revealingtruth.org/favicon.ico",
    );
  });
});
