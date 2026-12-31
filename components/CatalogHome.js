"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import CatGallery from "@/components/CatGallery";
import DogGallery from "@/components/DogGallery";
import AchievementGallery from "@/components/AchievementGallery";
import ControlPanel from "@/components/ControlPanel";
import ProfileManager from "@/components/ProfileManager";
import { readProfiles, roleStorage, changeRole } from "@/lib/profiles.mjs";
import ShareButton from "@/components/ShareButton";
import BioTable from "@/components/BioTable";
import SourceBlock from "@/components/SourceBlock";
import ReportFeature from "@/components/ReportFeature";
import { CHANGELOG } from "@/lib/changelog";
import { readPublicFilters, publicFilterQuery } from "@/lib/share-filters";
import { matchesHobbyLevel, HOBBY_MAX_LEVELS, HOBBY_DEFAULT_LEVELS, storedHobbyLevels, persistHobbyLevels } from "@/lib/hobby-level.mjs";
import { readHidePreferences, writeHidePreferences } from "@/lib/hide-preferences.mjs";

import {
  parseCSV,
  getField,
  matchesWeather,
  matchesPeriod,
  matchesArea,
  getPeriodName,
  getCurrentTimeInfo,
  getUniqueSortedLevels,
  sortRowsByLevel,
  isMasteryEligible,
  getMasteryKey,
  getMaxStars,
} from "@/lib/bio-utils";

import { chipStyle } from "@/styles/bioStyles";
import snapshot from "@/public/catalog-snapshot.json";
import seasonSnapshot from "@/public/season-snapshot.json";
import { validateSeasonRows, groupCatalogBySeason, getSeasonOptions, getActiveSeasonNames } from "@/lib/season-order.mjs";
import { matchesMasteryFilter } from "@/lib/mastery-filter.mjs";
import { CATCH_WEATHERS, matchesCatchNow } from "@/lib/catch-now.mjs";
import { matchesCatalogKeyword } from "@/lib/catalog-search.mjs";
import { sortRowsByHarvestTime } from "@/lib/harvest-sort.mjs";
import { normalizeStarRecordAliases, normalizeMasteryRecordAliases, normalizeRecipeName } from "@/lib/progress-records.mjs";
import { SITE_TITLE, SITE_SUBTITLE } from "@/lib/site-url";
import { validateCatalogPayload, normalizeCatalogType, isPendingCatalogLocation } from "@/lib/catalog-validation.mjs";

const CATALOG_CACHE_KEY = "heartTownCatalogCacheV2";

const TOP_TAB_ROWS = [["全部", "魚", "蟲", "鳥", "貝", "烹飪", "園藝", "成就", "貓", "狗"]];

const TAB_LABELS = {
  全部: "全部生物",
  魚: "🐟 魚",
  蟲: "🐞 蟲",
  鳥: "🕊 鳥",
  貝: "🐚 貝",
  烹飪: "🍽️烹飪",
  園藝: "🪏園藝",
  成就: "🏆 成就",
  貓: "🐱 貓",
  狗: "🐶 狗",
};

const PLACE_GROUPS = {
  河流: ["巨木河", "淺水河", "霞光河", "靜河"],
  海洋: ["東海", "舊海", "緩風海", "鯨魚海"],
  湖泊: ["城郊湖", "草原湖", "森林湖", "溫泉山湖"],
};

const FILTER_SETTINGS_STORAGE_KEY = "heartTownFilterSettings";
const HOBBY_LEVELS_OPEN_STORAGE_KEY = "heartTownHobbyLevelsOpen";

const DEFAULT_FILTER_SETTINGS = {
  weatherFilter: "全部",
  seasonFilter: "全部",
  ...HOBBY_DEFAULT_LEVELS,
  hideFullStars: false,
  hideMastered: false,
};

function getValidStoredValue(value, fallback) {
  return typeof value === "string" && value !== "" ? value : fallback;
}

function normalizePlaceName(value) {
  return String(value || "")
    .replace(/^[^\u4e00-\u9fff]+/u, "")
    .trim();
}

function getPlaceFilterTargets(placeFilter) {
  if (!placeFilter) return null;

  const normalizedPlaceFilter = normalizePlaceName(placeFilter);
  const groupEntry = Object.entries(PLACE_GROUPS).find(
    ([basePlace, subPlaces]) =>
      basePlace === normalizedPlaceFilter || subPlaces.includes(normalizedPlaceFilter)
  );

  if (!groupEntry) return [normalizedPlaceFilter];

  const [basePlace, subPlaces] = groupEntry;
  return basePlace === normalizedPlaceFilter
    ? [basePlace, ...subPlaces]
    : [basePlace, normalizedPlaceFilter];
}

function parseCatalogRows(csvText) {
  return parseCSV(csvText)
    .filter((row) => {
      const name = getField(row, ["名稱"]);
      return name !== "" && name !== "???" && !isPendingCatalogLocation(getField(row, ["類型"]), getField(row, ["季節"]), getField(row, ["地點"]));
    })
    .map((row) => {
      const rawType = String(getField(row, ["類型"])).trim();
      const type = normalizeCatalogType(rawType);
      const name = normalizeRecipeName(getField(row, ["名稱"]), type);
      const level = Number(getField(row, ["Level", "等級"])) || 0;
      const weather = getField(row, ["天氣"]);
      const period = getField(row, ["時段", "時間"]);
      const area = getField(row, ["地區"]);
      const place = getField(row, ["地點"]);
      const note = getField(row, ["Note", "備註"]);
      const season = getField(row, ["季節"]);

      return {
        ...row,
        名稱: name,
        類型: type,
        _gardenCategory: type === "園藝" ? rawType : "",
        _name: name,
        _nameLower: String(name).toLowerCase(),
        _type: type,
        _level: level,
        _weather: weather,
        _period: period,
        _area: area,
        _place: place,
        _normalizedPlace: normalizePlaceName(place),
        _note: note,
        _season: season,
      };
    });
}

