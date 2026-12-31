"use client";

import { useEffect, useRef, useState } from "react";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import InfoPill from "@/components/ui/InfoPill";
import ProgressShare from "@/components/ProgressShare";
import ProgressBackup from "@/components/ProgressBackup";
import { CHANGELOG } from "@/lib/changelog";
import { CATCH_SCOPES } from "@/lib/catch-now.mjs";
import { HOBBY_MAX_LEVELS, HOBBY_DEFAULT_LEVELS } from "@/lib/hobby-level.mjs";
import {
  panelStyle,
  labelStyle,
  inputStyle,
  selectStyle,
  miniChipStyle,
} from "@/styles/bioStyles";

// Group newest-first releases into one entry per date, matching the public log.
const dailyChangelog = Array.from(CHANGELOG.reduce((days, entry) => {
  const day = days.get(entry.date);
  if (day) {
    day.items = [...entry.items, ...day.items];
  } else {
    days.set(entry.date, { ...entry, items: [...entry.items] });
  }
  return days;
}, new Map()).values());

function getCompletionPercent(owned, total) {
  if (total <= 0) return 0;
  if (owned >= total) return 100;
  return Math.floor((Math.max(0, owned) * 10000) / total) / 100;
}

export default function ControlPanel({
  currentTimeInfo,
  catchNow = false, catchScope, setCatchScope, catchWeather, setCatchWeather, toggleCatchNow,
  activeSeasonNames = new Set(), seasonStatus, catalogStatus,
  children,
  loading = false,
  dataError = false,
  activeFilters = [],
  resetFilters,
  autoPeriod,
  setAutoPeriod,
  manualPeriod,
  setManualPeriod,
  weatherFilter,
  setWeatherFilter,
  seasonFilter,
  seasonOptions = ["常駐"],
  setSeasonFilter,
  areaFilter,
  setAreaFilter,
  keyword,
  setKeyword,
  fishCount,
  bugCount,
  birdCount,
  shellCount,
  gardeningCount = 0,
  gardeningOwnedStars = 0,
  gardeningTotalStars = 0,
  cookingCount = 0,
  cookingOwnedStars = 0,
  cookingTotalStars = 0,
  tab,
  fishOwnedStars,
  bugOwnedStars,
  birdOwnedStars,
  shellOwnedStars,
  fishTotalStars,
  bugTotalStars,
  birdTotalStars,
  shellTotalStars,
  progressReady = false,
  backupReady = false,
  backupStarRecords = {},
  backupMasteryRecords = {},
  roleId,
  roleStore,
  onImportBackup,
  permanentCounts = {},
  ownedStars,
  totalStars,
  placeFilter,
  setPlaceFilter,
  showAdvanced,
  setShowAdvanced,
  fishLevel,
  setFishLevel,
  bugLevel,
  setBugLevel,
  birdLevel,
  setBirdLevel,
  shellLevel,
  setShellLevel,
  cookingLevel = HOBBY_DEFAULT_LEVELS.cookingLevel,
  setCookingLevel,
  gardeningLevel = HOBBY_DEFAULT_LEVELS.gardeningLevel,
  setGardeningLevel,
  fishLevels,
  bugLevels,
  birdLevels,
  filteredCount,
  hideFullStars,
  setHideFullStars,
  hideMastered,
  setHideMastered,
}) {
  const cookingOnly = tab === "烹飪";
  const gardeningOnly = tab === "園藝";
  const nonGeographic = cookingOnly || gardeningOnly;
  const categoryCount = ({ 魚: fishCount, 蟲: bugCount, 鳥: birdCount, 貝: shellCount, 烹飪: cookingCount, 園藝: gardeningCount })[tab] ?? fishCount + bugCount + birdCount + shellCount;
  const categoryLabel = tab === "全部" ? "全部生物" : ({ 魚: "魚類", 蟲: "蟲類", 鳥: "鳥類", 貝: "貝類" })[tab] ?? tab;
  const [isMobile, setIsMobile] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    try {
      setFiltersOpen(roleStore.getItem("heartTownFiltersOpen") === "true");
    } catch {}
  }, []);

  function changeFiltersOpen(next) {
    setFiltersOpen(next);
    try {
      roleStore.setItem("heartTownFiltersOpen", String(next));
    } catch {}
  }
  const [showOlderLogs, setShowOlderLogs] = useState(false);
  const [progressPanel, setProgressPanel] = useState(null);
  const backupDialogRef = useRef(null);
  const filterBadgeCount = activeFilters.filter(({ key }) => key !== "keyword").length;

  function openTopBackup() {
    const dialog = backupDialogRef.current;
    if (typeof dialog?.showModal === "function") {
      setProgressPanel("backup-top");
      if (!dialog.open) dialog.showModal();
    } else {
      setProgressPanel("backup");
      document.getElementById("collection-progress")?.scrollIntoView({ block: "start" });
    }
  }

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth <= 768);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const latestLog = dailyChangelog[0];
  const olderLogs = dailyChangelog.slice(1);
  const collectionProgress = getCompletionPercent(ownedStars, totalStars);
  const safeFishOwnedStars = Number(fishOwnedStars || 0);
  const safeBugOwnedStars = Number(bugOwnedStars || 0);
  const safeBirdOwnedStars = Number(birdOwnedStars || 0);
  const safeShellOwnedStars = Number(shellOwnedStars || 0);
  const fishProgress = getCompletionPercent(safeFishOwnedStars, fishTotalStars);
  const bugProgress = getCompletionPercent(safeBugOwnedStars, bugTotalStars);
  const birdProgress = getCompletionPercent(safeBirdOwnedStars, birdTotalStars);
  const shellProgress = getCompletionPercent(safeShellOwnedStars, shellTotalStars);
  const cookingProgress = getCompletionPercent(cookingOwnedStars, cookingTotalStars);
  const gardeningProgress = getCompletionPercent(gardeningOwnedStars, gardeningTotalStars);

  const progressShareRows = [
    ["魚類",safeFishOwnedStars,fishTotalStars,fishProgress],
    ["蟲類",safeBugOwnedStars,bugTotalStars,bugProgress],
    ["鳥類",safeBirdOwnedStars,birdTotalStars,birdProgress],
    ["貝類",safeShellOwnedStars,shellTotalStars,shellProgress],
    ["烹飪",cookingOwnedStars,cookingTotalStars,cookingProgress],
    ["園藝",gardeningOwnedStars,gardeningTotalStars,gardeningProgress],
  ].map(([label,owned,total,percent])=>({label,owned:Number(owned)||0,total:Number(total)||0,percent}));

  const filterItemStyle = {
    display: "flex",
    alignItems: "center",
    flexDirection: "row",
    gap: "8px",
    minWidth: 0,
  };
  const filterLabelStyle = {
    fontSize: "13px",
    fontWeight: 600,
    color: "#555",
    whiteSpace: "nowrap",
    flexShrink: 0,
    width: "auto",
  };
  const compactSelectStyle = { ...selectStyle, height: "36px" };
  const gridSelectStyle = { ...compactSelectStyle, width: "100%", minWidth: 0, flex: "1 1 0", padding: "0 6px" };
  const levelSelectStyle = {
    ...compactSelectStyle,
    width: "72px",
    minWidth: "72px",
    flex: "0 0 72px",
  };
  const mobileLevelItemStyle = {
    ...filterItemStyle,
    alignItems: "stretch",
    flexDirection: "column",
    gap: "4px",
  };
  const mobileLevelSelectStyle = {
    ...levelSelectStyle,
    width: "100%",
    minWidth: 0,
    flex: "1 1 auto",
  };
  const filterGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "12px",
    alignItems: "center",
  };
  const levelGridStyle = {
    ...filterGridStyle,
    width: "100%",
    maxWidth: "100%",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    columnGap: "8px",
  };
  const rightColumnCardStyle = {
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    background: "#fff",
    padding: "12px 14px",
  };
  const progressPercentStyle = { fontSize: "11px", fontWeight: 400 };
  const progressActionStyle = { border: "1px solid #ddd", borderRadius: 6, padding: "4px 10px", minHeight: 30, minWidth: 0, background: "#fff", color: "#333", fontSize: 12, fontWeight: 500, lineHeight: 1.4, whiteSpace: "nowrap", cursor: "pointer" };

  function getProgressColor(progress) {
    const rainbowScale = [
      "#7f00ff", "#5f27ff", "#2e86ff", "#00b8ff", "#00c9a7",
      "#00d26a", "#7bdc00", "#c7e000", "#ffd600", "#ffb300",
      "#ff8c00", "#ff5e57", "#ff2d55",
    ];
    const normalizedProgress = Math.max(0, Math.min(Number(progress) || 0, 100));
    const index = Math.min(
      Math.floor(normalizedProgress / (100 / rainbowScale.length)),
      rainbowScale.length - 1
    );
    return rainbowScale[index];
  }

  function renderLog(log) {
    return (
      <div key={`${log.date}-${log.version || ""}`}>
        <div style={{ fontSize: "12px", color: "#595959", marginBottom: "8px" }}>
          {log.version ? `${log.date} · ${log.version}` : log.date}
        </div>
        <div style={{ display: "grid", gap: "4px", fontSize: "13px", color: "#555", lineHeight: 1.5 }}>
          {log.items.map((item, index) => (
            <div
              key={index}
              style={{ whiteSpace: "normal", overflow: "visible", textOverflow: "unset" }}
              dangerouslySetInnerHTML={{ __html: `• ${item}` }}
            />
          ))}
        </div>
      </div>
    );
  }

  const levelSelect = (label, value, setter, levels) => (
    <div style={isMobile ? mobileLevelItemStyle : filterItemStyle}>
      <span style={filterLabelStyle}>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => setter(e.target.value)} style={isMobile ? mobileLevelSelectStyle : levelSelectStyle}>
        {[...new Set([1, ...levels.map(Number).filter(level => Number.isInteger(level) && level > 0)])].sort((a,b) => a-b).map((level) => (
          <option key={level} value={level}>{level}</option>
        ))}
      </select>
    </div>
  );

  const filterChips = activeFilters.map(({key,label,clear}) => <button key={key} type="button" onClick={clear} aria-label={"清除"+label} style={{border:0,fontSize:12,background:"#f1f1f1",color:"#444",borderRadius:6,padding:"4px 7px",maxWidth:"100%",overflowWrap:"anywhere",whiteSpace:"normal",cursor:"pointer",textAlign:"left"}}>{label} ×</button>);

  const filterControls = (
    <div className="ht-filter-controls" style={{ display: "grid", gap: "12px", minWidth: 0 }}>
          {!nonGeographic && (
          <div style={{ display: "grid", gap: "8px", minWidth: 0 }}>
            {!catchNow && <div className="ht-time-weather-row" style={filterGridStyle}>
              <div style={filterItemStyle}>
                <span style={filterLabelStyle}>時段</span>
                <select aria-label="時段" value={autoPeriod ? "auto" : manualPeriod} onChange={(e) => {
                  const value = e.target.value;
                  if (value === "auto") {
                    setAutoPeriod(true);
                  } else {
                    setManualPeriod(value);
                    setAutoPeriod(false);
                  }
                }} style={gridSelectStyle}>
                  <option value="auto">自動</option>
                  <option value="全部">全部</option>
                  <option value="1">清晨</option>
                  <option value="2">上午</option>
                  <option value="3">下午</option>
                  <option value="4">晚上</option>
                </select>
              </div>
              <div style={filterItemStyle}>
                <span style={filterLabelStyle}>天氣</span>
                <select aria-label="天氣" value={weatherFilter} onChange={(e) => setWeatherFilter(e.target.value)} style={gridSelectStyle}>
                  <option value="全部">全部</option>
                  <option value="晴天">晴天 ☀️</option>
                  <option value="雨/雪">雨/雪 ☔️⛄️</option>
                  <option value="彩虹">彩虹 🌈</option>
                </select>
              </div>
            </div>}
            {placeFilter && (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                <InfoPill label="📍地點" value={placeFilter} />
                <button onClick={() => setPlaceFilter("")} style={miniChipStyle}>全部位置</button>
              </div>
            )}
          </div>
          )}

          {!nonGeographic && <div style={filterGridStyle}>
            {!nonGeographic && (
            <div style={filterItemStyle}>
              <span style={filterLabelStyle}>地區</span>
              <select aria-label="地區" value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} style={gridSelectStyle}>
                {["全部", "中心城區", "北部", "東部", "西部", "南部", "鯨落峽谷"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            )}

            {!catchNow && <div style={filterItemStyle}>
              <span style={filterLabelStyle}>季節</span>
              <select aria-label="季節" value={seasonFilter} onChange={(e) => setSeasonFilter(e.target.value)} style={gridSelectStyle}>
                <option value="全部">全部</option>
                {seasonOptions.map(season => <option key={season} value={season}>{season}</option>)}
              </select>
            </div>}
          </div>}

          {!catchNow && <div className="ht-hide-filter-row" style={filterGridStyle}>
            <div style={{ ...filterItemStyle, justifyContent: "flex-start", gap: "6px", whiteSpace: "nowrap", fontSize: "12px", color: "#444" }}>
              <span>隱藏滿星</span>
              <ToggleSwitch label="隱藏滿星" checked={hideFullStars} onChange={setHideFullStars} />
            </div>
            <div style={{ ...filterItemStyle, justifyContent: "flex-start", gap: "6px", whiteSpace: "nowrap", fontSize: "12px", color: "#444" }}>
              <span>隱藏精通</span>
              <ToggleSwitch label="隱藏精通" checked={hideMastered} onChange={setHideMastered} />
            </div>
          </div>}

          <div style={{ minWidth: 0 }}>
            {cookingOnly ? (
              levelSelect("烹飪等級", cookingLevel, setCookingLevel, Array.from({ length: HOBBY_MAX_LEVELS.cookingLevel }, (_, index) => index + 1))
            ) : gardeningOnly ? (
              levelSelect("園藝等級", gardeningLevel, setGardeningLevel, Array.from({ length: HOBBY_MAX_LEVELS.gardeningLevel }, (_, index) => index + 1))
            ) : tab === "魚" ? levelSelect("釣魚", fishLevel, setFishLevel, Array.from({ length: HOBBY_MAX_LEVELS.fishLevel }, (_, index) => index + 1)) : tab === "蟲" ? levelSelect("捕蟲", bugLevel, setBugLevel, Array.from({ length: HOBBY_MAX_LEVELS.bugLevel }, (_, index) => index + 1)) : tab === "鳥" ? levelSelect("觀鳥", birdLevel, setBirdLevel, Array.from({ length: HOBBY_MAX_LEVELS.birdLevel }, (_, index) => index + 1)) : tab === "貝" ? levelSelect("海洋清潔", shellLevel, setShellLevel, Array.from({ length: HOBBY_MAX_LEVELS.shellLevel }, (_, index) => index + 1)) : <>
            <button onClick={() => setShowAdvanced(!showAdvanced)} style={{ ...miniChipStyle, height: "36px" }}>
              愛好等級 {showAdvanced ? "-" : "+"}
            </button>
            {showAdvanced && (
              <div style={{ ...levelGridStyle, marginTop: "8px" }}>
                {levelSelect("釣魚", fishLevel, setFishLevel, Array.from({ length: HOBBY_MAX_LEVELS.fishLevel }, (_, index) => index + 1))}
                {levelSelect("捕蟲", bugLevel, setBugLevel, Array.from({ length: HOBBY_MAX_LEVELS.bugLevel }, (_, index) => index + 1))}
                {levelSelect("觀鳥", birdLevel, setBirdLevel, Array.from({ length: HOBBY_MAX_LEVELS.birdLevel }, (_, index) => index + 1))}
                {levelSelect("海洋清潔", shellLevel, setShellLevel, Array.from({ length: HOBBY_MAX_LEVELS.shellLevel }, (_, index) => index + 1))}
              </div>
            )}

            </>}
          </div>
        </div>
  );
  const catchQuick = !nonGeographic && (
    <div className="ht-catch-quick" style={{ display: "grid", gap: "6px", padding: catchNow ? "8px" : 0, border: catchNow ? "1px solid #ddd" : 0, borderRadius: "10px", background: catchNow ? "#fff" : "transparent", marginBottom: "8px" }}>
      <div style={{ display:"flex", gap:"6px", alignItems:"center", flexWrap:"wrap" }}>
        <button type="button" aria-pressed={catchNow} aria-controls="catch-now-options" onClick={toggleCatchNow} disabled={loading || dataError} style={{...miniChipStyle, minHeight:"36px", height:"auto", padding:"6px 10px", background:catchNow?"#111":"#fff", color:catchNow?"#fff":"#111", borderColor:catchNow?"#111":"#ddd", flex:catchNow?"1 1 auto":undefined}}>現在能抓什麼{catchNow ? " · 關閉 ×" : ""}</button>
        {catchNow && <span style={{fontSize:"12px",color:"#444",fontVariantNumeric:"tabular-nums"}}>{currentTimeInfo.timeText} · {currentTimeInfo.periodName}</span>}
      </div>
      {catchNow && <div id="catch-now-options" style={{ display:"grid", gap:"6px", minWidth:0 }}>
        <label style={{ ...filterItemStyle, fontSize:"12px",fontWeight:600,color:"#555" }}>遊戲天氣
          <select aria-label="即時模式遊戲天氣" value={catchWeather} onChange={e=>setCatchWeather(e.target.value)} style={{...gridSelectStyle,height:"36px"}}>
            <option value="">請選擇</option><option value="晴天">晴天 ☀️</option><option value="雨/雪">雨／雪 ☔️⛄️</option><option value="彩虹">彩虹 🌈</option>
          </select>
        </label>
        <div role="group" aria-label="即時收藏目標" style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"4px"}}>
          {CATCH_SCOPES.map(([key,label])=><button key={key} type="button" aria-pressed={catchScope===key} onClick={()=>setCatchScope(key)} style={{ ...miniChipStyle, padding:"4px 2px", minHeight:"36px", height:"auto", fontSize:"12px", background:catchScope===key?"#111":"#fff",color:catchScope===key?"#fff":"#333",borderColor:catchScope===key?"#111":"#ddd" }}>{label}</button>)}
        </div>
        <div role="status" style={{fontSize:"11px",lineHeight:1.4,color:"#555"}}>
          {catchWeather ? "天氣請依遊戲手動更新" : "先選擇遊戲內天氣"} · 常駐{[...activeSeasonNames].length ? "＋" + [...activeSeasonNames].join("、") : ""}
          {seasonStatus === "checking" ? "（季節確認中）" : seasonStatus === "fallback" ? "（季節備援）" : ""}
          {catalogStatus === "fallback" ? " · 圖鑑備援" : ""} · 不含事件／未確認條件
        </div>
      </div>}
    </div>
  );
  const statsAndProgress = (
    <div style={{ minWidth: 0, width: "100%", display: "grid", gap: "12px" }}>
      {dataError ? (
        <div role="alert" style={rightColumnCardStyle}>載入失敗</div>
      ) : loading ? (
        <div role="status" aria-busy="true" style={rightColumnCardStyle}><strong style={{ fontSize: "13px" }}>圖鑑筆數</strong><p style={{ margin: "8px 0 0", fontSize: "13px", color: "#666" }}>載入中…</p></div>
      ) : (
          <div style={rightColumnCardStyle}>
            <h2 style={{ fontSize: "13px", fontWeight: 700, color: "#111", margin: "0 0 6px" }}>圖鑑筆數</h2>
            <div style={{ display: "grid", gap: "4px", fontSize: "13px", color: "#555", lineHeight: 1.5 }}>
              {tab === "全部" && <div>🐟 {fishCount} 筆｜🐞 {bugCount} 筆｜🕊 {birdCount} 筆｜🐚 {shellCount} 筆</div>}
              {cookingOnly && <div>🍽️ 烹飪 {cookingCount} 筆</div>}
              {gardeningOnly && <div>🪏 園藝 {gardeningCount} 筆</div>}
              <div>{categoryLabel}：<strong>{catchNow && !catchWeather ? "待選天氣" : filteredCount + " / " + categoryCount + " 筆"}</strong></div>
              {tab === "全部" && <div>🍽️ 烹飪 {cookingCount} 筆｜🪏 園藝 {gardeningCount} 筆</div>}
              <div style={{ fontSize: "12px", color: "#666" }}>篩選／總筆數（包含慶典／潮流季）</div>
            </div>
          </div>
      )}
          <div style={rightColumnCardStyle}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "6px", marginBottom: "6px" }}>
              <h2 style={{ fontSize: "13px", fontWeight: 700, color: "#111", margin: 0 }}>常駐圖鑑進度</h2>
            </div>
            {dataError || loading ? (
              <p role="status" style={{ margin: "8px 0 0", fontSize: "13px", color: "#666" }}>{dataError ? "圖鑑進度暫時無法顯示" : "載入中…"}</p>
            ) : (
              <>
            <div style={{ display: "grid", gap: "4px", fontSize: "13px", color: "#555", lineHeight: 1.5 }}>
              <div>⭐️ 常駐總星數 {ownedStars} / {totalStars} 星｜<strong style={{ color: getProgressColor(collectionProgress) }}>完成度 {collectionProgress}%</strong></div>
              <div style={{ display: "grid", gap: "3px" }}>
                <div>🐟（{permanentCounts.魚?.count ?? 0}種） {safeFishOwnedStars} / {fishTotalStars} 星｜<span style={{ ...progressPercentStyle, color: getProgressColor(fishProgress) }}>完成度 {fishProgress}%</span></div>
                <div>🐞（{permanentCounts.蟲?.count ?? 0}種） {safeBugOwnedStars} / {bugTotalStars} 星｜<span style={{ ...progressPercentStyle, color: getProgressColor(bugProgress) }}>完成度 {bugProgress}%</span></div>
                <div>🕊（{permanentCounts.鳥?.count ?? 0}種） {safeBirdOwnedStars} / {birdTotalStars} 星｜<span style={{ ...progressPercentStyle, color: getProgressColor(birdProgress) }}>完成度 {birdProgress}%</span></div>
                <div>🐚（{permanentCounts.貝?.count ?? 0}種） {safeShellOwnedStars} / {shellTotalStars} 星｜<span style={{ ...progressPercentStyle, color: getProgressColor(shellProgress) }}>完成度 {shellProgress}%</span></div>
                <div>🍽️（{permanentCounts.烹飪?.count ?? 0}種） {cookingOwnedStars} / {cookingTotalStars} 星｜<span style={{ ...progressPercentStyle, color: getProgressColor(cookingProgress) }}>完成度 {cookingProgress}%</span></div>
                <div>🪏（{permanentCounts.園藝?.count ?? 0}種） {gardeningOwnedStars} / {gardeningTotalStars} 星｜<span style={{ ...progressPercentStyle, color: getProgressColor(gardeningProgress) }}>完成度 {gardeningProgress}%</span></div>
              </div>
            </div>
            <p style={{ fontSize: "12px", color: "#666", margin: "8px 0 0" }}>僅常駐｜已收集／總星數，不受篩選影響。</p>
            <p style={{ fontSize: "12px", color: "#666", margin: "4px 0 0", lineHeight: 1.5 }}>進度僅存此瀏覽器；換機或清除網站資料前請備份。</p>
              </>
            )}
            <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:6,marginTop:8,borderTop:"1px solid #eee",paddingTop:7}}>
              <button type="button" disabled={!backupReady && progressPanel !== "backup"} aria-controls="progress-backup-panel" aria-expanded={progressPanel === "backup"} onClick={() => setProgressPanel(panel => panel === "backup" ? null : "backup")} style={{...progressActionStyle,background:progressPanel==="backup"?"#f1f1f1":"#fff",opacity:backupReady?1:.55}}>備份／轉移</button>
              <button type="button" disabled={!progressReady && progressPanel !== "share"} aria-controls="progress-share-panel" aria-expanded={progressPanel === "share"} onClick={() => setProgressPanel(panel => panel === "share" ? null : "share")} style={{...progressActionStyle,background:progressPanel==="share"?"#f1f1f1":"#fff",opacity:progressReady?1:.55}}>分享</button>
            </div>
            <div id="progress-backup-panel" hidden={progressPanel !== "backup"}>
              {progressPanel === "backup" && <ProgressBackup roleId={roleId} roleStore={roleStore} ready={backupReady} starRecords={backupStarRecords} masteryRecords={backupMasteryRecords} onImport={onImportBackup} />}
            </div>
            <div id="progress-share-panel" hidden={progressPanel !== "share"}>
              {progressPanel === "share" && <ProgressShare percent={collectionProgress} owned={ownedStars} total={totalStars} rows={progressShareRows} />}
            </div>
          </div>
    </div>
  );
  const updateLogs = (
    <div style={{ minWidth: 0, width: "100%" }}>
          <div style={rightColumnCardStyle}>
            <h2 style={{ fontSize: "13px", fontWeight: 700, color: "#111", margin: "0 0 6px" }}>更新日誌</h2>
            {latestLog ? (
              <>
                {renderLog(latestLog)}
                {showOlderLogs && olderLogs.length > 0 && (
                  <div style={{ display: "grid", gap: "12px", marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #eee", maxHeight: "180px", overflowY: "auto", paddingRight: "4px" }}>
                    {olderLogs.map(renderLog)}
                  </div>
                )}
                {olderLogs.length > 0 && (
                  <button type="button" onClick={() => setShowOlderLogs((value) => !value)} style={{ border: "none", background: "transparent", padding: "8px 0 0", fontSize: "12px", fontWeight: 600, color: "#555", cursor: "pointer" }}>
                    More {showOlderLogs ? "-" : "+"}
                  </button>
                )}
              </>
            ) : (
              <div style={{ fontSize: "13px", color: "#595959" }}>無更新</div>
            )}
          </div>
        </div>
  );

  return (
    <div className="ht-control-layout">
      <style>{`
        .ht-control-layout { display: grid; grid-template-columns: minmax(0, 0.82fr) minmax(0, 0.75fr) minmax(0, 0.72fr); grid-template-areas: "filters stats logs" "results results results"; gap: 16px; align-items: start; }
        .ht-control-layout::before { content: ""; grid-area: 1 / 1 / 2 / 4; align-self: stretch; background: #fff; border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,.05); pointer-events: none; }
        .ht-control-filters, .ht-control-stats, .ht-control-logs { position: relative; min-width: 0; padding: 16px 0; }
        .ht-control-filters { grid-area: filters; padding-left: 16px; }
        .ht-control-stats { grid-area: stats; }
        .ht-control-logs { grid-area: logs; padding-right: 16px; }
        .ht-control-results { grid-area: results; min-width: 0; }
        .ht-mobile-toolbar, .ht-mobile-done { display: none; }
        .ht-desktop-search { display: block; }
        .ht-filter-body { display: none; }
        .ht-filter-body.ht-open { display: block; margin-top: 12px; }
        @media (max-width: 768px) {
          .ht-control-layout { display: block; }
          .ht-control-layout::before { display: none; }
          .ht-control-filters { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 20; background: #f7f7f7; padding: 0; margin-bottom: 8px; box-shadow: 0 4px 8px rgba(0,0,0,.035); }
          .ht-mobile-toolbar { display: block; min-width: 0; max-width: 100%; } .ht-desktop-summary { display: none !important; }
          .ht-filter-body.ht-open { display: block; background: #fff; border-radius: 16px; padding: 12px; margin-top: 6px; max-height: 40vh; overflow-y: auto; }
          .ht-mobile-done { display: block; }
          .ht-desktop-search { display: none; }
          .ht-control-stats, .ht-control-logs { padding: 0; margin-top: 16px; }
        }
      `}</style>
      <section className="ht-control-filters" aria-label="圖鑑搜尋與篩選">
        {catchQuick}
        <div className="ht-desktop-search" style={{ position: "relative", marginBottom: "12px" }}>
          <input aria-label="搜尋圖鑑" type="search" placeholder={cookingOnly ? "料理／食材" : gardeningOnly ? "花色／收成時間" : "名稱／地點"} value={keyword} onChange={e => setKeyword(e.target.value)} style={{ ...inputStyle, width: "100%", height: "44px", paddingRight: keyword ? "48px" : "12px" }} />
          {keyword && <button type="button" aria-label="清除搜尋" onClick={() => setKeyword("")} style={{ position: "absolute", right: 0, top: 0, width: "44px", height: "44px", borderRadius: "10px", border: 0, background: "#fff", color: "#555", fontSize: "20px", cursor: "pointer" }}>×</button>}
        </div>
        <div className="ht-desktop-summary" style={{ display: "grid", gap: "6px", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <button type="button" aria-controls="catalog-filter-body" aria-expanded={filtersOpen} onClick={() => changeFiltersOpen(!filtersOpen)} style={{ ...miniChipStyle, minHeight: "36px", background: filtersOpen ? "#111" : "#fff", color: filtersOpen ? "#fff" : "#333" }}>篩選 {filterBadgeCount ? "("+filterBadgeCount+")" : ""} {filtersOpen ? "−" : "+"}</button>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: "4px" }}>
                <button type="button" disabled={!backupReady} onClick={openTopBackup} aria-haspopup="dialog" style={{ ...miniChipStyle, padding: "0 8px", fontSize: "12px" }}>備份／換機</button>
                <button type="button" onClick={resetFilters} style={{ ...miniChipStyle, padding: "0 8px", fontSize: "12px" }}>重置篩選</button>
              </div>
            </div>
            <div aria-live="polite" style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
              {activeFilters.length ? filterChips : <span style={{ fontSize: "12px", color: "#666" }}>無額外篩選</span>}
            </div>
          </div>
        <div className="ht-mobile-toolbar" style={{ padding: "3px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", minWidth: 0 }}>
            <div style={{ position: "relative", flex: "1 1 100px", minWidth: 0 }}>
              <input aria-label="搜尋圖鑑" type="search" placeholder={cookingOnly ? "料理／食材" : gardeningOnly ? "花色／收成時間" : "名稱／地點"} value={keyword} onChange={e => setKeyword(e.target.value)} style={{ ...inputStyle, fontSize: "16px", height: "44px", paddingRight: keyword ? "48px" : "12px" }} />
              {keyword && <button type="button" aria-label="清除搜尋" onClick={() => setKeyword("")} style={{ position: "absolute", right: 0, top: 0, width: "44px", height: "44px", borderRadius: "10px", border: 0, background: "#fff", color: "#555", fontSize: "20px", cursor: "pointer" }}>×</button>}
            </div>
            <button type="button" aria-controls="catalog-filter-body" aria-expanded={filtersOpen} onClick={() => changeFiltersOpen(!filtersOpen)} style={{ ...miniChipStyle, height: "44px", flexShrink: 0, background: filtersOpen ? "#111" : "#fff", color: filtersOpen ? "#fff" : "#333" }}>篩選 {filterBadgeCount ? "("+filterBadgeCount+")" : ""} {filtersOpen ? "−" : "+"}</button>
            <a href="#collection-progress" style={{ ...miniChipStyle, height: "44px", display: "inline-flex", alignItems: "center", flexShrink: 0, textDecoration: "none", boxSizing: "border-box", padding: "0 10px" }}>進度</a>
            <a href="#report-feature" style={{ ...miniChipStyle, height: "44px", display: "inline-flex", alignItems: "center", flexShrink: 0, textDecoration: "none", boxSizing: "border-box", padding: "0 8px" }}>回報</a>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "5px", fontSize: "12px", color: "#555" }}>
            <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:4,flex:"1 1 0",minWidth:0}}><span aria-live="polite">{loading ? "載入中…" : dataError ? "讀取失敗" : catchNow && !catchWeather ? "待選天氣" : `${filteredCount}／${categoryCount} 筆`} · </span>{activeFilters.length ? filterChips : <span>無額外篩選</span>}</div>
            <button type="button" disabled={!backupReady} onClick={openTopBackup} aria-haspopup="dialog" style={{ ...miniChipStyle, minHeight: "44px", fontSize: "12px", padding: "0 6px", flexShrink: 0 }}>備份／換機</button>
            {activeFilters.length > 0 && <button type="button" onClick={resetFilters} style={{ border: 0, background: "transparent", color: "#444", fontSize: "12px", padding: "6px 8px", flexShrink: 0, whiteSpace: "nowrap", cursor: "pointer" }}>重置</button>}
          </div>

        </div>
        <div id="catalog-filter-body" className={`ht-filter-body ${filtersOpen ? "ht-open" : ""}`} aria-label="篩選條件">
          {filterControls}
          <button className="ht-mobile-done" type="button" onClick={() => changeFiltersOpen(false)} style={{ ...miniChipStyle, width: "100%", marginTop: "10px" }}>完成</button>
        </div>
      </section>
      <dialog ref={backupDialogRef} aria-labelledby="ht-backup-title" onClose={() => setProgressPanel(panel => panel === "backup-top" ? null : panel)} style={{ boxSizing: "border-box", width: "min(420px, calc(100% - 32px))", maxHeight: "calc(100dvh - 32px)", overflowY: "auto", margin: "auto", padding: "16px", border: "1px solid #ddd", borderRadius: "12px", background: "#fff", color: "#111" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <h2 id="ht-backup-title" style={{ fontSize: "16px", margin: 0 }}>備份／換機</h2>
          <button type="button" onClick={() => backupDialogRef.current?.close()} style={{ ...miniChipStyle, minHeight: "36px" }}>關閉</button>
        </div>
        {progressPanel === "backup-top" && <ProgressBackup roleId={roleId} roleStore={roleStore} ready={backupReady} starRecords={backupStarRecords} masteryRecords={backupMasteryRecords} onImport={onImportBackup} />}
      </dialog>
      <div className="ht-control-results" role="region" aria-label="圖鑑搜尋結果" id="catalog-results">{children}</div>
      <section className="ht-control-stats" aria-label="圖鑑筆數與進度" id="collection-progress" style={{ scrollMarginTop: "140px" }}>
        {statsAndProgress}
      </section>
      <section className="ht-control-logs" aria-label="更新日誌">{updateLogs}</section>
    </div>
  );
}
