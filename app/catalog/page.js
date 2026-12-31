import CatalogSeoShell from "@/components/CatalogSeoShell";
import { INDEX_CATEGORIES, categoryPath } from "@/lib/catalog-seo.mjs";
import { seoMetadata } from "@/lib/catalog-seo-server";

export const metadata = seoMetadata("心動小鎮圖鑑分類索引｜Heartopia", "魚、蟲、鳥、貝、烹飪、園藝、成就圖鑑分類及條目查詢。", "/catalog");

export default function CatalogIndex() {
  return <CatalogSeoShell>
    <h1>心動小鎮圖鑑分類索引</h1>
    <p>依分類查閱公開圖鑑與條目。記錄星級、精通及成就達成狀態請回到圖鑑工具。</p>
    {INDEX_CATEGORIES.map(c => <section className="seo-section" key={c.slug}>
      <h2><a href={categoryPath(c.slug)}>{c.title}圖鑑</a></h2>
      <p>{c.description}</p>
    </section>)}
    <a className="seo-action" href="/">開啟圖鑑工具</a>
  </CatalogSeoShell>;
}
