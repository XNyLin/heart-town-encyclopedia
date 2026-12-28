import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Papa from "papaparse";
import { validateCatalog, validateCatalogPayload, BASE_COUNTS, normalizeCatalogType, isPendingCatalogLocation } from "../lib/catalog-validation.mjs";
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
const seasonRowsPending = [...rows, ["魚","1","測試限定魚","晴天","1","","","FALSE","","新潮流季"], ["烹飪","1","測試限定料理","","","","","FALSE","","新潮流季"], ["作物","1","測試限定作物","","","","","FALSE","15分鐘","新潮流季"]];
assert.deepEqual(validateCatalog(encode(seasonRowsPending)), {...BASE_COUNTS, 烹飪:132, 園藝:29});
assert.equal(isPendingCatalogLocation("魚","新潮流季",""),true);
assert.equal(isPendingCatalogLocation("魚","新潮流季","河流"),false);
assert.equal(isPendingCatalogLocation("烹飪","新潮流季",""),false);
assert.throws(() => validateCatalog(encode([...rows,["魚","1","測試常駐魚","晴天","1","","","FALSE","","常駐"]])));
console.log("Catalog validation: 19 checks passed; incomplete seasonal locations do not block other valid entries.");

import { normalizeHobbyLevel, matchesHobbyLevel, HOBBY_MAX_LEVELS, HOBBY_DEFAULT_LEVELS } from "../lib/hobby-level.mjs";
assert.equal(normalizeHobbyLevel("全部"), "15");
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
assert.deepEqual(HOBBY_MAX_LEVELS, {fishLevel:15,bugLevel:15,birdLevel:15,shellLevel:10,cookingLevel:15,gardeningLevel:15});
assert.equal(matchesHobbyLevel(15, "15"), true);
assert.equal(matchesHobbyLevel(15, "14"), false);
assert.equal(matchesHobbyLevel(11, "15", HOBBY_MAX_LEVELS.shellLevel), false);
assert.equal(normalizeHobbyLevel("16"), "15");
for (const [key,max] of Object.entries(HOBBY_MAX_LEVELS)) {
  assert.equal(HOBBY_DEFAULT_LEVELS[key], String(max));
  assert.equal(normalizeHobbyLevel("1", max), "1");
  assert.equal(normalizeHobbyLevel(String(max - 1), max), String(max - 1));
}
import { readPublicFilters, publicFilterQuery } from "../lib/share-filters.js";
const defaultLevels = readPublicFilters("?cat=all&time=auto");
for (const [key,max] of Object.entries(HOBBY_MAX_LEVELS)) {
  assert.equal(defaultLevels[key], String(max));
  assert.equal(publicFilterQuery(defaultLevels).has(key), false);
}
const customLevels = readPublicFilters("?cat=fish&fishLevel=14&bugLevel=15&shellLevel=15&cookingLevel=13&gardeningLevel=15");
assert.equal(customLevels.fishLevel, "14");
assert.equal(customLevels.bugLevel, "15");
assert.equal(customLevels.shellLevel, "10");
assert.equal(customLevels.cookingLevel, "13");
assert.deepEqual(readPublicFilters(publicFilterQuery(customLevels)), customLevels);
import { validateReportFields, getReportMaxLevel } from "../lib/report-validation.js";
for (const category of ["魚","蟲","鳥","烹飪","園藝"]) {
  assert.equal(getReportMaxLevel(category),15);
  assert.ok(validateReportFields({type:"補充",category,level:"Lv.15",name:"測試"}).report);
}
assert.equal(getReportMaxLevel("貝"),10);
assert.ok(validateReportFields({type:"補充",category:"貝",level:"Lv.10",name:"測試"}).report);
assert.ok(validateReportFields({type:"補充",category:"貝",level:"Lv.11",name:"測試"}).error);
assert.ok(validateReportFields({type:"補充",category:"魚",level:"Lv.16",name:"測試"}).error);
console.log("Hobby levels, filter sharing and report validation checks passed.");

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

