// 0 is the unrestricted level sentinel, preserving the old 全部 behavior.
export function normalizeHobbyLevel(value, max = 13) {
  const raw = String(value ?? "");
  return /^(?:[1-9]|[1-9][0-9])$/.test(raw) && Number(raw) <= max ? raw : "0";
}
export function matchesHobbyLevel(rowLevel, selected) {
  return selected === "0" || Number(rowLevel) <= Number(selected);
}
