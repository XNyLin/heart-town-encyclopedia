// All hobby levels start at 1; legacy unrestricted values migrate to 1.
export function normalizeHobbyLevel(value, max = 13) {
  const raw = String(value ?? "");
  return /^(?:[1-9]|[1-9][0-9])$/.test(raw) && Number(raw) <= max ? raw : "1";
}
export function matchesHobbyLevel(rowLevel, selected) {
  return Number(rowLevel) <= Number(normalizeHobbyLevel(selected));
}