import { parseSeasonDate, validateSeasonRows, sortSeasonNames, getActiveSeasonNames, groupCatalogBySeason } from "../lib/season-order.mjs";
const seasonRows = JSON.parse(readFileSync(new URL("../public/season-snapshot.json", import.meta.url), "utf8")).rows;
const seasonDates = validateSeasonRows(seasonRows);
const expectedSeasonOrder = ["常駐","妙想經營季","近幽集","遠古召喚","尋鯨季","拼合街市","夢光影","冰雪季"];
assert.deepEqual(sortSeasonNames(["夢光影","常駐","冰雪季","尋鯨季","遠古召喚","近幽集","拼合街市","妙想經營季"],seasonDates),expectedSeasonOrder);
assert.deepEqual(sortSeasonNames(["冰雪季","尋鯨季","常駐"],seasonDates),["常駐","尋鯨季","冰雪季"]);
assert.deepEqual(sortSeasonNames(["未知活動","冰雪季"],seasonDates),["冰雪季","未知活動"]);
assert.equal(parseSeasonDate("2026/02/30 6:00"),null);
assert.equal(parseSeasonDate("2026/12/19 6:00"),Date.parse("2026-12-19T06:00:00+08:00"));
assert.throws(()=>validateSeasonRows([["wrong"]]));
assert.throws(()=>validateSeasonRows([...seasonRows,seasonRows.slice(1).find(row=>row[0]!=="常駐"&&row[2])]));
assert.throws(()=>validateSeasonRows([seasonRows[0],["錯誤","慶典","2026/12/20 6:00","2026/12/19 6:00"]]));

assert.deepEqual([...getActiveSeasonNames(seasonRows, new Date("2026-12-19T06:00:00+08:00"))], ["妙想經營季"]);
assert.deepEqual([...getActiveSeasonNames(seasonRows, new Date("2026-12-19T05:59:59+08:00"))], []);
const lastSeason = seasonRows.find(row => row[0] === "妙想經營季");
assert.deepEqual([...getActiveSeasonNames(seasonRows, parseSeasonDate(lastSeason[3]) + 59999)], ["妙想經營季"]);
assert.deepEqual([...getActiveSeasonNames(seasonRows, parseSeasonDate(lastSeason[3]) + 60000)], []);
const legacyRows = seasonRows.map(row => row[0] === "妙想經營季" ? ["妙喜經營季", ...row.slice(1)] : row);
assert.deepEqual(Object.keys(validateSeasonRows(legacyRows)), Object.keys(seasonDates));
assert.deepEqual([...getActiveSeasonNames(legacyRows, new Date("2026-12-19T10:00:00+08:00"))], ["妙想經營季"]);
const sampleHobbies = [
  { _type:"烹飪", _name:"限定料理一", _season:"妙想經營季" },
  { _type:"烹飪", _name:"常駐料理", _season:"常駐" },
  { _type:"烹飪", _name:"限定料理二", _season:"妙想經營季" },
  { _type:"園藝", _name:"常駐作物", _season:"常駐", _gardenCategory:"作物" },
  { _type:"園藝", _name:"限定作物", _season:"妙想經營季", _gardenCategory:"作物" },
  { _type:"園藝", _name:"常駐花卉", _season:"常駐", _gardenCategory:"花卉" },
  { _type:"園藝", _name:"舊季作物", _season:"近幽集", _gardenCategory:"作物" },
];
const cookingGroups = groupCatalogBySeason(sampleHobbies.filter(row=>row._type==="烹飪"),seasonDates);
const gardeningGroups = groupCatalogBySeason(sampleHobbies.filter(row=>row._type==="園藝"),seasonDates);
assert.deepEqual(cookingGroups.map(group=>group.season),["常駐","妙想經營季"]);
assert.deepEqual(cookingGroups[1].rows.map(row=>row._name),["限定料理一","限定料理二"]);
assert.deepEqual(gardeningGroups.map(group=>group.season),["常駐","妙想經營季","近幽集"]);
assert.deepEqual(gardeningGroups[0].rows.map(row=>row._gardenCategory),["作物","花卉"]);
assert.equal(gardeningGroups.flatMap(group=>group.rows).length,4);
assert.deepEqual(groupCatalogBySeason([],seasonDates),[]);
console.log("Season order, active schedule and hobby groups: 20 checks passed.");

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

