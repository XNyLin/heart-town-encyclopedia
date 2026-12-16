import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Papa from "papaparse";
import { validateCatalog, validateCatalogPayload, BASE_COUNTS, normalizeCatalogType } from "../lib/catalog-validation.mjs";
const snapshot = JSON.parse(readFileSync(new URL("../public/catalog-snapshot.json", import.meta.url), "utf8"));
const rows = Papa.parse(snapshot.csv, { skipEmptyLines: true }).data;
const encode = data => Papa.unparse(data);
assert.deepEqual(validateCatalogPayload(snapshot).counts, BASE_COUNTS);
assert.throws(() => validateCatalog(""));
assert.throws(() => validateCatalog("<html>error</html>"));
assert.throws(() => validateCatalog(encode(rows.slice(0, 10))));
assert.throws(() => validateCatalog(encode([rows[0], ...rows.slice(1).filter(row => row[0] !== "魚")])));
const badHeader = rows.map(row => [...row]); badHeader[0][2] = "unknown";
assert.throws(() => validateCatalog(encode(badHeader)));
const badRow = rows.map(row => [...row]); badRow[1][0] = "invalid";
assert.throws(() => validateCatalog(encode(badRow)));
assert.throws(() => validateCatalog(snapshot.csv, { ...BASE_COUNTS, 魚: 200 }));
assert.throws(() => validateCatalogPayload({ ...snapshot, updatedAt: "invalid" }));
assert.equal(rows.filter(row => row[0] === "作物").length, 15);
assert.equal(rows.filter(row => row[0] === "花卉").length, 13);
assert.equal(normalizeCatalogType("作物"), "園藝");
assert.equal(normalizeCatalogType("花卉"), "園藝");
assert.throws(() => validateCatalog(encode(rows.map(row => row[0] === "花卉" ? ["作物", ...row.slice(1)] : row))));
console.log("Catalog validation: 14 checks passed; snapshot contains 539 entries (15 crops, 13 flowers).");

import { normalizeHobbyLevel, matchesHobbyLevel, HOBBY_MAX_LEVELS } from "../lib/hobby-level.mjs";
assert.equal(normalizeHobbyLevel("全部"), "14");
assert.equal(normalizeHobbyLevel(null, 13), "13");
assert.equal(normalizeHobbyLevel("0", 10), "10");
assert.equal(normalizeHobbyLevel(5), "5");
assert.equal(normalizeHobbyLevel("11", 10), "10");
assert.equal(normalizeHobbyLevel("14", 14), "14");
assert.equal(normalizeHobbyLevel("1", 13), "1");
assert.equal(matchesHobbyLevel(14, "14"), true);
assert.equal(matchesHobbyLevel(2, "1"), false);
assert.equal(matchesHobbyLevel(1, "2"), true);
for (const max of Object.values(HOBBY_MAX_LEVELS)) assert.equal(normalizeHobbyLevel(null, max), String(max));
console.log("Hobby level: 16 checks passed.");

import { readHidePreferences, writeHidePreferences, HIDE_PREFERENCES_KEY, LEGACY_FILTER_KEY } from "../lib/hide-preferences.mjs";
const storageMap = new Map();
const mockStorage = { getItem: key => storageMap.get(key) ?? null, setItem: (key, value) => storageMap.set(key, value) };
assert.deepEqual(readHidePreferences(mockStorage), {hideFullStars:false,hideMastered:false});
mockStorage.setItem(LEGACY_FILTER_KEY, JSON.stringify({hideFullStars:true,hideMastered:false,fishLevel:"5"}));
assert.deepEqual(readHidePreferences(mockStorage), {hideFullStars:true,hideMastered:false});
for (const full of [false,true]) for (const mastered of [false,true]) {
  writeHidePreferences(mockStorage,full,mastered);
  assert.deepEqual(readHidePreferences(mockStorage), {hideFullStars:full,hideMastered:mastered});
}
assert.equal(JSON.parse(mockStorage.getItem(LEGACY_FILTER_KEY)).fishLevel,"5");
mockStorage.setItem(HIDE_PREFERENCES_KEY,"invalid");
assert.deepEqual(readHidePreferences(mockStorage), {hideFullStars:true,hideMastered:false});
mockStorage.setItem(LEGACY_FILTER_KEY,"invalid");
assert.deepEqual(readHidePreferences(mockStorage), {hideFullStars:false,hideMastered:false});
console.log("Hide preferences: 9 checks passed.");

