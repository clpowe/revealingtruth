import type { ImageMetadata } from "astro";
import type { EditProxy, ImageValue, PortableTextBlock } from "emdash";
import type { AnyImage } from "./emdash-media";

export interface HomeRequiredContent {
  headline?: PortableTextBlock[];
  mission_tag?: string;
  mission_statement?: PortableTextBlock[];
  mission_citation_ref?: string;
  mission_citation_text?: string;
  visit_tag?: string;
  visit_statement?: PortableTextBlock[];
  testimony_quote?: string;
  community_tag?: string;
  community_statement?: PortableTextBlock[];
  values_tag?: string;
  values_statement?: PortableTextBlock[];
  closing_headline?: PortableTextBlock[];
}

const REQUIRED_TEXT_FIELDS = [
  "mission_tag",
  "mission_citation_ref",
  "mission_citation_text",
  "visit_tag",
  "testimony_quote",
  "community_tag",
  "values_tag",
] as const;

const REQUIRED_PORTABLE_TEXT_FIELDS = [
  "headline",
  "mission_statement",
  "visit_statement",
  "community_statement",
  "values_statement",
  "closing_headline",
] as const;

/**
 * Verifies that every required homepage CMS field is populated. Throws so
 * Astro serves 500.astro instead of rendering blank sections or fallback text.
 */
export function assertHomeContent(data: HomeRequiredContent): void {
  for (const field of REQUIRED_TEXT_FIELDS) {
    const value = data[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`index: home.${field} is missing`);
    }
  }

  for (const field of REQUIRED_PORTABLE_TEXT_FIELDS) {
    const value = data[field];
    if (!Array.isArray(value) || value.length === 0) {
      throw new Error(`index: home.${field} is missing`);
    }
  }
}

export interface LeaderEntryLike {
  id: string;
  data: {
    display_name: string;
    role: string;
    name_before: string;
    name_accent: string;
    name_after?: string;
    photo?: ImageValue;
    photo_focus?: string;
    homepage_blurb?: string;
    homepage_order?: number;
  };
  edit: EditProxy;
}

export interface FallbackPhoto {
  image: ImageMetadata;
  alt: string;
  focus?: string;
}

export interface HomepageLeaderCard {
  id: string;
  data: LeaderEntryLike["data"] & {
    homepage_blurb: string;
    homepage_order: number;
  };
  edit: EditProxy;
  photo: { image: AnyImage; alt: string; focus?: string };
}

/**
 * Selects leaders marked for the homepage (numeric `homepage_order` and
 * non-empty `homepage_blurb`), orders them ascending, and resolves each
 * leader's photo with bundled artwork fallback keyed by entry id.
 */
export function buildHomepageLeaders(
  entries: LeaderEntryLike[],
  fallbackPhotos: Partial<Record<string, FallbackPhoto>>,
): HomepageLeaderCard[] {
  const selected = entries
    .filter(
      (
        entry,
      ): entry is LeaderEntryLike & {
        data: LeaderEntryLike["data"] & {
          homepage_blurb: string;
          homepage_order: number;
        };
      } =>
        typeof entry.data.homepage_order === "number" &&
        typeof entry.data.homepage_blurb === "string" &&
        entry.data.homepage_blurb.trim().length > 0,
    )
    .sort((a, b) => a.data.homepage_order - b.data.homepage_order);

  if (selected.length === 0) {
    throw new Error("index: no leaders configured for homepage");
  }

  return selected.map((entry) => {
    const fallback = fallbackPhotos[entry.id];
    const cmsPhoto = entry.data.photo;
    const image = cmsPhoto ?? fallback?.image;
    if (!image) {
      throw new Error(
        `index: homepage leader "${entry.data.display_name}" has no photo`,
      );
    }

    return {
      id: entry.id,
      data: entry.data,
      edit: entry.edit,
      photo: {
        image,
        alt: cmsPhoto?.alt || fallback?.alt || entry.data.display_name,
        focus: entry.data.photo_focus ?? (cmsPhoto ? undefined : fallback?.focus),
      },
    };
  });
}