import { parseHarvestMinutes, sortRowsByHarvestTime } from "../lib/harvest-sort.mjs";
for (const [duration, minutes] of [["15分鐘",15],["60分鐘",60],["4小時",240],["15分鍾",15],["１ 小時 ３０ 分鐘",90],["1天2小時",1560],["1.5小时",90],["",null],[null,null],["待補",null],["1-2小時",null],["紅 / 粉 / 白",null]]) {
  assert.equal(parseHarvestMinutes(duration), minutes, String(duration));
}
const harvestRows = [{_name:"四小時",_note:"4小時"},{_name:"未知",_note:""},{_name:"十五分鐘",_note:"15分鐘"},{_name:"六十分鐘",_note:"60分鐘"},{_name:"一小時",_note:"1小時"}];
const harvestNames = rows => rows.map(row => row._name);
assert.deepEqual(harvestNames(sortRowsByHarvestTime(harvestRows,"asc")),["十五分鐘","六十分鐘","一小時","四小時","未知"]);
assert.deepEqual(harvestNames(sortRowsByHarvestTime(harvestRows,"desc")),["四小時","六十分鐘","一小時","十五分鐘","未知"]);
assert.equal(sortRowsByHarvestTime(harvestRows,"none"),harvestRows);
assert.deepEqual(harvestNames(harvestRows),["四小時","未知","十五分鐘","六十分鐘","一小時"]);
assert.ok(rows.filter(row => row[0] === "作物").every(row => parseHarvestMinutes(row[8]) !== null));
console.log("Harvest time sorting: duration formats, both directions, missing values, ties and catalog data passed.");

import { normalizeStarRecordAliases, normalizeMasteryRecordAliases, normalizeRecipeName } from "../lib/progress-records.mjs";
import { BACKUP_KEY, makeBackup, validateBackup, mergeBackup, storeImportedBackup } from "../lib/progress-backup.js";
assert.deepEqual(normalizeStarRecordAliases({"枕贏豆沙粽":3}),{"枕形豆沙粽":3});
assert.deepEqual(normalizeStarRecordAliases({"枕贏豆沙粽":"4","枕形豆沙粽":2,"其他":5}),{"枕形豆沙粽":4,"其他":5});
assert.deepEqual(normalizeStarRecordAliases({"枕贏豆沙粽":2,"枕形豆沙粽":5}),{"枕形豆沙粽":5});
assert.deepEqual(normalizeStarRecordAliases({"枕形豆沙粽":1}),{"枕形豆沙粽":1});
const mk = JSON.stringify(["常駐","魚","鯉魚"]);
const legacyBackup = validateBackup(makeBackup({"枕贏豆沙粽":"3","鯉魚":2},{[mk]:true}));
const incomingBackup = validateBackup(makeBackup({"枕形豆沙粽":4,"鯉魚":1},{[mk]:true}));
assert.deepEqual(legacyBackup.starRecords,{"枕形豆沙粽":3,"鯉魚":2});
assert.deepEqual(mergeBackup(legacyBackup,incomingBackup).starRecords,{"枕形豆沙粽":4,"鯉魚":2});
const backupMap=new Map();
const backupStorage={getItem:key=>backupMap.get(key)??null,setItem:(key,value)=>backupMap.set(key,value),removeItem:key=>backupMap.delete(key)};
storeImportedBackup(backupStorage,legacyBackup,incomingBackup);
assert.deepEqual(JSON.parse(backupMap.get("heartTownStarRecords")),incomingBackup.starRecords);
assert.deepEqual(JSON.parse(backupMap.get("heartTownMasteryRecords")),incomingBackup.masteryRecords);
assert.deepEqual(JSON.parse(backupMap.get(BACKUP_KEY)).starRecords,legacyBackup.starRecords);
const mergedBackup=validateBackup(mergeBackup(legacyBackup,incomingBackup));
storeImportedBackup(backupStorage,incomingBackup,mergedBackup);
assert.deepEqual(JSON.parse(backupMap.get("heartTownStarRecords")),mergedBackup.starRecords);
assert.throws(()=>validateBackup(makeBackup({"鯉魚":6},{})));
let failOnce=true;
const failingStorage={...backupStorage,setItem:(key,value)=>{if(key==="heartTownMasteryRecords"&&failOnce){failOnce=false;throw Error("simulated quota");}backupStorage.setItem(key,value);}};
assert.throws(()=>storeImportedBackup(failingStorage,mergedBackup,legacyBackup));
assert.deepEqual(JSON.parse(backupMap.get("heartTownStarRecords")),mergedBackup.starRecords);
assert.deepEqual(JSON.parse(backupMap.get("heartTownMasteryRecords")),mergedBackup.masteryRecords);

