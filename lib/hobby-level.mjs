// Numeric hobby choices start at 1; defaults are the category maximum.
export const HOBBY_MAX_LEVELS = Object.freeze({ fishLevel: 15, bugLevel: 15, birdLevel: 15, shellLevel: 10, cookingLevel: 15, gardeningLevel: 15 });
export const HOBBY_DEFAULT_LEVELS = Object.freeze(Object.fromEntries(Object.entries(HOBBY_MAX_LEVELS).map(([key, max]) => [key, String(max)])));
export const HOBBY_LEVEL_KEYS_BY_CATEGORY = Object.freeze({ 魚: "fishLevel", 蟲: "bugLevel", 鳥: "birdLevel", 貝: "shellLevel", 烹飪: "cookingLevel", 園藝: "gardeningLevel" });
export function normalizeHobbyLevel(value, max = Math.max(...Object.values(HOBBY_MAX_LEVELS))) {
  const raw = String(value ?? "");
  return /^(?:[1-9]|[1-9][0-9])$/.test(raw) && Number(raw) <= max ? raw : String(max);
}
export function matchesHobbyLevel(rowLevel, selected, max) {
  return Number(rowLevel) <= Number(normalizeHobbyLevel(selected, max));
}

export const HOBBY_FILTER_STORAGE_KEY = "heartTownFilterSettings";

function filterObject(raw) {
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}

// Recover only explicitly stored levels (including the old publicFilters representation).
// An absent value is different from an explicitly selected maximum.
export function storedHobbyLevels(raw) {
  const settings = filterObject(raw);
  const query = new URLSearchParams(typeof settings.publicFilters === "string" ? settings.publicFilters : "");
  const result = {};
  for (const [key,max] of Object.entries(HOBBY_MAX_LEVELS)) {
    const value = Object.hasOwn(settings,key) ? settings[key] : query.get(key);
    if (value !== null && value !== undefined && String(value).trim() !== "") {
      if (value === "全部" || /^(?:[1-9]|[1-9][0-9])$/.test(String(value))) {
        result[key] = normalizeHobbyLevel(value,max);
      }
    }
  }
  return result;
}

// Preserve unrelated filter preferences; never copy values from a shared URL
// into a role unless the player explicitly changes that hobby selector.
export function persistHobbyLevels(storage, changes) {
  const raw = storage.getItem(HOBBY_FILTER_STORAGE_KEY);
  const settings = filterObject(raw);
  const levels = storedHobbyLevels(raw);
  for (const [key,value] of Object.entries(changes)) {
    if (!Object.hasOwn(HOBBY_MAX_LEVELS,key)) throw new Error("不支援的愛好等級。");
    levels[key] = normalizeHobbyLevel(value,HOBBY_MAX_LEVELS[key]);
  }
  storage.setItem(HOBBY_FILTER_STORAGE_KEY, JSON.stringify({...settings,...levels}));
  return levels;
}
