// Only ordinary, verified capture conditions; weather must be selected in-game.
export const CATCH_WEATHERS = Object.freeze(["晴天", "雨/雪", "彩虹"]);
export const CATCH_SCOPES = Object.freeze([["all", "全部可取得"], ["stars", "未滿星"], ["mastery", "未精通"]]);
const BIO_TYPES = new Set(["魚", "蟲", "鳥", "貝"]);
const tokens = value => String(value ?? "").trim().split(/[,，、\s]+/u).filter(Boolean);
const rain = new Set(["雨/雪", "雨/雪天", "雨／雪", "雨／雪天", "雨天", "雪天"]);
export function matchesCatchWeather(value, weather) {
  if (!CATCH_WEATHERS.includes(weather)) return false;
  return tokens(value).some(token => weather === "雨/雪" ? rain.has(token) : token === weather);
}
export function matchesCatchPeriod(value, period) {
  const parts = tokens(value);
  return /^[1-4]$/.test(String(period)) && parts.length > 0 &&
    parts.every(part => /^[1-4]$/.test(part)) && parts.includes(String(period));
}
export function matchesCatchNow(row, { period, weather, activeSeasons, scope, ownedStars, maxStars, masteryEligible, mastered }) {
  const name = String(row._name ?? "").trim(), place = String(row._place ?? "").trim();
  const season = String(row._season ?? "").trim().replace(/^妙喜經營季$/, "妙想經營季");
  if (!BIO_TYPES.has(row._type) || !name || name === "???" || !place ||
      !Number.isInteger(row._level) || row._level < 1 ||
      (season !== "常駐" && !activeSeasons.has(season))) return false;
  if (/事件|隱藏階段|解鎖/u.test(place + " " + String(row._note ?? ""))) return false;
  if (!matchesCatchPeriod(row._period, period) || !matchesCatchWeather(row._weather, weather)) return false;
  if (scope === "stars") return (Number(ownedStars) || 0) < maxStars;
  if (scope === "mastery") return masteryEligible && mastered !== true;
  return scope === "all";
}
