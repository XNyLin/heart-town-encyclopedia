import AchievementPage from "@/components/AchievementPage";
import { seoMetadata } from "@/lib/catalog-seo-server";
import { ACHIEVEMENTS } from "@/lib/achievements.mjs";
import { getCachedAchievements } from "@/lib/achievement-server";

export const dynamic = "force-dynamic";
export const metadata = seoMetadata(
  "心動小鎮成就圖鑑｜Heartopia",
  "心動小鎮繁體中文成就圖鑑，提供成就解鎖條件查詢及個人達成進度紀錄。",
  "/achievements"
);

export default async function AchievementsPage() {
  let records = ACHIEVEMENTS;
  try {
    const result = await getCachedAchievements();
    if (Array.isArray(result.records) && result.records.length) records = result.records;
  } catch { /* Keep public achievement content available using the bundled snapshot. */ }
  return <AchievementPage initialCatalog={records} />;
}
