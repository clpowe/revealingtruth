import type { ImageMetadata } from "astro";
import type { EditProxy, PortableTextBlock } from "emdash";
import { describe, expect, it } from "vitest";
import {
  assertHomeContent,
  buildHomepageLeaders,
  type HomeRequiredContent,
  type LeaderEntryLike,
} from "./home-page";

const block = (text: string): PortableTextBlock[] => [
  {
    _type: "block",
    _key: "k1",
    style: "normal",
    children: [{ _type: "span", _key: "s1", text, marks: [] }],
  },
];

const validHome = (): HomeRequiredContent => ({
  headline: block("Experience new life!"),
  mission_tag: "our mission",
  mission_statement: block("To reveal Christ"),
  mission_citation_ref: "Jeremiah 33:6",
  mission_citation_text: "Peace and Truth",
  visit_tag: "visit us",
  visit_statement: block("Three locations one family."),
  testimony_quote: "We are Revealing Truth Church.",
  community_tag: "our community",
  community_statement: block("Church is better together."),
  values_tag: "our values",
  values_statement: block("Our core values are who we are."),
  closing_headline: block("Join us this Sunday"),
});

const stubImage = {
  src: "/stub.png",
  width: 800,
  height: 400,
  format: "png",
} as ImageMetadata;

const noopEdit = {} as EditProxy;

describe("assertHomeContent", () => {
  it("passes when every required field is populated", () => {
    expect(() => assertHomeContent(validHome())).not.toThrow();
  });

  it("throws when a required string field is blank", () => {
    expect(() =>
      assertHomeContent({ ...validHome(), mission_tag: "   " }),
    ).toThrow("index: home.mission_tag is missing");
  });

  it("throws when a required portableText field is empty", () => {
    expect(() =>
      assertHomeContent({ ...validHome(), closing_headline: [] }),
    ).toThrow("index: home.closing_headline is missing");
  });
});

describe("buildHomepageLeaders", () => {
  const leader = (
    id: string,
    overrides: Partial<LeaderEntryLike["data"]> = {},
  ): LeaderEntryLike => ({
    id,
    edit: noopEdit,
    data: {
      display_name: id,
      role: "senior pastors",
      name_before: "Pastors",
      name_accent: "Powe",
      ...overrides,
    },
  });

  it("filters to leaders with homepage_order and blurb, sorted ascending", () => {
    const entries = [
      leader("leader-deborah-powe", {
        display_name: "Pastor Deborah",
        homepage_order: 2,
        homepage_blurb: "Blurb 2",
      }),
      leader("leader-campus-only", {
        display_name: "Campus Pastor",
      }),
      leader("leader-bryan-rashida-powe", {
        display_name: "Pastors Bryan & Rashida",
        homepage_order: 1,
        homepage_blurb: "Blurb 1",
      }),
    ];

    const result = buildHomepageLeaders(entries, {
      "leader-deborah-powe": { image: stubImage, alt: "Deborah" },
      "leader-bryan-rashida-powe": {
        image: stubImage,
        alt: "Bryan & Rashida",
        focus: "50% 25%",
      },
    });

    expect(result.map((r) => r.id)).toEqual([
      "leader-bryan-rashida-powe",
      "leader-deborah-powe",
    ]);
    expect(result[0].photo.focus).toBe("50% 25%");
    expect(result[1].photo.alt).toBe("Deborah");
  });

  it("throws when no leaders are configured for the homepage", () => {
    expect(() =>
      buildHomepageLeaders([leader("leader-a")], {
        "leader-a": { image: stubImage, alt: "A" },
      }),
    ).toThrow("index: no leaders configured for homepage");
  });

  it("throws when a homepage leader has neither CMS photo nor bundled fallback", () => {
    expect(() =>
      buildHomepageLeaders(
        [
          leader("leader-new", {
            display_name: "New Pastor",
            homepage_order: 1,
            homepage_blurb: "Blurb",
          }),
        ],
        {},
      ),
    ).toThrow('index: homepage leader "New Pastor" has no photo');
  });
});
