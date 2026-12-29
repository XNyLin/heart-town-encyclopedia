import { cache } from "react";
import { getCachedCatalog } from "./catalog-server";
import { catalogEntries } from "./catalog-seo.mjs";
import { SITE_ORIGIN, SITE_TITLE } from "./site-url";

// Share the existing validated public data cache. If it cannot be read, fail
// transiently rather than treating a missing live entry as a permanent 404.
export const getSeoEntries = cache(async () => catalogEntries((await getCachedCatalog()).csv));

export function seoMetadata(title, description, path) {
  const url = SITE_ORIGIN + path;
  const image = SITE_ORIGIN + "/share-preview";
  return {
    title, description, alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: { title, description, url, type: "website", locale: "zh_TW", siteName: SITE_TITLE, images: [{url: image,width:1200,height:630}] },
    twitter: { card: "summary_large_image", title, description, images: [image] }
  };
}
