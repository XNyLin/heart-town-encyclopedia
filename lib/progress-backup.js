import { normalizeStarRecordAliases, normalizeMasteryRecordAliases } from "./progress-records.mjs";

export const BACKUP_KEY = "heartTownPreImportBackup";
const FORMAT = "heartopia-collection";
const MAX_RECORDS = 20000;
const isMap = value => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const validKey = key => key.length > 0 && key.length <= 1000 && !["__proto__", "constructor", "prototype"].includes(key);

export function makeBackup(starRecords, masteryRecords) {
  return { format: FORMAT, version: 1, exportedAt: new Date().toISOString(), starRecords, masteryRecords };
}

export function validateBackup(data) {
  if (!isMap(data) || data.format !== FORMAT || data.version !== 1) throw new Error("不支援的備份格式或版本。");
  if (!isMap(data.starRecords) || !isMap(data.masteryRecords)) throw new Error("備份缺少星級或精通紀錄。");
  const stars = Object.entries(data.starRecords);
  const mastery = Object.entries(data.masteryRecords);
  if (stars.length + mastery.length > MAX_RECORDS) throw new Error("備份紀錄數量超出限制。");
  const normalizedStars = stars.map(([key, value]) => {
    // Older versions stored up to five stars even for items now capped at one.
    // Keep historical values intact; the existing display/progress code applies current caps.
    const numeric = typeof value === "string" && /^[0-5]$/.test(value.trim()) ? Number(value.trim()) : value;
    if (!validKey(key) || !Number.isInteger(numeric) || numeric < 0 || numeric > 5) {
      throw new Error("星級紀錄格式不正確：" + key.slice(0, 80));
    }
    return [key, numeric];
  });
  for (const [key, value] of mastery) {
    if (!validKey(key) || value !== true) throw new Error("精通紀錄格式不正確。");
    let parts;
    try { parts = JSON.parse(key); } catch { throw new Error("精通識別碼不正確。"); }
    if (!Array.isArray(parts) || parts.length !== 3 || parts.some(part => typeof part !== "string" || part.length > 300) || !parts[2]) throw new Error("精通識別碼不正確。");
  }
  return { format: FORMAT, version: 1, exportedAt: typeof data.exportedAt === "string" ? data.exportedAt.slice(0, 100) : "", starRecords: normalizeStarRecordAliases(Object.fromEntries(normalizedStars)), masteryRecords: normalizeMasteryRecordAliases(Object.fromEntries(mastery)) };
}

export function mergeBackup(current, incoming) {
  const stars = new Map(Object.entries(current.starRecords));
  for (const [key, value] of Object.entries(incoming.starRecords)) stars.set(key, Math.max(stars.get(key) ?? 0, value));
  return makeBackup(Object.fromEntries(stars), { ...current.masteryRecords, ...incoming.masteryRecords });
}

export function storeImportedBackup(storage, current, next) {
  const starKey = "heartTownStarRecords";
  const masteryKey = "heartTownMasteryRecords";
  const originalStars = storage.getItem(starKey);
  const originalMastery = storage.getItem(masteryKey);
  // Backup first; if quota or access fails, never proceed to modifying progress.
  storage.setItem(BACKUP_KEY, JSON.stringify(current));
  try {
    storage.setItem(starKey, JSON.stringify(next.starRecords));
    storage.setItem(masteryKey, JSON.stringify(next.masteryRecords));
  } catch (error) {
    // Roll back either key if one of the two writes fails.
    try {
      if (originalStars === null) storage.removeItem(starKey); else storage.setItem(starKey, originalStars);
      if (originalMastery === null) storage.removeItem(masteryKey); else storage.setItem(masteryKey, originalMastery);
    } catch { throw new Error("儲存失敗，請使用「下載匯入前備份」復原原始進度。"); }
    throw new Error("儲存失敗，已嘗試保留原始進度。請確認瀏覽器儲存空間與權限。");
  }
}
