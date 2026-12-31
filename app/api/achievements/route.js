import { headers } from "next/headers";
import { getCachedAchievements } from "@/lib/achievement-server";
import { ACHIEVEMENTS } from "@/lib/achievements.mjs";

export async function GET() {
  headers();
  try {
    return Response.json(await getCachedAchievements(), {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    console.error("Achievement refresh unavailable:",error.message);
    return Response.json({records:ACHIEVEMENTS,source:"snapshot",updatedAt:null},{headers:{"Cache-Control":"no-store"}});
  }
}
