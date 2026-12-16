import { timingSafeEqual } from "node:crypto";
import { invalidateCatalog } from "@/lib/catalog-server";

export async function POST(request) {
  const token = process.env.CATALOG_REVALIDATE_TOKEN;
  if (!token) return Response.json({ ok: false, message: "Refresh token not configured" }, { status: 503 });
  const provided = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + token);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return Response.json({ ok: false }, { status: 401 });
  try {
    const checked = await invalidateCatalog();
    return Response.json({ ok: true, invalidated: true, validatedAt: checked.updatedAt, counts: checked.counts, message: "Validated; next catalog request refreshes the cache." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, message: "Source failed validation; existing cache not invalidated." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
