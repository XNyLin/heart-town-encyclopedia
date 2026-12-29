import { notFound, permanentRedirect } from "next/navigation";
import CatalogSeoShell from "@/components/CatalogSeoShell";
import { categoryFor, categoryPath, entryPath, findEntry, detailDescription, homeFilterPath, decodeRouteSegment } from "@/lib/catalog-seo.mjs";
import { getSeoEntries, seoMetadata } from "@/lib/catalog-seo-server";

export const dynamic = "force-dynamic";

async function resolve(params) {
  const c = categoryFor(params.category);
  const season = decodeRouteSegment(params.season), name = decodeRouteSegment(params.name);
  if (!c || !season || !name) notFound();
  const entry = findEntry(await getSeoEntries(), c.slug, season, name);
  if (!entry) notFound();
  if (entry.name !== name) permanentRedirect(entryPath(entry));
  return { c, entry };
}

export async function generateMetadata({ params }) {
  const { c, entry } = await resolve(params);
  return seoMetadata(entry.name + "｜心動小鎮" + c.title + "圖鑑（" + entry.season + "）", detailDescription(entry,c), entryPath(entry));
}

export default async function EntryPage({ params }) {
  const { c, entry } = await resolve(params);
  return <CatalogSeoShell active={c.slug}>
    <p><a href={categoryPath(c.slug)}>{c.title}圖鑑</a> ／ {entry.season}</p>
    <h1>{entry.name}｜心動小鎮圖鑑</h1>
    {entry.variants.map((fields,i) => <section className="seo-section" key={i}>
      <h2>{entry.variants.length > 1 ? "圖鑑資料 " + (i+1) : "圖鑑資料"}</h2>
      <dl className="seo-fields"><div><dt>季節</dt><dd>{entry.season}</dd></div>
      {fields.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>)}
    <p>季節限定條目不一定仍可取得；未提供的條件以遊戲內實際資料為準。</p>
    <div className="seo-actions">
      <a className="seo-action" href={homeFilterPath(c.slug,entry)}>開啟圖鑑工具・記錄星級與精通</a>
      <a className="seo-action" href={categoryPath(c.slug)}>查看全部{c.title}</a>
    </div>
  </CatalogSeoShell>;
}
