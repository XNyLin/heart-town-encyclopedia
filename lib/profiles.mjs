import { ACHIEVEMENT_KEY, parseAchievementRecords } from "./achievements.mjs";
import { makeBackup, validateBackup, mergeBackup } from "./progress-backup.js";
import { HOBBY_FILTER_STORAGE_KEY, HOBBY_DEFAULT_LEVELS, storedHobbyLevels } from "./hobby-level.mjs";

export const PROFILES_KEY = "heartTownProfilesV1";
export const BEFORE_IMPORT_KEY = "heartTownProfilesBeforeImportV1";
export const STAR_KEY = "heartTownStarRecords";
export const MASTERY_KEY = "heartTownMasteryRecords";
const SETTINGS_KEYS = [ACHIEVEMENT_KEY, "heartTownFilterSettings", "heartTownHidePreferences", "heartTownHobbyLevelsOpen", "heartTownFiltersOpen"];
const LOCAL_KEYS = [STAR_KEY, MASTERY_KEY, ...SETTINGS_KEYS, "heartTownPreImportBackup"];
const DEFAULT_ID = "default";
const MAX_PROFILES = 50;
const isMap = v => v !== null && typeof v === "object" && !Array.isArray(v);
const validId = v => typeof v === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(v) && !["__proto__", "constructor", "prototype"].includes(v);
export function cleanName(name) {
  const value = typeof name === "string" ? name.trim() : "";
  if (!value || value.length > 40) throw new Error("角色名稱須為 1–40 個字。");
  return value;
}
function readJSON(raw, fallback) { return raw === null || raw === undefined ? fallback : JSON.parse(raw); }
function validatedRoot(root) {
  if (!isMap(root) || root.version !== 1 || !Array.isArray(root.profiles) ||
      root.profiles.length < 1 || root.profiles.length > MAX_PROFILES ||
      new Set(root.profiles.map(p => p?.id)).size !== root.profiles.length ||
      !root.profiles.every(p => isMap(p) && validId(p.id) && typeof p.name === "string" && p.name.trim() && p.name.length <= 40 &&
        isMap(p.values) && Object.entries(p.values).every(([k,v]) => LOCAL_KEYS.includes(k) && typeof v === "string")) ||
      !root.profiles.some(p => p.id === root.activeId)) throw new Error("角色資料格式異常；已停止寫入以保護原始紀錄。");
  return root;
}
export function readProfiles(storage) {
  const raw = storage.getItem(PROFILES_KEY);
  if (raw !== null) return validatedRoot(JSON.parse(raw));
  // Preserve every existing raw legacy key, including the earlier pre-import backup.
  // A single atomic write establishes the new store; original keys are never removed.
  const values = {};
  for (const key of LOCAL_KEYS) {
    const value = storage.getItem(key);
    if (value !== null) values[key] = value;
  }
  const root = {version:1, activeId:DEFAULT_ID, profiles:[{id:DEFAULT_ID, name:"預設角色", values}]};
  writeProfiles(storage, root);
  return root;
}
export function writeProfiles(storage, root) {
  storage.setItem(PROFILES_KEY, JSON.stringify(validatedRoot(root)));
  return root;
}
export function getRole(root, id) {
  const role = root.profiles.find(p => p.id === id);
  if (!role) throw new Error("找不到角色，請重新整理。");
  return role;
}
export function roleStorage(storage, id) {
  return {
    getItem(key) { return getRole(readProfiles(storage),id).values[key] ?? null; },
    setItem(key,value) {
      if (!LOCAL_KEYS.includes(key)) throw new Error("不支援的角色設定。");
      const root = readProfiles(storage), role = getRole(root,id);
      role.values[key] = String(value);
      writeProfiles(storage,root);
    },
    removeItem(key) {
      const root = readProfiles(storage), role = getRole(root,id);
      delete role.values[key];
      writeProfiles(storage,root);
    }
  };
}
export function changeRole(storage, action, id, name) {
  const root = readProfiles(storage);
  if (action === "add") {
    if (root.profiles.length >= MAX_PROFILES) throw new Error("最多 50 個角色。");
    if (!validId(id) || root.profiles.some(p=>p.id===id)) throw new Error("角色識別碼重複。");
    root.profiles.push({id, name:cleanName(name), values:{}});
    root.activeId = id;
  } else {
    const role = getRole(root,id);
    if (action === "switch") root.activeId = id;
    else if (action === "rename") role.name = cleanName(name);
    else if (action === "delete") {
      if (root.profiles.length === 1) throw new Error("至少須保留一個角色。");
      // A recoverable snapshot is required before destructive changes.
      storage.setItem(BEFORE_IMPORT_KEY, JSON.stringify(exportProfiles(root,"all")));
      root.profiles = root.profiles.filter(p => p.id !== id);
      if (root.activeId === id) root.activeId = root.profiles[0].id;
    } else throw new Error("不支援的角色操作。");
  }
  return writeProfiles(storage,root);
}
function progressOf(role) {
  return validateBackup(makeBackup(readJSON(role.values[STAR_KEY],{}),readJSON(role.values[MASTERY_KEY],{})));
}
function settingsOf(role) {
  const result = {};
  for (const key of SETTINGS_KEYS) if (Object.hasOwn(role.values,key)) result[key] = role.values[key];
  return result;
}
// New exports always carry all six levels. Older backups remain distinguishable
// by the missing fields, so importing one cannot overwrite a known role level.
function exportSettingsOf(role) {
  const settings = settingsOf(role);
  settings[ACHIEVEMENT_KEY] = JSON.stringify(parseAchievementRecords(settings[ACHIEVEMENT_KEY]));
  const raw = settings[HOBBY_FILTER_STORAGE_KEY];
  const filter = raw ? JSON.parse(raw) : {};
  settings[HOBBY_FILTER_STORAGE_KEY] = JSON.stringify({...filter,...HOBBY_DEFAULT_LEVELS,...storedHobbyLevels(raw)});
  return settings;
}
function validateSettings(settings) {
  if (!isMap(settings)) throw new Error("角色設定格式不正確。");
  for (const [key,raw] of Object.entries(settings)) {
    if (!SETTINGS_KEYS.includes(key) || typeof raw !== "string" || raw.length > 20000) throw new Error("角色設定格式不正確。");
    if (key === ACHIEVEMENT_KEY) {
      parseAchievementRecords(raw);
    } else if (key.endsWith("Open")) {
      if (raw !== "true" && raw !== "false") throw new Error("角色設定格式不正確。");
    } else {
      const value = JSON.parse(raw);
      if (!isMap(value)) throw new Error("角色設定格式不正確。");
    }
  }
  return {...settings};
}
export function exportProfiles(root, scope="single", id=root.activeId) {
  const selected = scope==="all" ? root.profiles : [getRole(root,id)];
  return {format:"heartopia-profiles",version:1,scope,activeId:scope==="all"?root.activeId:id,exportedAt:new Date().toISOString(),
    profiles:selected.map(role=>({id:role.id,name:role.name,progress:progressOf(role),settings:exportSettingsOf(role)}))};
}
export function validateProfileBackup(data) {
  if (data?.format === "heartopia-collection") return {scope:"legacy",profiles:[{id:DEFAULT_ID,name:"舊版備份",progress:validateBackup(data),settings:{}}],exportedAt:data.exportedAt};
  if (!isMap(data) || data.format!=="heartopia-profiles" || data.version!==1 ||
      !["single","all"].includes(data.scope) || !Array.isArray(data.profiles) || !data.profiles.length ||
      data.profiles.length>MAX_PROFILES || (data.scope==="single" && data.profiles.length!==1)) throw new Error("不支援的角色備份格式。");
  const profiles = data.profiles.map(p=>{
    if (!isMap(p) || !validId(p.id)) throw new Error("角色識別碼不正確。");
    return {id:p.id,name:cleanName(p.name),progress:validateBackup(p.progress),settings:validateSettings(p.settings)};
  });
  if (new Set(profiles.map(p=>p.id)).size!==profiles.length || !profiles.some(p=>p.id===data.activeId)) throw new Error("角色備份內容不正確。");
  return {scope:data.scope,activeId:data.activeId,profiles,exportedAt:typeof data.exportedAt==="string"?data.exportedAt.slice(0,100):""};
}
function valuesFor(p, existing, mode) {
  const progress = existing && mode==="merge" ? mergeBackup(progressOf(existing),p.progress) : p.progress;
  const existingSettings = existing ? settingsOf(existing) : {};
  const settings = mode==="merge" && existing ? {...p.settings,...existingSettings} : {...p.settings};
  // Older backups lack achievements; preserve the existing record in either mode.
  if (Object.hasOwn(p.settings, ACHIEVEMENT_KEY)) {
    const incoming = parseAchievementRecords(p.settings[ACHIEVEMENT_KEY]);
    const current = parseAchievementRecords(existingSettings[ACHIEVEMENT_KEY]);
    settings[ACHIEVEMENT_KEY] = JSON.stringify(mode === "merge" ? {...current, ...incoming} : incoming);
  } else if (Object.hasOwn(existingSettings, ACHIEVEMENT_KEY)) {
    settings[ACHIEVEMENT_KEY] = existingSettings[ACHIEVEMENT_KEY];
  }
  // Merge imports the backed-up levels, while keeping other existing preferences.
  // If an older backup lacks a level, retain the existing level rather than reset it.
  const levels = {...storedHobbyLevels(existingSettings[HOBBY_FILTER_STORAGE_KEY]),...storedHobbyLevels(p.settings[HOBBY_FILTER_STORAGE_KEY])};
  if (Object.keys(levels).length) {
    const raw = settings[HOBBY_FILTER_STORAGE_KEY];
    settings[HOBBY_FILTER_STORAGE_KEY] = JSON.stringify({...raw ? JSON.parse(raw) : {},...levels});
  }
  return {...settings,[STAR_KEY]:JSON.stringify(progress.starRecords),[MASTERY_KEY]:JSON.stringify(progress.masteryRecords)};
}
export function importProfiles(storage, incoming, mode, currentId) {
  if (!["merge","replace"].includes(mode)) throw new Error("匯入模式不正確。");
  const root = readProfiles(storage);
  const before = exportProfiles(root,"all");
  if (incoming.scope==="all") {
    if (mode==="replace") {
      root.profiles = incoming.profiles.map(p=>({id:p.id,name:p.name,values:valuesFor(p,root.profiles.find(existing=>existing.id===p.id),mode)}));
      root.activeId = incoming.activeId;
    } else {
      for (const p of incoming.profiles) {
        const existing = root.profiles.find(x=>x.id===p.id);
        if (existing) existing.values = valuesFor(p,existing,mode);
        else root.profiles.push({id:p.id,name:p.name,values:valuesFor(p,null,mode)});
      }
    }
  } else {
    // A single or legacy backup targets only the explicitly selected role.
    const target = getRole(root,currentId);
    const data = incoming.profiles[0];
    const values = valuesFor(data,target,mode);
    // Old backups do not contain any filter preferences.
    if (incoming.scope==="legacy") Object.assign(values,settingsOf(target));
    target.values = values;
  }
  validatedRoot(root);
  storage.setItem(BEFORE_IMPORT_KEY,JSON.stringify(before));
  return writeProfiles(storage,root);
}
