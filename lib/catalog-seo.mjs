import { parseCSV, getField, formatPeriodDisplay, formatBirdNoteDisplay } from "./bio-utils.js";
import { normalizeCatalogType, isPendingCatalogLocation } from "./catalog-validation.mjs";
import { normalizeRecipeName } from "./progress-records.mjs";

export const CATEGORIES = [
  { slug: "fish", type: "魚", title: "魚類", hobby: "釣魚", description: "查詢魚類的釣魚等級、出沒水域、時段、天氣及魚影備註。" },
  { slug: "bug", type: "蟲", title: "昆蟲", hobby: "捕蟲", description: "查詢昆蟲的捕蟲等級、分布地點、時段及天氣。" },
  { slug: "bird", type: "鳥", title: "鳥類", hobby: "觀鳥", description: "查詢鳥類的觀鳥等級、出沒條件及拍攝備註。" },
  { slug: "shell", type: "貝", title: "貝類", hobby: "海洋清潔", description: "查詢貝類的海洋清潔等級、地點、時段及天氣。" },
  { slug: "cooking", type: "烹飪", title: "烹飪", hobby: "烹飪", description: "查詢料理的烹飪等級、食材及季節。" },
  { slug: "gardening", type: "園藝", title: "園藝", hobby: "園藝", description: "查詢作物及花卉的園藝等級、收成時間及花色。" },
];
// Achievement records have a separate data source and no seasonal detail routes.
export const ACHIEVEMENT_INDEX = { slug: "achievement", title: "成就", description: "查詢成就名稱、達成方法、稱號及隱藏成就提示。" };
export const INDEX_CATEGORIES = [...CATEGORIES, ACHIEVEMENT_INDEX];
export const categoryFor = slug => CATEGORIES.find(c => c.slug === slug);
export const categoryPath = slug => slug === "achievement" ? "/achievements" : "/catalog/" + slug;
const segment = value => encodeURIComponent(value);
export const entryPath = entry => categoryPath(entry.category) + "/" + segment(entry.season) + "/" + segment(entry.name);
export const validSegment = value => typeof value === "string" && value.trim() === value && value.length > 0 && value !== "." && value !== ".." && !/[\/\\?#%\u0000-\u001f]/u.test(value);
// Next 14 deployments can supply already-encoded dynamic route params.
export function decodeRouteSegment(value) {
  if (typeof value !== "string") return null;
  let result = value;
  try { if (value.includes("%")) result = decodeURIComponent(value); } catch { return null; }
  return validSegment(result) ? result : null;
}
const field = (row, ...keys) => String(getField(row, keys)).trim();
export function catalogEntries(csv) {
  const index = new Map();
  for (const row of parseCSV(csv)) {
    const rawType = field(row, "類型"), type = normalizeCatalogType(rawType);
    const category = CATEGORIES.find(c => c.type === type);
    const name = normalizeRecipeName(field(row, "名稱"), type), season = field(row, "季節");
    const place = field(row, "地點");
    if (!category || name === "???" || !validSegment(name) || !validSegment(season) ||
        isPendingCatalogLocation(rawType, season, place)) continue;
    const level = field(row, "Level", "等級");
    if (!/^\d+$/.test(level)) continue;
    const geographic = ["魚", "蟲", "鳥", "貝"].includes(type);
    if (geographic && !place) continue;
    const fields = [["愛好等級", category.hobby + " Lv." + level]];
    if (geographic) {
      fields.push(["地點", place], ["地區", field(row, "地區")], ["天氣", field(row, "天氣")],
        ["出沒時段", formatPeriodDisplay(field(row, "時段", "時間"))]);
    }
    if (type === "園藝") fields.push(["類別", rawType]);
    const note = field(row, "Note", "備註");
    const noteLabel = type === "烹飪" ? "食材" : rawType === "作物" ? "收成時間" : rawType === "花卉" ? "花色" : "備註";
    fields.push([noteLabel, type === "鳥" ? formatBirdNoteDisplay(note) : note]);
    const entry = {category: category.slug, name, season, variants: []};
    const key = entryPath(entry);
    if (!index.has(key)) index.set(key, entry);
    const variant = fields.filter(([,v]) => v !== "");
    const existing = index.get(key);
    if (!existing.variants.some(v => JSON.stringify(v) === JSON.stringify(variant))) existing.variants.push(variant);
  }
  return [...index.values()];
}
export function findEntry(entries, slug, season, name) {
  const c = categoryFor(slug);
  if (!c || !validSegment(name) || !validSegment(season)) return null;
  const normalized = normalizeRecipeName(name, c.type);
  return entries.find(e => e.category === slug && e.season === season && e.name === normalized) || null;
}
export function sitemapPaths(entries) {
  return [...new Set(["/", "/guide", "/catalog", ...INDEX_CATEGORIES.map(c => categoryPath(c.slug)), ...entries.map(entryPath)])];
}
export function detailDescription(entry, category) {
  const info = entry.variants[0].map(([label, value]) => label + "：" + value).join("；");
  return ("心動小鎮 " + entry.name + "｜" + category.title + "｜" + entry.season + "。 " + info).replace(/\s+/g, " ").slice(0, 160);
}
export function homeFilterPath(category, entry) {
  if (category === "achievement") return "/achievements";
  const q = new URLSearchParams({ cat: category, time: "all" });
  if (entry) { q.set("q", entry.name); q.set("season", entry.season); }
  return "/?" + q.toString();
}