const completeSnapshotRows=Papa.parse(snapshot.csv,{skipEmptyLines:true}).data;
assert.equal(completeSnapshotRows.filter(row=>["烹飪","作物","花卉"].includes(row[0])&&!String(row[8]??"").trim()).length,0);
assert.equal(completeSnapshotRows.filter(row=>row[0]==="花卉"&&new Set(row[8].split("/").map(v=>v.trim())).size!==row[8].split("/").length).length,0);
console.log("Backup compatibility and data audit: 16 checks passed.");


// Recipe corrections are display-only until the source is updated; old data/backup keys remain compatible.
const correctedTea = normalizeRecipeName("頻果紅茶熱飲", "烹飪");
assert.equal(correctedTea, "蘋果紅茶熱飲");
assert.equal(normalizeRecipeName("頻果派", "烹飪"), "蘋果派");
assert.equal(normalizeRecipeName("頻果派", "魚"), "頻果派");
assert.equal(matchesCatalogKeyword({_type:"烹飪",_name:correctedTea},"蘋果"),true);
assert.equal(matchesCatalogKeyword({_type:"烹飪",_name:correctedTea},"頻果"),false);
const oldMasteryKey = JSON.stringify(["常駐","烹飪","頻果派"]);
const newMasteryKey = JSON.stringify(["常駐","烹飪","蘋果派"]);
const oldRecipesBackup = validateBackup(makeBackup({"頻果紅茶熱飲":"4","蘋果紅茶熱飲":2,"頻果派":5,"蘋果派":3},{[oldMasteryKey]:true}));
assert.deepEqual(oldRecipesBackup.starRecords,{"蘋果紅茶熱飲":4,"蘋果派":5});
assert.deepEqual(oldRecipesBackup.masteryRecords,{[newMasteryKey]:true});
assert.deepEqual(normalizeMasteryRecordAliases({[newMasteryKey]:true,[oldMasteryKey]:true}),{[newMasteryKey]:true});
const newRecipesBackup = validateBackup(makeBackup({"蘋果紅茶熱飲":5,"蘋果派":2},{[newMasteryKey]:true}));
assert.deepEqual(mergeBackup(oldRecipesBackup,newRecipesBackup).starRecords,{"蘋果紅茶熱飲":5,"蘋果派":5});
console.log("Recipe spelling and legacy progress: 9 checks passed.");

