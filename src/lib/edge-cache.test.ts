import { describe, expect, it } from "vitest";
import { hasEditorCookie, isPrivateCacheControl } from "./edge-cache";

describe("hasEditorCookie", () => {
  it("ignores requests without cookies", () => {
    expect(hasEditorCookie(null)).toBe(false);
    expect(hasEditorCookie("")).toBe(false);
  });

  it("ignores analytics and consent cookies", () => {
    expect(hasEditorCookie("ph_phc_abc123_posthog=%7B%7D; theme=dark")).toBe(
      false,
    );
  });

  it("matches the session and EmDash editor cookies", () => {
    expect(hasEditorCookie("astro-session=abc")).toBe(true);
    expect(hasEditorCookie("__Host-astro-session=abc")).toBe(true);
    expect(hasEditorCookie("theme=dark; emdash-edit-mode=true")).toBe(true);
    expect(hasEditorCookie("emdash_setup_nonce=abc")).toBe(true);
    expect(hasEditorCookie("__Host-emdash-session=abc")).toBe(true);
  });

  it("does not match names that only contain the word", () => {
    expect(hasEditorCookie("my-emdash-note=1")).toBe(false);
    expect(hasEditorCookie("not-astro-session=1")).toBe(false);
  });
});

describe("isPrivateCacheControl", () => {
  it("treats private and no-store responses as personal", () => {
    expect(isPrivateCacheControl("private, max-age=0")).toBe(true);
    expect(isPrivateCacheControl("no-store")).toBe(true);
  });

  it("leaves public or missing Cache-Control alone", () => {
    expect(isPrivateCacheControl("public, max-age=60")).toBe(false);
    expect(isPrivateCacheControl(null)).toBe(false);
  });
});