import { parseSeasonDate, validateSeasonRows, sortSeasonNames } from "../lib/season-order.mjs";
const seasonRows = JSON.parse(readFileSync(new URL("../public/season-snapshot.json", import.meta.url), "utf8")).rows;
const seasonDates = validateSeasonRows(seasonRows);
const expectedSeasonOrder = ["常駐","妙喜經營季","近幽集","遠古召喚","尋鯨季","拼合街市","夢光影","冰雪季"];
assert.deepEqual(sortSeasonNames(["夢光影","常駐","冰雪季","尋鯨季","遠古召喚","近幽集","拼合街市","妙喜經營季"],seasonDates),expectedSeasonOrder);
assert.deepEqual(sortSeasonNames(["冰雪季","尋鯨季","常駐"],seasonDates),["常駐","尋鯨季","冰雪季"]);
assert.deepEqual(sortSeasonNames(["未知活動","冰雪季"],seasonDates),["冰雪季","未知活動"]);
assert.equal(parseSeasonDate("2026/02/30 6:00"),null);
assert.equal(parseSeasonDate("2026/12/19 6:00"),Date.parse("2026-12-19T06:00:00+08:00"));
assert.throws(()=>validateSeasonRows([["wrong"]]));
assert.throws(()=>validateSeasonRows([...seasonRows,seasonRows.slice(1).find(row=>row[0]!=="常駐"&&row[2])]));
assert.throws(()=>validateSeasonRows([seasonRows[0],["錯誤","慶典","2026/12/20 6:00","2026/12/19 6:00"]]));

console.log("Season order: 8 checks passed.");

import { matchesMasteryFilter } from "../lib/mastery-filter.mjs";
import { getSeasonOptions } from "../lib/season-order.mjs";
assert.equal(matchesMasteryFilter(false,true,true),true);
assert.equal(matchesMasteryFilter(true,true,true),false);
assert.equal(matchesMasteryFilter(true,true,undefined),true);
assert.equal(matchesMasteryFilter(true,true,false),true);
assert.equal(matchesMasteryFilter(true,false,undefined),false);
assert.equal(matchesMasteryFilter(true,false,true),false);
assert.deepEqual(getSeasonOptions(seasonDates),expectedSeasonOrder);
assert.deepEqual(getSeasonOptions(seasonDates,["常駐","近幽集","未登記活動"],"全部"),[...expectedSeasonOrder,"未登記活動"]);
assert.equal(getSeasonOptions(seasonDates,[],"新活動").includes("新活動"),true);

console.log("Mastery and season options: 9 checks passed.");

import { matchesCatalogKeyword } from "../lib/catalog-search.mjs";
assert.equal(matchesCatalogKeyword({_type:"魚",_name:"鯉魚",_place:"巨木河",_area:"北部"},"河流",["河流"]),true);
assert.equal(matchesCatalogKeyword({_type:"魚",_name:"鯉魚",_place:"巨木河",_area:"北部"},"北部"),true);
assert.equal(matchesCatalogKeyword({_type:"烹飪",_name:"蛋糕",_note:"牛奶、雞蛋"},"牛奶"),true);
assert.equal(matchesCatalogKeyword({_type:"園藝",_name:"番茄",_note:"15分鐘"},"15分鐘"),true);
assert.equal(matchesCatalogKeyword({_type:"園藝",_name:"玫瑰",_note:"紅色"},"紅色"),true);
assert.equal(matchesCatalogKeyword({_type:"魚",_name:"鯉魚",_note:"紅色"},"紅色"),false);
assert.equal(matchesCatalogKeyword({_type:"魚",_name:"鯉魚"},""),true);
console.log("Catalog search: 7 checks passed.");

assert.equal(matchesCatalogKeyword({_type:"園藝",_gardenCategory:"花卉",_name:"玫瑰",_note:"紅 / 粉 / 白"},"粉色"),true);
assert.equal(matchesCatalogKeyword({_type:"園藝",_gardenCategory:"花卉",_name:"玫瑰",_note:"紅 / 粉 / 白"},"粉紅色"),true);
assert.equal(matchesCatalogKeyword({_type:"園藝",_gardenCategory:"花卉",_name:"三色堇",_note:"紅 / 黃"},"粉色"),false);
assert.equal(matchesCatalogKeyword({_type:"園藝",_gardenCategory:"作物",_name:"番茄",_note:"15分鐘"},"粉色"),false);
assert.equal(matchesCatalogKeyword({_type:"烹飪",_name:"粉色蛋糕",_note:"牛奶"},"粉色"),true);
console.log('Flower color aliases: 5 checks passed.');
