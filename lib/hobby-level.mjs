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