export default function Home({ achievementPage = false, initialAchievements } = {}) {
  const [root, setRoot] = useState(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    try { setRoot(readProfiles(window.localStorage)); }
    catch (err) { setStorageError(err.message || "角色資料讀取失敗。"); }
  }, []);
  if (!root && achievementPage) return <main style={{minHeight:"100vh",background:"#f7f7f7",padding:"20px 12px",fontFamily:"sans-serif"}}>
    <div style={{maxWidth:1000,margin:"auto"}}>
      <h1 style={{fontSize:28,margin:"0 0 10px"}}>心動小鎮成就圖鑑</h1>
      <p><a href="/">返回圖鑑</a> · <a href="/guide#achievements">使用教學</a> · <a href="/catalog">分類索引</a></p>
      <p role="status">{storageError ? "無法安全讀取本機角色資料；原始紀錄未變更。" : "正在讀取本機角色資料…"}</p>
      <AchievementGallery roleStore={null} initialCatalog={initialAchievements} />
    </div>
  </main>;
  if (!root) return <div style={{padding:20,fontFamily:"sans-serif"}} role="status">
    {storageError ? "無法安全讀取本機角色資料：" + storageError + " 原始紀錄未刪除，請確認瀏覽器儲存空間後重新整理。" : "正在讀取本機角色資料…"}
    <div style={{marginTop:8}}><a href="/catalog">圖鑑分類索引</a> · <a href="/achievements">成就圖鑑</a></div>
  </div>;
  function refreshRole(next) {
    setNotice("");
    window.history.replaceState(window.history.state,"",window.location.pathname+window.location.hash);
    setRoot(next);
    setRevision(prev=>prev+1);
    setError("");
    setStorageError("");
  }
  function manage(action,id,name) {
    const next=changeRole(window.localStorage,action,id,name);
    if(next.activeId!==root.activeId) refreshRole(next);
    else { setRoot(next);setError(""); }
  }
  const scoped=roleStorage(window.localStorage,root.activeId);
  const roleStore={
    getItem:key=>scoped.getItem(key),
    setItem(key,value){try{scoped.setItem(key,value);}catch(err){setStorageError("本機儲存失敗，請先備份目前進度。");throw err;}},
    removeItem:key=>scoped.removeItem(key),
  };
  return <CatalogHome key={root.activeId+":"+revision} roleId={root.activeId} roleStore={roleStore} achievementPage={achievementPage} initialAchievements={initialAchievements}
    roleHeader={<><ProfileManager profiles={root.profiles} activeId={root.activeId} onChange={manage} onError={setError} storageError={storageError}/>
    {(error||storageError)&&<p role="alert" style={{fontSize:12,color:"#a22"}}>{storageError||error}</p>}
    {notice&&<p role="status" style={{fontSize:12,color:"#276738"}}>{notice}</p>}</>}
    onProfileImport={next=>{refreshRole(next);setNotice("匯入完成，已保留操作前備份。");}} />;
}

