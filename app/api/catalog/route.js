import { headers } from "next/headers";
import { getCachedCatalog } from "@/lib/catalog-server";
import snapshot from "@/public/catalog-snapshot.json";

export async function GET() {
  // Opt out of full-route caching while keeping the validated Data Cache.
  headers();
  try {
    const catalog = await getCachedCatalog();
    return Response.json(catalog, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Catalog refresh unavailable:", error.message);
    return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  }
}
