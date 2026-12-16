// Numeric hobby choices start at 1; defaults are the category maximum.
export const HOBBY_MAX_LEVELS = Object.freeze({ fishLevel: 14, bugLevel: 14, birdLevel: 14, shellLevel: 10, cookingLevel: 13, gardeningLevel: 13 });
export function normalizeHobbyLevel(value, max = 14) {
  const raw = String(value ?? "");
  return /^(?:[1-9]|[1-9][0-9])$/.test(raw) && Number(raw) <= max ? raw : String(max);
}
export function matchesHobbyLevel(rowLevel, selected) {
  return Number(rowLevel) <= Number(normalizeHobbyLevel(selected));
}
