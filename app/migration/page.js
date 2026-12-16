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
      setError(e.message || "進度讀取失敗。");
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
    setStatus("已開始下載，請至新站匯入。");
  }

  return <main style={{maxWidth:680,margin:"40px auto",padding:"0 20px",fontFamily:"system-ui,sans-serif",color:"#263d34",lineHeight:1.65}}>
    <h1>舊站進度移轉</h1>
    <p>正式站：<a href={SITE_ORIGIN}>{SITE_ORIGIN}</a>。進度不會自動移轉。</p>
    <p>使用原瀏覽器下載舊站 JSON，至新站匯入。</p>
    <p>目前網域：<strong>{host || "讀取中"}</strong></p>
    {host && !LEGACY_HOSTS.includes(host) && <p>非舊站，請選下方入口。</p>}
    {error && <p role="alert">{error} 原紀錄未變，請勿清除資料。</p>}
    {backup && <p>星級紀錄 {Object.values(backup.starRecords).filter(v=>v>0).length} 筆｜精通 {Object.keys(backup.masteryRecords).length} 筆</p>}
    <button type="button" disabled={!backup || !LEGACY_HOSTS.includes(host)} onClick={exportFile} style={{padding:"12px 20px",border:"1px solid #ccc",borderRadius:8,background:"#fff",fontSize:16}}>匯出 JSON</button>
    <p role="status">{status}</p>
    <p>舊站備份：</p>
    <ul>{LEGACY_HOSTS.map(name=><li key={name}><a href={"https://"+name+"/migration"}>{name}</a></li>)}</ul>
    <p><a href={SITE_ORIGIN}>至新站匯入</a></p>
    <p style={{color:"#777",fontSize:13}}>僅匯出，不修改原紀錄。© X.Ny</p>
  </main>;
}
