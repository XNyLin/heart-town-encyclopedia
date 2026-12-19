import Papa from "papaparse";

export const CATALOG_TAG = "heartopia-catalog-v2";
export const CATALOG_TTL = 300;
export const BASE_COUNTS = { 魚: 130, 蟲: 106, 鳥: 114, 貝: 30, 烹飪: 131, 園藝: 28 };

export function normalizeCatalogType(type) {
  return ["作物", "花卉"].includes(type) ? "園藝" : type;
}

export function isPendingCatalogLocation(type, season, place) {
  return ["魚","蟲","鳥","貝"].includes(normalizeCatalogType(String(type ?? "").trim())) &&
    String(season ?? "").trim() !== "" && String(season ?? "").trim() !== "常駐" &&
    !String(place ?? "").trim();
}

export function validateCatalog(csv, previousCounts = BASE_COUNTS) {
  if (typeof csv !== "string" || !csv.trim() || csv.length > 2000000) throw new Error("Invalid catalog payload");
  const parsed = Papa.parse(csv, { header: true, skipEmptyLines: "greedy", transformHeader: (h,i) => {
    const key = String(h ?? "").replace(/^\uFEFF/, "").trim();
    return i === 7 && key === "TRUE" ? "精通" : i === 8 && key === "第 9 欄" ? "Note" : i === 9 && key === "常駐" ? "季節" : key;
  } });
  const fields = parsed.meta.fields || [];
  const has = (...names) => names.some(n => fields.includes(n));
  if (parsed.errors.length || !has("類型") || !has("Level","等級") || !has("名稱") || !has("天氣") || !has("時間","時段") || !has("地點") || !has("地區") || !has("精通") || !has("Note","備註") || !has("季節")) throw new Error("Invalid catalog CSV schema");
  const counts = Object.fromEntries(Object.keys(BASE_COUNTS).map(k => [k,0]));
  const gardenCounts = { 作物: 0, 花卉: 0 };
  for (const row of parsed.data) {
    const name = String(row.名稱 ?? "").trim();
    if (!name || name === "???") continue;
    const rawType = String(row.類型 ?? "").trim();
    if (rawType === "園藝") throw new Error("Legacy garden category; use 作物 or 花卉");
    const type = normalizeCatalogType(rawType);
    if (Object.prototype.hasOwnProperty.call(gardenCounts, rawType)) gardenCounts[rawType]++;
    const level = String(row.Level || row.等級 || "").trim();
    if (!Object.prototype.hasOwnProperty.call(counts,type) || !/^\d+$/.test(level) || !String(row.季節 ?? "").trim()) throw new Error("Invalid catalog row");
    // Seasonal entries can be named before their capture locations are known.
    // Keep their CSV data, but do not count or publish these incomplete entries.
    if (isPendingCatalogLocation(type, row.季節, row.地點)) continue;
    if (["魚","蟲","鳥","貝"].includes(type) && !String(row.地點 ?? "").trim()) throw new Error("Invalid catalog row");
    counts[type]++;
  }
  if (gardenCounts.作物 < Math.ceil(15 * 0.85) || gardenCounts.花卉 < Math.ceil(13 * 0.85)) throw new Error("Garden subcategory count unexpectedly decreased");
  for (const type of Object.keys(BASE_COUNTS)) {
    const floor = Math.ceil(Math.max(BASE_COUNTS[type], Number(previousCounts[type]) || 0) * 0.85);
    if (counts[type] < floor) throw new Error("Catalog count unexpectedly decreased: " + type);
  }
  return counts;
}

export function validateCatalogPayload(data, previousCounts) {
  if (!data || !Number.isFinite(Date.parse(data.updatedAt))) throw new Error("Missing catalog timestamp");
  return { csv: data.csv, updatedAt: data.updatedAt, counts: validateCatalog(data.csv, previousCounts), source: data.source === "snapshot" ? "snapshot" : "cache" };
}
