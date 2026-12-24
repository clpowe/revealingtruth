import { getSiteSettingsWithCacheHint } from "emdash";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadCmsPage } from "./cms-page";

vi.mock("emdash", () => ({ getSiteSettingsWithCacheHint: vi.fn() }));

const settingsLookup = vi.mocked(getSiteSettingsWithCacheHint);
const hint = (tag: string) => ({ tags: [tag] });

describe("loadCmsPage", () => {
  beforeEach(() => {
    settingsLookup.mockResolvedValue({ data: {}, cacheHint: hint("settings") });
  });

  it("returns results by name and sets hints in order, settings first", async () => {
    const set = vi.fn();
    const home = { entry: "home", cacheHint: hint("home") };
    const campuses = { entries: [], cacheHint: hint("campuses") };

    const result = await loadCmsPage({ set }, "index", {
      home: Promise.resolve(home),
      campuses: Promise.resolve(campuses),
    });

    expect(result).toEqual({ home, campuses });
    expect(set.mock.calls).toEqual([
      [hint("settings")],
      [hint("home")],
      [hint("campuses")],
    ]);
  });

  it("throws on a query error with its cause and sets no hints", async () => {
    const set = vi.fn();
    const cause = new Error("db down");

    const load = loadCmsPage({ set }, "index", {
      home: Promise.resolve({ cacheHint: hint("home") }),
      campuses: Promise.resolve({ error: cause, cacheHint: {} }),
    });

    await expect(load).rejects.toMatchObject({
      message: "index: campuses query failed",
      cause,
    });
    expect(set).not.toHaveBeenCalled();
  });

  it("passes on a rejected settings lookup", async () => {
    const set = vi.fn();
    const cause = new Error("settings down");
    settingsLookup.mockRejectedValue(cause);

    await expect(loadCmsPage({ set }, "index", {})).rejects.toBe(cause);
    expect(set).not.toHaveBeenCalled();
  });
});