const oldBirdMastery = JSON.stringify(["常駐","鳥","紫背椋鳥"]);
const newBirdMastery = JSON.stringify(["常駐","鳥","白腹紫椋鳥"]);
assert.equal(normalizeRecipeName("紫背椋鳥","鳥"),"白腹紫椋鳥");
assert.equal(normalizeRecipeName("紫背椋鳥","魚"),"紫背椋鳥");
assert.equal(rows.filter(row=>row[0]==="鳥"&&row[2]==="白腹紫椋鳥").length,1);
assert.equal(rows.filter(row=>row[0]==="鳥"&&row[2]==="紫背椋鳥").length,0);
assert.deepEqual(normalizeStarRecordAliases({"紫背椋鳥":4,"白腹紫椋鳥":2}),{"白腹紫椋鳥":4});
assert.deepEqual(normalizeMasteryRecordAliases({[oldBirdMastery]:true}),{[newBirdMastery]:true});
const birdBackup=validateBackup(makeBackup({"紫背椋鳥":5},{[oldBirdMastery]:true}));
assert.deepEqual(birdBackup.starRecords,{"白腹紫椋鳥":5});
assert.deepEqual(birdBackup.masteryRecords,{[newBirdMastery]:true});
console.log("Bird name correction and legacy star/mastery backup migration passed.");

const oldShellMastery = JSON.stringify(["常駐","貝","琉璃梓螺"]);
const newShellMastery = JSON.stringify(["常駐","貝","琉璃紫螺"]);
assert.equal(normalizeRecipeName("琉璃梓螺","貝"),"琉璃紫螺");
assert.equal(normalizeRecipeName("琉璃梓螺","鳥"),"琉璃梓螺");
assert.equal(rows.filter(row=>row[0]==="貝"&&row[2]==="琉璃紫螺").length,1);
assert.equal(rows.filter(row=>row[0]==="貝"&&row[2]==="琉璃梓螺").length,0);
assert.deepEqual(normalizeStarRecordAliases({"琉璃梓螺":4,"琉璃紫螺":2}),{"琉璃紫螺":4});
assert.deepEqual(normalizeStarRecordAliases({"琉璃梓螺":2,"琉璃紫螺":5}),{"琉璃紫螺":5});
assert.deepEqual(normalizeMasteryRecordAliases({[oldShellMastery]:true}),{[newShellMastery]:true});
const shellBackup=validateBackup(makeBackup({"琉璃梓螺":5},{[oldShellMastery]:true}));
assert.deepEqual(shellBackup.starRecords,{"琉璃紫螺":5});
assert.deepEqual(shellBackup.masteryRecords,{[newShellMastery]:true});
console.log("Shell name correction and legacy star/mastery backup migration passed.");

const oldDogCoffeeMastery = JSON.stringify(["常駐","烹飪","愛心搞偶康寶藍"]);
const newDogCoffeeMastery = JSON.stringify(["常駐","烹飪","愛心小狗康寶藍"]);
assert.equal(normalizeRecipeName("愛心搞偶康寶藍","烹飪"),"愛心小狗康寶藍");
assert.equal(normalizeRecipeName("愛心搞偶康寶藍","鳥"),"愛心搞偶康寶藍");
assert.equal(rows.filter(row=>row[0]==="烹飪"&&row[2]==="愛心小狗康寶藍").length,1);
assert.equal(rows.filter(row=>row[0]==="烹飪"&&row[2]==="愛心搞偶康寶藍").length,0);
assert.deepEqual(normalizeStarRecordAliases({"愛心搞偶康寶藍":4,"愛心小狗康寶藍":2}),{"愛心小狗康寶藍":4});
assert.deepEqual(normalizeStarRecordAliases({"愛心搞偶康寶藍":2,"愛心小狗康寶藍":5}),{"愛心小狗康寶藍":5});
assert.deepEqual(normalizeMasteryRecordAliases({[oldDogCoffeeMastery]:true}),{[newDogCoffeeMastery]:true});
const dogCoffeeBackup=validateBackup(makeBackup({"愛心搞偶康寶藍":5},{[oldDogCoffeeMastery]:true}));
assert.deepEqual(dogCoffeeBackup.starRecords,{"愛心小狗康寶藍":5});
assert.deepEqual(dogCoffeeBackup.masteryRecords,{[newDogCoffeeMastery]:true});
console.log("Dog coffee name correction and legacy backup migration passed.");
