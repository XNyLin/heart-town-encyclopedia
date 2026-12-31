import { unstable_cache } from "next/cache";
import { parseAchievementSheet } from "./achievement-sheet.mjs";

const URL = "https://docs.google.com/spreadsheets/d/1dCQmBErMhSXriigbgKQma1dQ2q7qNAo2AUTWiFv_AsQ/export?format=csv&gid=1007169547";
async function fetchAchievementSheet() {
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),12000);
  try {
    const res = await fetch(URL,{cache:"no-store",signal:controller.signal});
    if (!res.ok) throw new Error("Achievement upstream HTTP "+res.status);
    return {records:parseAchievementSheet(await res.text()),source:"sheet",updatedAt:new Date().toISOString()};
  } finally {clearTimeout(timeout);}
}
// Only valid results enter the data cache. Revalidation failures retain the last successful result.
export const getCachedAchievements = unstable_cache(fetchAchievementSheet,["heartopia-achievements-sheet-v1"],{revalidate:300,tags:["heartopia-achievements"]});
