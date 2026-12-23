import { describe, expect, it, vi } from "vitest";
import { cmsFailure } from "./cms-failure";

describe("cmsFailure", () => {
  it("turns off caching, then throws with the cause attached", () => {
    const set = vi.fn();
    const cause = new Error("db down");
    expect(() =>
      cmsFailure(
        { enabled: true, set },
        "index: home entry query failed",
        cause,
      ),
    ).toThrow("index: home entry query failed");
    expect(set).toHaveBeenCalledWith(false);
    try {
      cmsFailure({ enabled: true, set }, "x", cause);
    } catch (error) {
      expect((error as Error).cause).toBe(cause);
    }
  });

  it("throws without touching a disabled cache", () => {
    const set = vi.fn();
    expect(() => cmsFailure({ enabled: false, set }, "x")).toThrow("x");
    expect(set).not.toHaveBeenCalled();
  });

  it("throws when there is no cache object", () => {
    expect(() => cmsFailure(undefined, "x")).toThrow("x");
  });
});
