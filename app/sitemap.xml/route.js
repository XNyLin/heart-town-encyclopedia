import { getSeoEntries } from "@/lib/catalog-seo-server";
import { sitemapPaths } from "@/lib/catalog-seo.mjs";
import { SITE_ORIGIN } from "@/lib/site-url";

export const dynamic = "force-dynamic";
const escapeXml = value => value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");

export async function GET() {
  try {
    const paths = sitemapPaths(await getSeoEntries());
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      paths.map(path => "  <url><loc>" + escapeXml(SITE_ORIGIN + path) + "</loc></url>").join("\n") + "\n</urlset>\n";
    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    console.error("SEO sitemap catalog unavailable:", error.message);
    return new Response("Catalog temporarily unavailable", { status: 503, headers: { "Retry-After": "300", "Cache-Control": "no-store" } });
  }
}
