// Historical catalog names: keep existing stars and mastery after a correction.
const RECIPE_NAME_ALIASES = {
  "愛心搞偶康寶藍": "愛心小狗康寶藍",
  "枕贏豆沙粽": "枕形豆沙粽",
  "頻果紅茶熱飲": "蘋果紅茶熱飲",
  "頻果派": "蘋果派",
};

const BIRD_NAME_ALIASES = {
  "紫背椋鳥": "白腹紫椋鳥",
};
const SHELL_NAME_ALIASES = {
  "琉璃梓螺": "琉璃紫螺",
};
const CATALOG_NAME_ALIASES = {...RECIPE_NAME_ALIASES,...BIRD_NAME_ALIASES,...SHELL_NAME_ALIASES};

// Retain the existing export name for backwards compatibility with the page and tests.
export function normalizeRecipeName(name, type) {
  const aliases = type === "烹飪" ? RECIPE_NAME_ALIASES : type === "鳥" ? BIRD_NAME_ALIASES : type === "貝" ? SHELL_NAME_ALIASES : null;
  return aliases && Object.hasOwn(aliases,name) ? aliases[name] : name;
}

export function normalizeStarRecordAliases(records) {
  if (!records || typeof records !== "object" || Array.isArray(records)) return records;
  const valid = value => (typeof value === "number" || typeof value === "string" && /^[0-5]$/.test(value.trim())) && Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 5;
  const next = { ...records };
  for (const [previous, current] of Object.entries(CATALOG_NAME_ALIASES)) {
    if (!Object.hasOwn(next, previous) || !valid(next[previous])) continue;
    next[current] = Math.max(Number(next[previous]), valid(next[current]) ? Number(next[current]) : 0);
    delete next[previous];
  }
  return next;
}

export function normalizeMasteryRecordAliases(records) {
  if (!records || typeof records !== "object" || Array.isArray(records)) return records;
  const next = { ...records };
  for (const [key, value] of Object.entries(records)) {
    if (value !== true) continue;
    let parts;
    try { parts = JSON.parse(key); } catch { continue; }
    if (!Array.isArray(parts) || parts.length !== 3 || parts.some(part => typeof part !== "string")) continue;
    const [season, type, previous] = parts;
    const current = normalizeRecipeName(previous, type);
    if (current === previous) continue;
    next[JSON.stringify([season, type, current])] = true;
    delete next[key];
  }
  return next;
}
