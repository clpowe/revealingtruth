import { describe, expect, it } from "vitest";
import { seo } from "../config/seo";
import { resolvePageMeta } from "./page-meta";

const origin = "https://www.revealingtruth.org";
const image = {
  src: "/_astro/share.png",
  width: 1200,
  height: 630,
  format: "png" as const,
};

describe("resolvePageMeta", () => {
  it("uses the site name alone without a page title", () => {
    expect(resolvePageMeta({}, "/", origin).fullTitle).toBe(seo.siteName);
    expect(
      resolvePageMeta({ title: seo.siteName }, "/", origin).fullTitle,
    ).toBe(seo.siteName);
  });

  it("joins the page title and site name with the separator", () => {
    expect(
      resolvePageMeta({ title: "About" }, "/about", origin).fullTitle,
    ).toBe(`About${seo.titleSeparator}${seo.siteName}`);
  });

  it("prefers a set panel title over the template title", () => {
    const meta = resolvePageMeta({ title: "About" }, "/about", origin, {
      title: "Our Story",
    });
    expect(meta.fullTitle).toBe(
      `Our Story${seo.titleSeparator}${seo.siteName}`,
    );
  });

  it("keeps the template title when the panel title is empty", () => {
    const meta = resolvePageMeta({ title: "About" }, "/about", origin, {
      title: null,
    });
    expect(meta.fullTitle).toBe(`About${seo.titleSeparator}${seo.siteName}`);
  });

  it("drops alt and size when the panel sets an image", () => {
    const meta = resolvePageMeta({ image, imageAlt: "Choir" }, "/", origin, {
      image: "/_emdash/media/panel.jpg",
    });
    expect(meta.imageAlt).toBeUndefined();
    expect(meta.imageSize).toBeUndefined();
  });

  it("gives an ImageMetadata image its size and an absolute URL", () => {
    const meta = resolvePageMeta({ image, imageAlt: "Choir" }, "/", origin);
    expect(meta.image).toBe(`${origin}/_astro/share.png`);
    expect(meta.imageAlt).toBe("Choir");
    expect(meta.imageSize).toEqual({ width: 1200, height: 630 });
  });

  it("gives a string image no size", () => {
    const meta = resolvePageMeta({ image: "/share.jpg" }, "/", origin);
    expect(meta.image).toBe(`${origin}/share.jpg`);
    expect(meta.imageAlt).toBe(seo.defaultImageAlt);
    expect(meta.imageSize).toBeUndefined();
  });

  it("adds a trailing slash to the canonical URL", () => {
    expect(resolvePageMeta({}, "/about", origin).canonical).toBe(
      `${origin}/about/`,
    );
  });
});
