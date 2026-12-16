"use client";

import { useEffect, useState } from "react";
import { makeBackup, validateBackup } from "@/lib/progress-backup";
import { SITE_ORIGIN, LEGACY_HOSTS } from "@/lib/site-url";

export default function MigrationPage() {
  const [host, setHost] = useState("");
  const [backup, setBackup] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    setHost(window.location.hostname);
    try {
      const stars = JSON.parse(window.localStorage.getItem("heartTownStarRecords") ?? "{}");
      const mastery = JSON.parse(window.localStorage.getItem("heartTownMasteryRecords") ?? "{}");
      setBackup(validateBackup(makeBackup(stars, mastery)));
    } catch (e) {
      setError(e.message || "無法讀取原本的進度。");
    }
  }, []);

  function exportFile() {
    if (!backup) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "heartopia-progress-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setStatus("已開始下載備份，請保存檔案，再前往新站匯入。");
  }

  return <main style={{maxWidth:680,margin:"40px auto",padding:"0 20px",fontFamily:"system-ui,sans-serif",color:"#263d34",lineHeight:1.65}}>
    <h1>舊網址進度備份／移轉</h1>
    <p>正式網站已改為 <a href={SITE_ORIGIN}>{SITE_ORIGIN}</a>。圖鑑紀錄儲存在原本的瀏覽器與網域，無法自動移轉。</p>
    <p>請使用曾記錄進度的瀏覽器開啟對應舊網址，下載 JSON，再前往新網站的「圖鑑進度備份／移轉」匯入。</p>
    <p>目前網域：<strong>{host || "讀取中"}</strong></p>
    {host && !LEGACY_HOSTS.includes(host) && <p>此頁不是舊網域；請使用下方對應的備份入口。</p>}
    {error && <p role="alert">{error} 原始資料未更動，請勿清除網站資料。</p>}
    {backup && <p>星級紀錄 {Object.values(backup.starRecords).filter(v=>v>0).length} 筆｜精通 {Object.keys(backup.masteryRecords).length} 筆</p>}
    <button type="button" disabled={!backup || !LEGACY_HOSTS.includes(host)} onClick={exportFile} style={{padding:"12px 20px",border:"1px solid #ccc",borderRadius:8,background:"#fff",fontSize:16}}>匯出 JSON</button>
    <p role="status">{status}</p>
    <p>舊網域備份入口：</p>
    <ul>{LEGACY_HOSTS.map(name=><li key={name}><a href={"https://"+name+"/migration"}>{name}</a></li>)}</ul>
    <p><a href={SITE_ORIGIN}>前往新網站匯入進度</a></p>
    <p style={{color:"#777",fontSize:13}}>本頁只讀取及匯出資料，不會修改或清除原本進度。© X.Ny</p>
  </main>;
}
