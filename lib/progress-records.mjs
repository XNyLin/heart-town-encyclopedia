// Preserve stars collected under a verified historical spelling.
export function normalizeStarRecordAliases(records) {
  if (!records || typeof records !== "object" || Array.isArray(records)) return records;
  const previous = "枕贏豆沙粽", current = "枕形豆沙粽";
  if (!Object.hasOwn(records, previous)) return records;
  const valid = value => (typeof value === "number" || typeof value === "string" && /^[0-5]$/.test(value.trim())) && Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 5;
  if (!valid(records[previous])) return records;
  const next = {...records, [current]: Math.max(Number(records[previous]), valid(records[current]) ? Number(records[current]) : 0)};
  delete next[previous];
  return next;
}
