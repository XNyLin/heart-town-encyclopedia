import { notFound } from "next/navigation";
import CatalogSeoShell from "@/components/CatalogSeoShell";
import { categoryFor, categoryPath, entryPath, homeFilterPath } from "@/lib/catalog-seo.mjs";
import { getSeoEntries, seoMetadata } from "@/lib/catalog-seo-server";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }) {
  const c = categoryFor(params.category);
  if (!c) notFound();
  return seoMetadata("心動小鎮" + c.title + "圖鑑｜Heartopia", c.description, categoryPath(c.slug));
}

export default async function CategoryPage({ params }) {
  const c = categoryFor(params.category);
  if (!c) notFound();
  const entries = (await getSeoEntries()).filter(e => e.category === c.slug);
  const seasons = [...new Set(entries.map(e => e.season))].sort((a,b) => a==="常駐" ? -1 : b==="常駐" ? 1 : 0);
  return <CatalogSeoShell active={c.slug}>
    <h1>心動小鎮{c.title}圖鑑</h1>
    <p>{c.description} 共 {entries.length} 個已公開條目（含季節限定；不代表目前可取得）。</p>
    <a className="seo-action" href={homeFilterPath(c.slug)}>開啟{c.title}圖鑑工具</a>
    {seasons.map(s => <section key={s} className="seo-section">
      <h2>{s}</h2>
      <ul className="seo-list">{entries.filter(e => e.season === s).map(e => <li key={entryPath(e)}><a href={entryPath(e)}>{e.name}</a></li>)}</ul>
    </section>)}
  </CatalogSeoShell>;
}
