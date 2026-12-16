import { unstable_cache, revalidateTag } from "next/cache";
import { CATALOG_TAG, CATALOG_TTL, BASE_COUNTS, validateCatalog } from "./catalog-validation.mjs";

const SHEET_URL = "https://docs.google.com/spreadsheets/d/1dCQmBErMhSXriigbgKQma1dQ2q7qNAo2AUTWiFv_AsQ/export?format=csv&gid=1514414564";
let lastCounts = BASE_COUNTS;

async function fetchValidatedCatalog() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(SHEET_URL, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("Catalog upstream HTTP " + res.status);
    const csv = await res.text();
    const counts = validateCatalog(csv, lastCounts);
    lastCounts = counts;
    return { csv, counts, updatedAt: new Date().toISOString(), source: "cache" };
  } finally { clearTimeout(timeout); }
}

// Only successfully validated values enter the shared Next.js Data Cache.
// Time-based revalidation retains the last successful value if refresh throws.
const readCachedCatalog = unstable_cache(fetchValidatedCatalog, ["heartopia-catalog-validated-v2"], { revalidate: CATALOG_TTL, tags: [CATALOG_TAG] });

export async function getCachedCatalog() {
  const value = await readCachedCatalog();
  // On a cache hit, retain its counts for validation of a later refresh.
  lastCounts = value.counts;
  return value;
}

export async function invalidateCatalog() {
  const checked = await fetchValidatedCatalog();
  revalidateTag(CATALOG_TAG);
  return checked;
}
