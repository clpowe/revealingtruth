import { describe, expect, it } from "vitest";
import type { FileValue } from "emdash";
import { getMediaFileUrl, isEmDashImage } from "./emdash-media";

const file = (overrides: Partial<FileValue>): FileValue =>
  ({ id: "media-id-1", ...overrides }) as FileValue;

describe("getMediaFileUrl", () => {
  it("returns undefined without a file", () => {
    expect(getMediaFileUrl(undefined)).toBeUndefined();
  });

  it("serves a local file by its storage key, not its media id", () => {
    const url = getMediaFileUrl(file({ meta: { storageKey: "01HABC.mp4" } }));
    expect(url).toBe("/_emdash/api/media/file/01HABC.mp4");
  });

  it("resolves the storage key through a public URL resolver", () => {
    const resolve = (key: string) => `https://media.example.org/${key}`;
    const url = getMediaFileUrl(
      file({ meta: { storageKey: "01HABC.mp4" } }),
      resolve,
    );
    expect(url).toBe("https://media.example.org/01HABC.mp4");
  });

  it("prefers the storage key over a stored URL", () => {
    const url = getMediaFileUrl(
      file({ url: "/old.mp4", meta: { storageKey: "01HABC.mp4" } }),
    );
    expect(url).toBe("/_emdash/api/media/file/01HABC.mp4");
  });

  it("uses the stored URL, then src", () => {
    expect(
      getMediaFileUrl(file({ url: "https://cdn.example.org/a.mp4" })),
    ).toBe("https://cdn.example.org/a.mp4");
    expect(
      getMediaFileUrl(file({ src: "https://cdn.example.org/b.mp4" })),
    ).toBe("https://cdn.example.org/b.mp4");
  });

  it("re-resolves an internal stored URL through the resolver", () => {
    const resolve = (key: string) => `https://media.example.org/${key}`;
    const url = getMediaFileUrl(
      file({ url: "/_emdash/api/media/file/01HABC.mp4" }),
      resolve,
    );
    expect(url).toBe("https://media.example.org/01HABC.mp4");
  });

  it("falls back to the media id only when nothing else is present", () => {
    expect(getMediaFileUrl(file({}))).toBe(
      "/_emdash/api/media/file/media-id-1",
    );
  });
});

describe("isEmDashImage", () => {
  it("is true for an EmDash image value with an id", () => {
    expect(
      isEmDashImage({ id: "media-id-1" } as Parameters<
        typeof isEmDashImage
      >[0]),
    ).toBe(true);
  });

  it("is false for Astro image metadata", () => {
    const metadata = {
      src: "/_astro/a.png",
      width: 10,
      height: 10,
      format: "png",
    };
    expect(isEmDashImage(metadata as Parameters<typeof isEmDashImage>[0])).toBe(
      false,
    );
  });
});
