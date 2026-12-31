import CatalogSeoShell from "@/components/CatalogSeoShell";
import { ACHIEVEMENT_INDEX, categoryPath, homeFilterPath } from "@/lib/catalog-seo.mjs";
import { seoMetadata } from "@/lib/catalog-seo-server";
import { ACHIEVEMENTS } from "@/lib/achievements.mjs";
import { getCachedAchievements } from "@/lib/achievement-server";

export const dynamic = "force-dynamic";
export const metadata = seoMetadata("心動小鎮成就圖鑑｜Heartopia", ACHIEVEMENT_INDEX.description, categoryPath(ACHIEVEMENT_INDEX.slug));

export default async function AchievementIndexPage() {
  let records = ACHIEVEMENTS;
  let fallback = false;
  try {
    records = (await getCachedAchievements()).records;
  } catch {
    fallback = true;
  }
  return <CatalogSeoShell active="achievement">
    <h1>心動小鎮成就圖鑑</h1>
    <p>{ACHIEVEMENT_INDEX.description} 共 {records.length} 項成就。{fallback ? "暫時顯示最近可用資料。" : ""}</p>
    <div className="seo-actions">
      <a className="seo-action" href={homeFilterPath("achievement")}>開啟成就圖鑑工具</a>
      <a className="seo-action" href="/guide#achievements">成就使用教學</a>
    </div>
    <section className="seo-section">
      {records.map(row => <article key={row.id} style={{borderBottom:"1px solid #eee",padding:"12px 0"}}>
        <h2 style={{fontSize:17,margin:"0 0 4px"}}>{row.name}</h2>
        <p style={{margin:"0 0 4px"}}>{row.condition}</p>
        <p style={{margin:"0 0 4px",fontSize:14}}>稱號：{row.title}</p>
        {row.hint && <p style={{margin:0,fontSize:14}}>提示：{row.hint}</p>}
      </article>)}
      <p style={{fontSize:13,margin:"14px 0 0"}}>提示參考 <a href="https://guide.ludens.com.tw/heartopia/achievements/" target="_blank" rel="noopener noreferrer">攻略資料站</a>、<a href="https://tidebell.com/zhHant/achievements" target="_blank" rel="noopener noreferrer">Tidebell</a>。</p>
    </section>
  </CatalogSeoShell>;
}
