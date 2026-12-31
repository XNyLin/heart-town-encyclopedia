import Papa from "papaparse";
import { createHash } from "node:crypto";
import { ACHIEVEMENTS } from "./achievements.mjs";

const EXISTING_IDS = new Map(ACHIEVEMENTS.map(row => [row.name, row.id]));
const MIN_ROWS = Math.ceil(ACHIEVEMENTS.length * 0.85);

export function parseAchievementSheet(csv) {
  if (typeof csv !== "string" || !csv.trim() || csv.length > 1000000) throw new Error("Invalid achievement payload");
  const parsed = Papa.parse(csv, {header:true, skipEmptyLines:"greedy", transformHeader:h=>String(h).replace(/^\uFEFF/,"").trim()});
  const fields = parsed.meta.fields || [];
  if (parsed.errors.length || !["name","method","title","hint"].every(k=>fields.includes(k))) throw new Error("Invalid achievement CSV schema");
  const names = new Set(), ids = new Set(), rows = [];
  for (const row of parsed.data) {
    const [name,condition,title,hint] = ["name","method","title","hint"].map(k=>String(row[k]??"").trim());
    if (!name && !condition && !title && !hint) continue;
    if (!name || !condition || !title || name.length>200 || condition.length>2000 || title.length>200 || hint.length>2000 || names.has(name)) throw new Error("Invalid or duplicate achievement row");
    // Previous IDs survive reordering. New rows use a deterministic name-based ID, never a row index.
    const id = EXISTING_IDS.get(name) || "n"+createHash("sha256").update(name,"utf8").digest("hex").slice(0,32);
    if (ids.has(id)) throw new Error("Duplicate achievement ID");
    names.add(name); ids.add(id);
    rows.push({id,name,condition,title,...(hint?{hint}:{})});
  }
  if (rows.length<MIN_ROWS || rows.length>5000) throw new Error("Achievement count outside valid range");
  return rows;
}
