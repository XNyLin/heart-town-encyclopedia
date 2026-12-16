// Private display preferences are independent of public URL filters.
export const HIDE_PREFERENCES_KEY = "heartTownHidePreferences";
export const LEGACY_FILTER_KEY = "heartTownFilterSettings";

function readObject(storage, key) {
  try {
    const value = JSON.parse(storage.getItem(key));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

export function readHidePreferences(storage) {
  const saved = readObject(storage, HIDE_PREFERENCES_KEY);
  const legacy = readObject(storage, LEGACY_FILTER_KEY);
  const read = key => typeof saved[key] === "boolean" ? saved[key] : legacy[key] === true;
  return { hideFullStars: read("hideFullStars"), hideMastered: read("hideMastered") };
}

export function writeHidePreferences(storage, hideFullStars, hideMastered) {
  storage.setItem(HIDE_PREFERENCES_KEY, JSON.stringify({ hideFullStars: !!hideFullStars, hideMastered: !!hideMastered }));
}
