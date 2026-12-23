import type { ImageMetadata } from "astro";
import { seo } from "../config/seo";
import { canonicalUrl } from "./canonical-url";

export interface PageSeoProps {
  // Omit on the home page to render the site name alone
  title?: string;
  description?: string;
  image?: ImageMetadata | string;
  imageAlt?: string;
  noindex?: boolean;
  type?: "website" | "article";
}

/** The CMS entry's SEO panel, where set values override the template */
export interface SeoPanel {
  title?: string | null;
  image?: string | null;
}

export interface PageMeta {
  fullTitle: string;
  description: string;
  canonical: string;
  /** Absolute URL of the template image */
  image: string;
  /** Alt and size describe the template image, so a panel image has neither */
  imageAlt?: string;
  imageSize?: { width: number; height: number };
  noindex: boolean;
  type: "website" | "article";
}

export function resolvePageMeta(
  props: PageSeoProps,
  pathname: string,
  origin: URL | string,
  panel?: SeoPanel,
): PageMeta {
  const {
    description = seo.defaultDescription,
    image = seo.defaultImage,
    imageAlt = seo.defaultImageAlt,
    noindex = false,
    type = "website",
  } = props;

  const title = panel?.title || props.title;
  const fullTitle =
    title && title !== seo.siteName
      ? `${title}${seo.titleSeparator}${seo.siteName}`
      : seo.siteName;

  const imageSrc = typeof image === "string" ? image : image.src;

  return {
    fullTitle,
    description,
    canonical: canonicalUrl(pathname, origin),
    image: new URL(imageSrc, origin).href,
    imageAlt: panel?.image ? undefined : imageAlt,
    imageSize:
      panel?.image || typeof image === "string"
        ? undefined
        : { width: image.width, height: image.height },
    noindex,
    type,
  };
}
