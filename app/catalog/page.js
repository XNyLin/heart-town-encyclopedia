import CatalogSeoShell from "@/components/CatalogSeoShell";
import { CATEGORIES, categoryPath } from "@/lib/catalog-seo.mjs";
import { seoMetadata } from "@/lib/catalog-seo-server";

export const metadata = seoMetadata("心動小鎮圖鑑分類索引｜Heartopia", "魚、蟲、鳥、貝、烹飪、園藝圖鑑分類及單條目查詢。", "/catalog");

export default function CatalogIndex() {
  return <CatalogSeoShell>
    <h1>心動小鎮圖鑑分類索引</h1>
    <p>依分類查閱公開圖鑑與個別條目。記錄星級及精通請回到圖鑑工具。</p>
    {CATEGORIES.map(c => <section className="seo-section" key={c.slug}>
      <h2><a href={categoryPath(c.slug)}>{c.title}圖鑑</a></h2>
      <p>{c.description}</p>
    </section>)}
    <a className="seo-action" href="/">開啟圖鑑工具</a>
  </CatalogSeoShell>;
}
