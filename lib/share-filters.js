import { SITE_ORIGIN } from "./site-url";
import { normalizeHobbyLevel, HOBBY_MAX_LEVELS } from "./hobby-level.mjs";

// Only public filters are allowed in a shared URL. Personal records and hide-progress flags never leave localStorage.
const categories = { all:"全部", fish:"魚", bug:"蟲", bird:"鳥", shell:"貝", cooking:"烹飪", gardening:"園藝", cat:"貓", dog:"狗" };
const weather = { all:"全部", sunny:"晴天", rain:"雨/雪", rainbow:"彩虹" };
const regions = { all:"全部", center:"中心城區", north:"北部", east:"東部", west:"西部", south:"南部", canyon:"鯨落峽谷" };
const periods = { all:"全部", dawn:"1", morning:"2", afternoon:"3", night:"4" };
const seasons = ["全部","常駐","尋鯨季","冰雪季","夢光影","拼合街市"];
const levels = { fishLevel:"fishLevel", bugLevel:"bugLevel", birdLevel:"birdLevel", shellLevel:"shellLevel", cookingLevel:"cookingLevel", gardeningLevel:"gardeningLevel" };
const publicKeys = ["cat","weather","time","region","season","place","q",...Object.keys(levels)];
const lookup = (map, key, fallback) => Object.hasOwn(map,key) ? map[key] : fallback;
const encode = (map, value, fallback) => Object.keys(map).find(key => map[key] === value) ?? fallback;
const level = normalizeHobbyLevel;
const cleanText = (value, max) => typeof value === "string" ? value.trim().slice(0,max) : "";

export function readPublicFilters(search) {
  const q = new URLSearchParams(search);
  if (!publicKeys.some(key => q.has(key))) return null;
  const t = q.get("time") || "auto";
  return {
    tab: lookup(categories,q.get("cat"),"全部"),
    weatherFilter: lookup(weather,q.get("weather"),"全部"),
    areaFilter: lookup(regions,q.get("region"),"全部"),
    seasonFilter: seasons.includes(q.get("season")) ? q.get("season") : "全部",
    placeFilter: cleanText(q.get("place"),80),
    keyword: cleanText(q.get("q"),100),
    autoPeriod: t === "auto" || !Object.hasOwn(periods,t),
    manualPeriod: lookup(periods,t,"全部"),
    ...Object.fromEntries(Object.keys(levels).map(key => [key,level(q.get(key),HOBBY_MAX_LEVELS[key])])),
  };
}

export function publicFilterQuery(state) {
  const q = new URLSearchParams();
  q.set("cat",encode(categories,state.tab,"all"));
  q.set("time",state.autoPeriod ? "auto" : encode(periods,state.manualPeriod,"all"));
  if (state.weatherFilter !== "全部") q.set("weather",encode(weather,state.weatherFilter,"all"));
  if (state.areaFilter !== "全部") q.set("region",encode(regions,state.areaFilter,"all"));
  if (seasons.includes(state.seasonFilter) && state.seasonFilter !== "全部") q.set("season",state.seasonFilter);
  if (cleanText(state.placeFilter,80)) q.set("place",cleanText(state.placeFilter,80));
  if (cleanText(state.keyword,100)) q.set("q",cleanText(state.keyword,100));
  for (const key of Object.keys(levels)) {
    const value = level(String(state[key]),HOBBY_MAX_LEVELS[key]);
    if (value !== String(HOBBY_MAX_LEVELS[key])) q.set(key,value);
  }
  return q;
}

export function getPublicShareUrl(href) {
  const state = readPublicFilters(new URL(href).search);
  const url = new URL(SITE_ORIGIN);
  url.search = state ? publicFilterQuery(state).toString() : "";
  url.hash = "";
  return url.href;
}
