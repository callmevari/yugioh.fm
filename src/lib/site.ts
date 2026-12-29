import type { Metadata } from "next";

/**
 * Public address of the site, used for canonical links and share previews.
 * When the domain changes: set NEXT_PUBLIC_SITE_URL (or edit the default); "npm run export"
 * rewrites public/robots.txt and public/sitemap.xml with it.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://forbiddenmemories.net";
export const SITE_NAME = "ForbiddenMemories.net";

export const SHARE_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: "ForbiddenMemories.net: calculadora de fusiones de Yu-Gi-Oh! Forbidden Memories" };

/**
 * Title, description, canonical link and share preview for one page.
 * A page's openGraph replaces the layout's whole block, so the image and site name are repeated here.
 */
export function pageMeta(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "es_AR", alternateLocale: ["en_US", "pt_BR"], title: title + " · " + SITE_NAME, description, url: path, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: title + " · " + SITE_NAME, description, images: [SHARE_IMAGE.url] },
  };
}