function CatalogHome({ roleId, roleStore, roleHeader, onProfileImport, achievementPage, initialAchievements }) {
  const [rows, setRows] = useState([]);
  const [seasonSchedule, setSeasonSchedule] = useState(() => seasonSnapshot.rows);
  const [seasonStatus, setSeasonStatus] = useState("checking");
  const seasonDates = useMemo(() => validateSeasonRows(seasonSchedule), [seasonSchedule]);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const catalogRef = useRef(null);
  const [catalogUpdatedAt, setCatalogUpdatedAt] = useState("");
  const [catalogStatus, setCatalogStatus] = useState("checking");
  const [starRecords, setStarRecords] = useState({});
  const [starRecordsReady, setStarRecordsReady] = useState(false);
  const [masteryRecords, setMasteryRecords] = useState({});
  const [masteryRecordsReady, setMasteryRecordsReady] = useState(false);
  const [filterSettingsReady, setFilterSettingsReady] = useState(false);
  const sharedSession = useRef(false);
  const [hideFullStars, setHideFullStars] = useState(false);
  const [hideMastered, setHideMastered] = useState(false);
  // Temporary, role-local view; never modifies the ordinary filter preferences.
  const [catchScope, setCatchScope] = useState("off");
  const [catchWeather, setCatchWeather] = useState("");

  const [keyword, setKeyword] = useState("");
  const pendingSearchScroll = useRef(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [weatherFilter, setWeatherFilter] = useState("全部");
  const [seasonFilter, setSeasonFilter] = useState("全部");
  const [areaFilter, setAreaFilter] = useState("全部");
  const [placeFilter, setPlaceFilter] = useState("");

  const [fishLevel, setFishLevel] = useState(HOBBY_DEFAULT_LEVELS.fishLevel);
  const [bugLevel, setBugLevel] = useState(HOBBY_DEFAULT_LEVELS.bugLevel);
  const [birdLevel, setBirdLevel] = useState(HOBBY_DEFAULT_LEVELS.birdLevel);
  const [shellLevel, setShellLevel] = useState(HOBBY_DEFAULT_LEVELS.shellLevel);
  const [cookingLevel, setCookingLevel] = useState(HOBBY_DEFAULT_LEVELS.cookingLevel);
  const [gardeningLevel, setGardeningLevel] = useState(HOBBY_DEFAULT_LEVELS.gardeningLevel);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [tab, setTab] = useState(achievementPage ? "成就" : "全部");
  const [levelSort, setLevelSort] = useState("none");
  const [harvestSort, setHarvestSort] = useState("none");
  const [now, setNow] = useState(new Date());
  const activeSeasonNames = useMemo(() => getActiveSeasonNames(seasonSchedule, now), [seasonSchedule, now]);
  const [autoPeriod, setAutoPeriod] = useState(true);
  const [manualPeriod, setManualPeriod] = useState("全部");
  const [isMobile, setIsMobile] = useState(false);
  const tabStripRef = useRef(null);

  useEffect(() => {
    if (!isMobile || !tabStripRef.current) return;
    const strip = tabStripRef.current;
    const selected = strip.querySelector('[aria-pressed="true"]');
    if (!selected) return;
    const a = selected.getBoundingClientRect();
    const b = strip.getBoundingClientRect();
    if (a.left < b.left) strip.scrollLeft -= b.left - a.left + 8;
    else if (a.right > b.right) strip.scrollLeft += a.right - b.right + 8;
  }, [tab, isMobile]);

  useEffect(() => {
    try {
      const saved = roleStore.getItem("heartTownStarRecords");
      if (saved) setStarRecords(normalizeStarRecordAliases(JSON.parse(saved)));
    } catch (error) {
      console.error("讀取星數紀錄失敗:", error);
    } finally {
      setStarRecordsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!starRecordsReady) return;
    try {
      roleStore.setItem("heartTownStarRecords", JSON.stringify(starRecords));
    } catch (error) {
      console.error("儲存星數紀錄失敗:", error);
    }
  }, [starRecords, starRecordsReady]);

  useEffect(() => {
    try {
      const saved = roleStore.getItem("heartTownMasteryRecords");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setMasteryRecords(normalizeMasteryRecordAliases(parsed));
        }
      }
    } catch (error) {
      console.error("讀取精通紀錄失敗:", error);
    } finally {
      setMasteryRecordsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!masteryRecordsReady) return;
    try {
      roleStore.setItem("heartTownMasteryRecords", JSON.stringify(masteryRecords));
    } catch (error) {
      console.error("儲存精通紀錄失敗:", error);
    }
  }, [masteryRecords, masteryRecordsReady]);

  useEffect(() => {
    try {
      const preferences = readHidePreferences(roleStore);
      setHideFullStars(preferences.hideFullStars);
      setHideMastered(preferences.hideMastered);
      const storedHobbyOpen = roleStore.getItem(HOBBY_LEVELS_OPEN_STORAGE_KEY);
      if (storedHobbyOpen !== null) setShowAdvanced(storedHobbyOpen === "true");
      const ownQuery = window.history.state?.heartTownRoleQuery;
      const shared = achievementPage || (ownQuery?.id===roleId && ownQuery?.search===window.location.search)
        ? null : readPublicFilters(window.location.search);
      if (shared) {
        sharedSession.current = true;
        setTab(shared.tab);
        setWeatherFilter(shared.weatherFilter);
        setSeasonFilter(shared.seasonFilter);
        setAreaFilter(shared.areaFilter);
        setPlaceFilter(shared.placeFilter);
        setKeyword(shared.keyword);
        setDebouncedKeyword(shared.keyword);
        setAutoPeriod(shared.autoPeriod);
        setManualPeriod(shared.manualPeriod);
        setFishLevel(shared.fishLevel);
        setBugLevel(shared.bugLevel);
        setBirdLevel(shared.birdLevel);
        setShellLevel(shared.shellLevel);
        setCookingLevel(shared.cookingLevel);
        setGardeningLevel(shared.gardeningLevel);
        if (storedHobbyOpen === null) {
          setShowAdvanced(["fishLevel", "bugLevel", "birdLevel", "shellLevel"].some(key => shared[key] !== HOBBY_DEFAULT_LEVELS[key]));
        }
        // Shared URLs restore public filters; private display preferences stay local.
        return;
      }
      const saved = roleStore.getItem(FILTER_SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.publicFilters) {
          const filters = readPublicFilters(parsed.publicFilters);
          if (filters) {
            if (!achievementPage) setTab(filters.tab); setAreaFilter(filters.areaFilter); setPlaceFilter(filters.placeFilter);
            setKeyword(filters.keyword); setDebouncedKeyword(filters.keyword);
            setAutoPeriod(filters.autoPeriod); setManualPeriod(filters.manualPeriod);
          }
        }
        if (["none","asc","desc"].includes(parsed.levelSort)) setLevelSort(parsed.levelSort);
        if (["none","asc","desc"].includes(parsed.harvestSort)) setHarvestSort(parsed.harvestSort);
        setWeatherFilter(
          ["雨天", "雪天", "雨/雪天", "雨/雪"].includes(parsed.weatherFilter)
            ? "雨/雪"
            : getValidStoredValue(parsed.weatherFilter, DEFAULT_FILTER_SETTINGS.weatherFilter)
        );
        setSeasonFilter(
          getValidStoredValue(parsed.seasonFilter, DEFAULT_FILTER_SETTINGS.seasonFilter)
        );
        const levels = {...HOBBY_DEFAULT_LEVELS,...storedHobbyLevels(saved)};
        setFishLevel(levels.fishLevel);
        setBugLevel(levels.bugLevel);
        setBirdLevel(levels.birdLevel);
        setShellLevel(levels.shellLevel);
        setCookingLevel(levels.cookingLevel);
        setGardeningLevel(levels.gardeningLevel);

      }
    } catch (error) {
      console.error("讀取篩選設定失敗:", error);
    } finally {
      setFilterSettingsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!filterSettingsReady) return;
    try {
      writeHidePreferences(roleStore, hideFullStars, hideMastered);
    } catch (error) {
      console.error("儲存顯示偏好失敗:", error);
    }
  }, [hideFullStars, hideMastered, filterSettingsReady]);

  useEffect(() => {
    if (!filterSettingsReady || sharedSession.current || achievementPage) return;
    try {
      roleStore.setItem(
        FILTER_SETTINGS_STORAGE_KEY,
        JSON.stringify({
          weatherFilter,
          seasonFilter,
          fishLevel,
          bugLevel,
          birdLevel,
          shellLevel,
          cookingLevel,
          gardeningLevel,
          hideFullStars,
          hideMastered,
          publicFilters: publicFilterQuery({tab,weatherFilter,seasonFilter,areaFilter,placeFilter,keyword,autoPeriod,manualPeriod,fishLevel,bugLevel,birdLevel,shellLevel,cookingLevel,gardeningLevel}).toString(),
          levelSort, harvestSort,
        })
      );
    } catch (error) {
      console.error("儲存篩選設定失敗:", error);
    }
  }, [
    tab, areaFilter, placeFilter, keyword, autoPeriod, manualPeriod, levelSort, harvestSort,
    weatherFilter,
    seasonFilter,
    fishLevel,
    bugLevel,
    birdLevel,
    shellLevel,
    cookingLevel,
    gardeningLevel,
    hideFullStars,
    hideMastered,
    filterSettingsReady,
  ]);

  useEffect(() => {
    if (!filterSettingsReady || achievementPage) return;
    const query = publicFilterQuery({ tab, weatherFilter, seasonFilter, areaFilter, placeFilter, keyword, autoPeriod, manualPeriod, fishLevel, bugLevel, birdLevel, shellLevel, cookingLevel, gardeningLevel });
    const url = new URL(window.location.href);
    url.search = query.toString();
    if (url.href !== window.location.href || (!sharedSession.current && window.history.state?.heartTownRoleQuery?.search !== url.search)) {
      const state = {...window.history.state};
      if (!sharedSession.current) state.heartTownRoleQuery = {id:roleId, search:url.search};
      window.history.replaceState(state, "", url.pathname + url.search + url.hash);
    }
  }, [filterSettingsReady, tab, weatherFilter, seasonFilter, areaFilter, placeFilter, keyword, autoPeriod, manualPeriod, fishLevel, bugLevel, birdLevel, shellLevel, cookingLevel, gardeningLevel]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setDataError(false);
    setSlowLoading(false);
    setCatalogStatus("checking");

    function applyCatalog(input, persist = false) {
      const previous = catalogRef.current;
      const candidate = validateCatalogPayload(input, previous?.counts);
      if (previous && Date.parse(candidate.updatedAt) <= Date.parse(previous.updatedAt)) return false;
      const parsedRows = parseCatalogRows(candidate.csv);
      if (!parsedRows.length) throw new Error("圖鑑資料為空");
      if (!active) return false;
      catalogRef.current = candidate;
      setRows(parsedRows);
      setCatalogUpdatedAt(candidate.updatedAt);
      setLoading(false);
      if (persist) {
        try { window.localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(candidate)); } catch {}
      }
      return true;
    }

    // Bundled public data is available even for a cold first visit.
    try { applyCatalog(snapshot); } catch (error) { console.error("Catalog snapshot invalid:", error); }
    try {
      const saved = window.localStorage.getItem(CATALOG_CACHE_KEY);
      if (saved) applyCatalog(JSON.parse(saved));
    } catch (error) { console.warn("Local catalog cache ignored:", error); }

    const slowTimer = setTimeout(() => { if (active) setSlowLoading(true); }, 8000);
    const timeout = setTimeout(() => controller.abort(), 20000);
    async function loadData() {
      try {
        const res = await fetch("/api/catalog", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("圖鑑資料暫時無法更新");
        const data = await res.json();
        if (!active) return;
        applyCatalog(data, data.source !== "snapshot");
        setCatalogStatus(data.source === "snapshot" ? "fallback" : "current");
      } catch (error) {
        if (!active) return;
        console.error(error);
        setCatalogStatus("fallback");
        if (!catalogRef.current) setDataError(true);
      } finally {
        clearTimeout(slowTimer);
        clearTimeout(timeout);
        if (active) { setLoading(false); setSlowLoading(false); }
      }
    }

    loadData();
    return () => { active = false; clearTimeout(slowTimer); clearTimeout(timeout); controller.abort(); };

  }, [loadAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 12000);
    fetch("/api/seasons", { cache: "no-store", signal: controller.signal })
      .then(res => { if (!res.ok) throw new Error("Season request failed"); return res.json(); })
      .then(data => { validateSeasonRows(data.rows); if (active) { setSeasonSchedule(data.rows); setSeasonStatus(data.source === "snapshot" ? "fallback" : "current"); } })
      .catch(() => { if (active) setSeasonStatus("fallback"); })
      .finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, []);

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 15 * 1000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword), 250);
    return () => clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth <= 768);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const viewLoading = loading || !filterSettingsReady || !starRecordsReady || !masteryRecordsReady;
  const latestVersion = CHANGELOG?.[0]?.version ?? "v0.0.0";
  const currentTimeInfo = useMemo(() => getCurrentTimeInfo(now), [now]);
  const geographicTab = !["烹飪", "園藝", "成就", "貓", "狗"].includes(tab);
  const catchNow = geographicTab && catchScope !== "off";
  const effectivePeriod = autoPeriod || catchNow ? currentTimeInfo.period : manualPeriod;
  const effectivePeriodName =
    effectivePeriod === "全部" ? "全部" : getPeriodName(effectivePeriod);

  const fishLevels = useMemo(() => getUniqueSortedLevels(rows, "魚"), [rows]);
  const bugLevels = useMemo(() => getUniqueSortedLevels(rows, "蟲"), [rows]);
  const birdLevels = useMemo(() => getUniqueSortedLevels(rows, "鳥"), [rows]);
  const shellLevels = useMemo(() => getUniqueSortedLevels(rows, "貝"), [rows]);

  const fishCount = useMemo(() => rows.filter((row) => row._type === "魚").length, [rows]);
  const bugCount = useMemo(() => rows.filter((row) => row._type === "蟲").length, [rows]);
  const birdCount = useMemo(() => rows.filter((row) => row._type === "鳥").length, [rows]);
  const shellCount = useMemo(() => rows.filter((row) => row._type === "貝").length, [rows]);

  const cookingCount = useMemo(() => rows.filter((row) => row._type === "烹飪").length, [rows]);
  const gardeningCount = useMemo(() => rows.filter((row) => row._type === "園藝").length, [rows]);
  const currentCategoryCount = ({ 魚: fishCount, 蟲: bugCount, 鳥: birdCount, 貝: shellCount, 烹飪: cookingCount, 園藝: gardeningCount })[tab] ?? fishCount + bugCount + birdCount + shellCount;

  const permanentProgress = useMemo(() => {
    const totals = {
      魚: { owned: 0, total: 0, count: 0 },
      蟲: { owned: 0, total: 0, count: 0 },
      鳥: { owned: 0, total: 0, count: 0 },
      貝: { owned: 0, total: 0, count: 0 },
      烹飪: { owned: 0, total: 0, count: 0 },
      園藝: { owned: 0, total: 0, count: 0 },
    };

    for (const row of rows) {
      const season = String(row._season ?? "").trim();
      const isPermanent = season === "常駐";
      if (!isPermanent || !Object.prototype.hasOwnProperty.call(totals, row._type)) continue;
      const maxStars = getMaxStars(row._name);
      const savedStars = Number(starRecords[row._name] ?? 0);
      const owned = Number.isFinite(savedStars)
        ? Math.min(maxStars, Math.max(0, savedStars))
        : 0;
      totals[row._type].owned += owned;
      totals[row._type].total += maxStars;
      totals[row._type].count += 1;
    }

    return {
      byType: totals,
      owned: Object.values(totals).reduce((sum, item) => sum + item.owned, 0),
      total: Object.values(totals).reduce((sum, item) => sum + item.total, 0),
    };
  }, [rows, starRecords]);

  function setStarRecord(name, star) {
    if (!name) return;
    setStarRecords((prev) => ({ ...prev, [name]: Math.max(0, Math.min(getMaxStars(name), Number(star) || 0)) }));
  }

  const masteryEligibility = useMemo(() => {
    const keys = new Set();
    const seasons = new Set();
    for (const row of rows) {
      if (!isMasteryEligible(row)) continue;
      keys.add(getMasteryKey(row));
      seasons.add(row._season || "其他季節");
    }
    return { keys, seasons };
  }, [rows]);

  function setMasteryRecord(key, checked) {
    if (!key || !masteryRecordsReady || !masteryEligibility.keys.has(key)) return;
    setMasteryRecords((prev) => {
      const next = { ...prev };
      if (checked) next[key] = true;
      else delete next[key];
      return next;
    });
  }

  const filteredRows = useMemo(() => {
    const baseFiltered = rows.filter((row) => {
      const rowType = row._type;
      const isCooking = rowType === "烹飪";
      const isGardening = rowType === "園藝";
      const nonGeographic = isCooking || isGardening;
      const rowName = row._name;
      const rowLevel = row._level;
      const rowWeather = row._weather;
      const rowPeriod = row._period;
      const rowArea = row._area;
      const rowPlace = row._place;
      const rowNormalizedPlace = row._normalizedPlace;
      const rowNote = row._note;
      const rowSeason = row._season;

      const placeAliases = Object.entries(PLACE_GROUPS).filter(([group, places]) => rowNormalizedPlace === group || places.includes(rowNormalizedPlace)).map(([group]) => group);
      const matchKeyword = matchesCatalogKeyword(row, debouncedKeyword, placeAliases);
      const matchTab =
        tab === "全部" ? ["魚", "蟲", "鳥", "貝"].includes(rowType) : ["成就","貓","狗"].includes(tab) ? false : rowType === tab;
      const matchWeather = catchNow || nonGeographic || matchesWeather(rowWeather, weatherFilter);
      const matchSeason = catchNow || nonGeographic || seasonFilter === "全部" || rowSeason === seasonFilter;
      const matchArea = nonGeographic || matchesArea(rowArea, areaFilter);
      const matchPeriod = catchNow || nonGeographic || matchesPeriod(rowPeriod, effectivePeriod);
      const placeFilterTargets = getPlaceFilterTargets(placeFilter);
      const matchPlace = nonGeographic || !placeFilterTargets || placeFilterTargets.includes(rowNormalizedPlace);
      const maxStars = getMaxStars(rowName);
      const matchFullStar = !catchNow && hideFullStars
        ? !(Number(starRecords[rowName] ?? 0) >= maxStars)
        : true;
      const masteryKey = getMasteryKey(row);
      const matchMastery = matchesMasteryFilter(!catchNow && hideMastered, isMasteryEligible(row), masteryRecords[masteryKey]);
      const matchCatchNow = !catchNow || matchesCatchNow(row, {
        period: currentTimeInfo.period, weather: catchWeather, activeSeasons: activeSeasonNames, scope: catchScope,
        ownedStars: starRecords[rowName], maxStars, masteryEligible: isMasteryEligible(row), mastered: masteryRecords[masteryKey],
      });

      let matchLevel = true;
      if (rowType === "魚") {
        matchLevel = matchesHobbyLevel(rowLevel, fishLevel, HOBBY_MAX_LEVELS.fishLevel);
      } else if (rowType === "蟲") {
        matchLevel = matchesHobbyLevel(rowLevel, bugLevel, HOBBY_MAX_LEVELS.bugLevel);
      } else if (rowType === "鳥") {
        matchLevel = matchesHobbyLevel(rowLevel, birdLevel, HOBBY_MAX_LEVELS.birdLevel);
      } else if (rowType === "貝") {
        matchLevel = matchesHobbyLevel(rowLevel, shellLevel, HOBBY_MAX_LEVELS.shellLevel);
      } else if (isCooking) {
        matchLevel = matchesHobbyLevel(rowLevel, cookingLevel, HOBBY_MAX_LEVELS.cookingLevel);
      } else if (isGardening) {
        matchLevel = matchesHobbyLevel(rowLevel, gardeningLevel, HOBBY_MAX_LEVELS.gardeningLevel);
      }

      return (
        rowName !== "" &&
        matchKeyword &&
        matchTab &&
        matchWeather &&
        matchSeason &&
        matchArea &&
        matchPeriod &&
        matchPlace &&
        matchLevel &&
        matchFullStar &&
        matchMastery &&
        matchCatchNow &&
        (nonGeographic || rowPlace !== "") &&
        rowNote !== undefined
      );
    });

    return sortRowsByLevel(baseFiltered, levelSort);
  }, [
    rows,
    catchNow, catchScope, catchWeather, activeSeasonNames, currentTimeInfo.period,
    debouncedKeyword,
    weatherFilter,
    seasonFilter,
    areaFilter,
    placeFilter,
    fishLevel,
    bugLevel,
    birdLevel,
    shellLevel,
    cookingLevel,
    gardeningLevel,
    effectivePeriod,
    tab,
    levelSort,
    starRecords,
    hideFullStars,
    masteryRecords,
    hideMastered,
  ]);

  function changeTab(next) {
    if (next === tab) return;
    if (next === "成就") { window.location.assign("/achievements"); return; }
    if (achievementPage) {
      const query = publicFilterQuery({tab:next,weatherFilter:"全部",seasonFilter:"全部",areaFilter:"全部",placeFilter:"",keyword:"",autoPeriod:true,manualPeriod:"全部",fishLevel,bugLevel,birdLevel,shellLevel,cookingLevel,gardeningLevel});
      window.location.assign("/?" + query.toString());
      return;
    }
    const domain = type => ["烹飪","園藝","成就","貓","狗"].includes(type) ? type : "生物";
    if (domain(next) !== domain(tab)) {
      setKeyword("");
      setDebouncedKeyword("");
      pendingSearchScroll.current = false;
    }
    if (["烹飪","園藝","成就","貓","狗"].includes(next)) {
      setCatchScope("off");
      setWeatherFilter("全部");
      setSeasonFilter("全部");
      setAreaFilter("全部");
      setPlaceFilter("");
      setAutoPeriod(true);
      setManualPeriod("全部");
    }
    setTab(next);
  }

  function changeKeyword(value) {
    pendingSearchScroll.current = true;
    setKeyword(value);
  }

  function selectPlace(value) {
    pendingSearchScroll.current = true;
    setKeyword("");
    setDebouncedKeyword("");
    setPlaceFilter(value);
  }

  useEffect(() => {
    if (keyword !== debouncedKeyword || !pendingSearchScroll.current) return;
    pendingSearchScroll.current = false;
    const results = document.getElementById("catalog-results");
    if (!results) return;
    const toolbar = document.querySelector(".ht-control-filters");
    const offset = isMobile && toolbar ? toolbar.getBoundingClientRect().height + 12 : 12;
    const top = results.getBoundingClientRect().top + window.scrollY - offset;
    if (window.scrollY > Math.max(0, top) + 24) window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, [keyword, debouncedKeyword, placeFilter, isMobile]);

  useEffect(() => {
    const update = () => setShowBackTop(window.scrollY > 500);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function showAllPeriods() {
    setAutoPeriod(false);
    setManualPeriod("全部");
  }

  function changeShowAdvanced(next) {
    setShowAdvanced(next);
    try {
      roleStore.setItem(HOBBY_LEVELS_OPEN_STORAGE_KEY, String(next));
    } catch (error) {
      console.error("儲存愛好等級開合狀態失敗:", error);
    }
  }

  function changeWeatherFilter(value) {
    setWeatherFilter(value);
    // Only explicit user actions update the local preference; opening a shared URL does not.
    try {
      const saved = JSON.parse(roleStore.getItem(FILTER_SETTINGS_STORAGE_KEY) || "{}");
      const previous = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
      roleStore.setItem(FILTER_SETTINGS_STORAGE_KEY, JSON.stringify({ ...previous, weatherFilter: value }));
    } catch (error) {
      console.error("儲存天氣篩選失敗:", error);
    }
  }

  const hobbySetters = {fishLevel:setFishLevel,bugLevel:setBugLevel,birdLevel:setBirdLevel,shellLevel:setShellLevel,cookingLevel:setCookingLevel,gardeningLevel:setGardeningLevel};
  function changeHobbyLevels(changes) {
    try {
      // Save synchronously before a role switch or a backup export can occur.
      const levels = persistHobbyLevels(roleStore,changes);
      for (const key of Object.keys(changes)) hobbySetters[key](levels[key]);
    } catch (error) {
      console.error("儲存愛好等級失敗:", error);
    }
  }

  function toggleCatchNow() {
    if (catchNow) { setCatchScope("off"); return; }
    setNow(new Date());
    if (!CATCH_WEATHERS.includes(catchWeather) && CATCH_WEATHERS.includes(weatherFilter)) setCatchWeather(weatherFilter);
    setCatchScope("all");
  }

  function resetFilters() {
    setCatchScope("off");
    setCatchWeather("");
    showAllPeriods();
    setKeyword("");
    setDebouncedKeyword("");
    changeWeatherFilter("全部");
    setSeasonFilter("全部");
    setAreaFilter("全部");
    setPlaceFilter("");
    changeHobbyLevels(HOBBY_DEFAULT_LEVELS);
    setHideFullStars(false);
    setHideMastered(false);
  }

  const activeFilters = [
    ...(geographicTab ? [
      !catchNow && !autoPeriod && effectivePeriod !== "全部" && { key:"time", label:"時段：" + effectivePeriodName, clear:showAllPeriods },
      !catchNow && weatherFilter !== "全部" && { key:"weather", label:"天氣：" + weatherFilter, clear:() => changeWeatherFilter("全部") },
      areaFilter !== "全部" && { key:"area", label:"地區：" + areaFilter, clear:() => setAreaFilter("全部") },
      placeFilter && { key:"place", label:"地點：" + placeFilter, clear:() => setPlaceFilter("") },
      !catchNow && seasonFilter !== "全部" && { key:"season", label:"季節：" + seasonFilter, clear:() => setSeasonFilter("全部") },
    ] : []),
    keyword.trim() && { key:"keyword", label:"搜尋：" + keyword.trim(), clear:() => changeKeyword("") },
    ...[
      ["魚","釣魚",fishLevel,HOBBY_DEFAULT_LEVELS.fishLevel,value=>changeHobbyLevels({fishLevel:value})], ["蟲","捕蟲",bugLevel,HOBBY_DEFAULT_LEVELS.bugLevel,value=>changeHobbyLevels({bugLevel:value})],
      ["鳥","觀鳥",birdLevel,HOBBY_DEFAULT_LEVELS.birdLevel,value=>changeHobbyLevels({birdLevel:value})], ["貝","海洋清潔",shellLevel,HOBBY_DEFAULT_LEVELS.shellLevel,value=>changeHobbyLevels({shellLevel:value})],
      ["烹飪","烹飪",cookingLevel,HOBBY_DEFAULT_LEVELS.cookingLevel,value=>changeHobbyLevels({cookingLevel:value})], ["園藝","園藝",gardeningLevel,HOBBY_DEFAULT_LEVELS.gardeningLevel,value=>changeHobbyLevels({gardeningLevel:value})],
    ].filter(([type,,level,max]) => level !== max && (tab === type || (tab === "全部" && ["魚","蟲","鳥","貝"].includes(type)))).map(([type,name,level,max,setter]) => ({key:type,label:name+" Lv."+level,clear:()=>setter(max)})),
    !catchNow && hideFullStars && { key:"stars",label:"隱藏滿星",clear:()=>setHideFullStars(false) },
    !catchNow && hideMastered && { key:"mastery",label:"隱藏精通",clear:()=>setHideMastered(false) },
  ].filter(Boolean);

  const seasonOptions = useMemo(() => getSeasonOptions(seasonDates, rows.filter(row => ["魚", "蟲", "鳥", "貝"].includes(row._type)).map(row => row._season), seasonFilter), [seasonDates, rows, seasonFilter]);

  const seasonGroups = useMemo(() => groupCatalogBySeason(filteredRows, seasonDates), [filteredRows, seasonDates]);
  const hobbyMasterySeasons = useMemo(() => {
    const eligible = new Set();
    for (const row of rows) {
      if (row._type === tab && isMasteryEligible(row)) eligible.add(row._season);
    }
    return eligible;
  }, [rows, tab]);

  return (
    <main className="ht-page"
      style={{
        minHeight: "100vh",
        background: "#f7f7f7",
        padding: "28px 16px 32px",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans TC", sans-serif',
      }}
    >
      <style>{`.ht-page :is(button,a,input,select,summary):focus-visible { outline: 2px solid #1565c0 !important; outline-offset: 2px; } @media (max-width: 768px) { .ht-page { padding: 10px 12px 24px !important; } .ht-header { margin-bottom: 6px !important; } .ht-header-title { gap: 4px 8px !important; margin-bottom: 4px !important; } .ht-heading { font-size: 24px !important; } .ht-intro { font-size: 12px !important; line-height: 1.45 !important; } .ht-tab-wrap { margin-bottom: 6px !important; } .ht-tab-strip { display: grid !important; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px !important; overflow: visible !important; padding-bottom: 0 !important; } .ht-tab-item { display: block !important; min-width: 0; } .ht-tab-item :is(button,a) { width: 100%; padding: 7px 2px !important; font-size: 12px !important; min-height: 36px; white-space: nowrap; } .ht-tab-divider { display: none; } .ht-tab-item--achievement { display:flex !important; gap:2px !important; } .ht-tab-item--achievement :is(button,a) { flex:1; width:auto; min-width:0; } .ht-tab-item--achievement .ht-tab-divider { display:inline; flex-shrink:0; font-size:10px !important; } }`}</style>
      <div style={{ maxWidth: "1000px", width: "100%", margin: "0 auto" }}>
        <header className="ht-header" style={{ marginBottom: "20px" }}>
          <div className="ht-header-title" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px 12px", marginBottom: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px 10px", minWidth: 0, maxWidth: "100%" }}>
            <h1 className="ht-heading"
              style={{
                fontSize: "34px",
                lineHeight: 1.1,
                fontWeight: 800,
                margin: 0,
                color: "#111",
                letterSpacing: "-0.02em",
                minWidth: 0,
                overflowWrap: "anywhere",
              }}
            >
              {achievementPage ? "心動小鎮成就圖鑑" : SITE_TITLE}
            </h1>
            <div style={{ display: "grid", gap: "3px", flexShrink: 0, justifyItems: "start" }}>
              <a href={achievementPage ? "/guide#achievements" : "/guide"} style={{ fontSize: "13px", fontWeight: 600, lineHeight: "20px", color: "#333", textDecoration: "underline", textUnderlineOffset: "3px", whiteSpace: "nowrap" }}>使用教學</a>
              <a href="/changelog" aria-label={`更新日誌 ${latestVersion}`} style={{ fontSize: isMobile ? "12px" : "14px", color: "#666", lineHeight: 1.2, whiteSpace: "nowrap", textDecoration: "underline", textUnderlineOffset: "3px" }}>{latestVersion}</a>
            </div>
          </div>
          <ShareButton />
          </div>
          <p className="ht-intro"
            style={{
              margin: 0,
              fontSize: "15px",
              color: "#666",
              lineHeight: 1.6,
            }}
          >
            {achievementPage ? "查詢成就解鎖條件並記錄目前角色的達成進度。" : SITE_SUBTITLE}
          </p>

          {roleHeader}
        </header>

        <div className="ht-tab-wrap" style={{ marginBottom: "16px", display: "grid", gap: "8px", minWidth: 0 }}>
          {TOP_TAB_ROWS.map((types, rowIndex) => (
            <div
              key={rowIndex}
              ref={rowIndex === 0 ? tabStripRef : undefined}
              role="group" aria-label="圖鑑分類" className="ht-tab-strip"
              style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", minWidth: 0, overflowX: "visible", paddingBottom: 0, WebkitOverflowScrolling: "touch" }}
            >
              {types.map((type) => {
                const active = tab === type;
                const isAchievement = type === "成就";
                const TabControl = isAchievement ? "a" : "button";
                const showDivider = type === "全部" || type === "貝" || type === "園藝" || type === "成就";
                return (
                  <div
                    key={type}
                    className={`ht-tab-item${type === "成就" ? " ht-tab-item--achievement" : ""}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexShrink: 0 }}
                  >
                    <TabControl {...(isAchievement ? { href:"/achievements", "aria-current":active ? "page" : undefined } : { type:"button", onClick:()=>changeTab(type), "aria-pressed":active })}
                      style={{
                        whiteSpace: "nowrap",
                        ...chipStyle,
                        ...(isAchievement ? {textDecoration:"none",boxSizing:"border-box",display:"inline-flex",alignItems:"center",justifyContent:"center"} : {}),
                        background: active ? "#111" : "#f1f1f1",
                        color: active ? "#fff" : "#333",
                        border: active ? "1px solid #111" : "1px solid #e5e5e5",
                      }}
                    >
                      {TAB_LABELS[type]}
                    </TabControl>
                    {showDivider && (
                      <span className="ht-tab-divider" aria-hidden="true" style={{ color: "#767676", fontSize: "18px", fontWeight: 600 }}>｜</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {tab === "成就" ? (
          <AchievementGallery roleStore={roleStore} initialCatalog={initialAchievements} />
        ) : tab === "貓" ? (
          <CatGallery />
        ) : tab === "狗" ? (
          <DogGallery setTab={changeTab} />
        ) : (
          <>
            <ControlPanel
              currentTimeInfo={currentTimeInfo}
               catchNow={catchNow}
               catchScope={catchScope}
               setCatchScope={setCatchScope}
               catchWeather={catchWeather}
               setCatchWeather={setCatchWeather}
               toggleCatchNow={toggleCatchNow}
               activeSeasonNames={activeSeasonNames}
               seasonStatus={seasonStatus}
               catalogStatus={catalogStatus}
              loading={viewLoading}
              dataError={dataError}
              activeFilters={activeFilters}
              resetFilters={resetFilters}
              effectivePeriodName={effectivePeriodName}
              autoPeriod={autoPeriod}
              setAutoPeriod={setAutoPeriod}
              manualPeriod={manualPeriod}
              setManualPeriod={setManualPeriod}
              weatherFilter={weatherFilter}
              setWeatherFilter={changeWeatherFilter}
              seasonFilter={seasonFilter}
              seasonOptions={seasonOptions}
              setSeasonFilter={setSeasonFilter}
              areaFilter={areaFilter}
              setAreaFilter={setAreaFilter}
              keyword={keyword}
              setKeyword={changeKeyword}
              fishCount={fishCount}
              bugCount={bugCount}
              birdCount={birdCount}
              shellCount={shellCount}
              gardeningCount={gardeningCount}
              gardeningOwnedStars={permanentProgress.byType.園藝.owned}
              gardeningTotalStars={permanentProgress.byType.園藝.total}
              cookingCount={cookingCount}
              cookingOwnedStars={permanentProgress.byType.烹飪.owned}
              cookingTotalStars={permanentProgress.byType.烹飪.total}
              fishOwnedStars={permanentProgress.byType.魚.owned}
              bugOwnedStars={permanentProgress.byType.蟲.owned}
              birdOwnedStars={permanentProgress.byType.鳥.owned}
              shellOwnedStars={permanentProgress.byType.貝.owned}
              fishTotalStars={permanentProgress.byType.魚.total}
              bugTotalStars={permanentProgress.byType.蟲.total}
              birdTotalStars={permanentProgress.byType.鳥.total}
              shellTotalStars={permanentProgress.byType.貝.total}
              progressReady={!loading && starRecordsReady && permanentProgress.total > 0}
              backupReady={starRecordsReady && masteryRecordsReady}
              backupStarRecords={starRecords}
              backupMasteryRecords={masteryRecords}
              roleId={roleId}
              roleStore={roleStore}
              onImportBackup={onProfileImport}
              permanentCounts={permanentProgress.byType}
              ownedStars={permanentProgress.owned}
              totalStars={permanentProgress.total}
              filteredCount={filteredRows.length}
              tab={tab}
              placeFilter={placeFilter}
              setPlaceFilter={setPlaceFilter}
              showAdvanced={showAdvanced}
              setShowAdvanced={changeShowAdvanced}
              fishLevel={fishLevel}
              setFishLevel={value=>changeHobbyLevels({fishLevel:value})}
              bugLevel={bugLevel}
              setBugLevel={value=>changeHobbyLevels({bugLevel:value})}
              birdLevel={birdLevel}
              setBirdLevel={value=>changeHobbyLevels({birdLevel:value})}
              shellLevel={shellLevel}
              setShellLevel={value=>changeHobbyLevels({shellLevel:value})}
              cookingLevel={cookingLevel}
              setCookingLevel={value=>changeHobbyLevels({cookingLevel:value})}
              gardeningLevel={gardeningLevel}
              setGardeningLevel={value=>changeHobbyLevels({gardeningLevel:value})}
              fishLevels={fishLevels}
              bugLevels={bugLevels}
              birdLevels={birdLevels}
              shellLevels={shellLevels}
              hideFullStars={hideFullStars}
              setHideFullStars={setHideFullStars}
              hideMastered={hideMastered}
              setHideMastered={setHideMastered}
            >

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", margin: "12px 0", fontSize: "13px", color: "#555" }}>
                <span aria-live="polite">{viewLoading ? "載入中" : dataError ? "資料讀取失敗" : catchNow && !catchWeather ? "請選擇遊戲天氣" : `顯示 ${filteredRows.length}／${currentCategoryCount} 筆`}{geographicTab && ` · ${effectivePeriod === "全部" ? "全部時段" : effectivePeriodName + "可遇見" + (autoPeriod || catchNow ? "（自動）" : "")}`}</span>
                {geographicTab && !catchNow && effectivePeriod !== "全部" && <button type="button" onClick={showAllPeriods} style={{ ...chipStyle, fontSize: "12px" }}>全部時段</button>}
              </div>
            {viewLoading ? (
              <section role="status" aria-busy="true" style={{ display: "grid", gap: "10px", marginTop: "12px" }}>
                <span style={{ color: "#666", fontSize: "13px" }}>{slowLoading ? "載入較慢…" : "載入中…"}</span>
                {[0, 1, 2].map(i => <div key={i} style={{ background: "#fff", borderRadius: "12px", padding: "16px", height: "106px", display: "grid", gap: "12px" }}><span style={{ height: "12px", width: "60%", background: "#eee", borderRadius: "4px" }}/><span style={{ height: "10px", width: "90%", background: "#eee", borderRadius: "4px" }}/><span style={{ height: "10px", width: "45%", background: "#eee", borderRadius: "4px" }}/></div>)}
              </section>
            ) : dataError ? <section role="alert" style={{ background: "#fff", borderRadius: "12px", padding: "20px 16px", textAlign: "center", color: "#555" }}><strong>載入失敗</strong><p style={{ fontSize: "13px" }}>連線失敗或逾時，收藏紀錄不受影響。</p><button type="button" onClick={() => { setDataError(false); setLoading(true); setSlowLoading(false); setLoadAttempt(n => n + 1); }} style={{ ...chipStyle, border: "1px solid #ddd", background: "#fff", color: "#333" }}>重試</button></section> : null}
            {!viewLoading && !dataError && filteredRows.length === 0 && (
              <section role="status" style={{ padding: "24px 16px", textAlign: "center", background: "#fff", border: "1px solid #e5e5e5", borderRadius: "12px", margin: "16px 0" }}>
                <h2 style={{ fontSize: "17px", margin: "0 0 8px", color: "#333" }}>{catchNow && !catchWeather ? "請先選擇遊戲天氣" : catchNow ? "目前沒有符合條件的生物" : "查無結果"}</h2>
                <p style={{ fontSize: "13px", color: "#666", margin: "0 0 12px" }}>{catchNow && !catchWeather ? "依遊戲內實際天氣選擇，不會自動推測。" : catchNow ? "可切換收藏目標、確認天氣與愛好等級，或移除地區／搜尋條件。" : "調整或重置篩選。"}</p>
                <button type="button" onClick={catchNow ? toggleCatchNow : resetFilters} style={chipStyle}>{catchNow ? "返回一般圖鑑" : "重置篩選"}</button>
              </section>
            )}

            {!viewLoading && !dataError && seasonGroups.map(({ season, rows: seasonRows }) => {
              const isPermanent = season === "常駐";
              const Group = isPermanent ? "div" : "details";
              const hobbyTab = tab === "烹飪" || tab === "園藝";
              const hobbyGroups = tab === "園藝"
                ? ["作物", "花卉"].map(category => ({ category, rows: seasonRows.filter(row => row._gardenCategory === category) })).filter(group => group.rows.length)
                : [{ category: "烹飪", rows: seasonRows }];
              const countLabel = hobbyTab ? <span style={{ fontSize: "13px", color: "#666", fontWeight: 400 }}>（{seasonRows.length} 筆）</span> : null;

              return (
                <Group key={season} open={isPermanent ? undefined : activeSeasonNames.has(season)}>
                  {isPermanent ? (
                    <h2
                      style={{
                        margin: "20px 0 10px",
                        fontSize: "20px",
                        color: "#111",
                      }}
                    >
                      {season}圖鑑{countLabel}
                    </h2>
                  ) : (
                    <summary
                      style={{
                        margin: "20px 0 10px",
                        fontSize: "20px",
                        fontWeight: 700,
                        color: "#111",
                        cursor: "pointer",
                      }}
                    >
                      <h2 style={{display:"inline",fontSize:"inherit",fontWeight:"inherit",margin:0}}>{season}圖鑑{countLabel}</h2>
                    </summary>
                  )}
                  {hobbyTab ? hobbyGroups.map(group => (
                    <div key={group.category}>
                      {tab === "園藝" && <h3 style={{ margin: "14px 0 8px", fontSize: "16px", color: "#333" }}>{group.category} <span style={{ fontSize: "13px", color: "#666", fontWeight: 400 }}>（{group.rows.length} 筆）</span></h3>}
                      <BioTable
                        cookingOnly
                        loading={loading}
                        filteredRows={group.category === "作物" ? sortRowsByHarvestTime(group.rows, harvestSort) : group.rows}
                        noteLabel={group.category === "作物" ? "收成時間" : group.category === "花卉" ? "花色" : "食材"}
                        levelSort={group.category === "作物" && harvestSort !== "none" ? "none" : levelSort}
                        setLevelSort={group.category === "作物" ? next => { setHarvestSort("none"); setLevelSort(next); } : setLevelSort}
                        harvestSort={harvestSort}
                        setHarvestSort={group.category === "作物" ? setHarvestSort : undefined}
                        placeFilter={placeFilter}
                        setPlaceFilter={selectPlace}
                        starRecords={starRecords}
                        setStarRecord={setStarRecord}
                        showMastery={hobbyMasterySeasons.has(season)}
                        masteryRecords={masteryRecords}
                        masteryRecordsReady={masteryRecordsReady}
                        setMasteryRecord={setMasteryRecord}
                      />
                    </div>
                  )) : <BioTable
                    loading={loading}
                    filteredRows={seasonRows}
                    levelSort={levelSort}
                    setLevelSort={setLevelSort}
                    placeFilter={placeFilter}
                    setPlaceFilter={selectPlace}
                    starRecords={starRecords}
                    setStarRecord={setStarRecord}
                    showMastery={masteryEligibility.seasons.has(season)}
                    masteryRecords={masteryRecords}
                    masteryRecordsReady={masteryRecordsReady}
                    setMasteryRecord={setMasteryRecord}
                    hideFullStars={hideFullStars}
                    setHideFullStars={setHideFullStars}
                  />}
                </Group>
              );
            })}

            </ControlPanel>
          </>
        )}

        <footer
          style={{
            marginTop: "28px",
            textAlign: "center",
            fontSize: "13px",
            color: "#595959",
          }}
        >
          {catalogUpdatedAt && <div role="status" style={{ marginBottom: "8px", fontSize: "12px", lineHeight: 1.6 }}>
            更新：{new Date(catalogUpdatedAt).toLocaleString("zh-TW", { timeZone: "Asia/Taipei", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })}
            
            {catalogStatus === "fallback" && <span> · 備援資料 <button type="button" onClick={() => setLoadAttempt(n => n + 1)} style={{ background: "none", border: 0, padding: "4px", color: "#555", textDecoration: "underline", cursor: "pointer" }}>重試</button></span>}
          </div>}
          <SourceBlock />
          <div style={{marginBottom:"6px"}}><a href="/catalog" style={{color:"#333",textUnderlineOffset:"3px"}}>分類索引</a></div>
          Powered By{" "}
          <a
            href="https://XNy.tw"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#111", fontWeight: 700, textDecoration: "none" }}
          >
            X.Ny
          </a>
          <ReportFeature />
        </footer>
      </div>
      {showBackTop && !["貓","狗"].includes(tab) && <button type="button" aria-label="返回頂部" onClick={() => window.scrollTo({top:0,behavior:"smooth"})} style={{position:"fixed",right:16,bottom:"calc(16px + env(safe-area-inset-bottom, 0px))",zIndex:19,border:"1px solid #ddd",borderRadius:24,background:"#fff",color:"#333",width:44,height:44,fontSize:22,boxShadow:"0 2px 8px #0002",cursor:"pointer"}}>↑</button>}
    </main>
  );
}
