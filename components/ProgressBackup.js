"use client";
import { useEffect, useRef, useState } from "react";
import { BACKUP_KEY, makeBackup, validateBackup } from "@/lib/progress-backup";
import { BEFORE_IMPORT_KEY, readProfiles, exportProfiles, validateProfileBackup, importProfiles } from "@/lib/profiles.mjs";
import { HOBBY_FILTER_STORAGE_KEY, storedHobbyLevels } from "@/lib/hobby-level.mjs";
import { formatBackupPreviewTime } from "@/lib/backup-preview-time.mjs";

const button = {border:"1px solid #ddd",borderRadius:8,padding:"8px 11px",background:"#fff",color:"#333",fontSize:13,cursor:"pointer"};
const count = data=>Object.values(data.starRecords).filter(v=>v>0).length;
const masterCount = data=>Object.keys(data.masteryRecords).length;
const hobbyLabels = {fishLevel:"釣魚",bugLevel:"捕蟲",birdLevel:"觀鳥",shellLevel:"海洋清潔",cookingLevel:"烹飪",gardeningLevel:"園藝"};
function hobbySummary(settings) {
  const levels = storedHobbyLevels(settings[HOBBY_FILTER_STORAGE_KEY]);
  return Object.entries(levels).map(([key,value])=>hobbyLabels[key]+" Lv."+value).join("、") || "無愛好等級資料（不覆蓋目前等級）";
}
function download(data,prefix="heartopia-progress") {
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;link.download=prefix+"-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export default function ProgressBackup({ready,roleId,roleStore,starRecords,masteryRecords,onImport}) {
  const input=useRef(null), selection=useRef(0);
  const [scope,setScope]=useState("single");
  const [incoming,setIncoming]=useState(null),[mode,setMode]=useState("merge"),[confirm,setConfirm]=useState(false);
  const [status,setStatus]=useState(""),[busy,setBusy]=useState(false),[hasPrevious,setHasPrevious]=useState(false);
  useEffect(()=>{
    try{setHasPrevious(!!window.localStorage.getItem(BEFORE_IMPORT_KEY)||!!roleStore.getItem(BACKUP_KEY));}catch{}
    return()=>{selection.current++;};
  },[]);
  function current() {
    const root=readProfiles(window.localStorage);
    // Export the visible progress, including changes not yet flushed to storage.
    const role=root.profiles.find(p=>p.id===roleId);
    if(!role)throw new Error("找不到目前角色。");
    role.values.heartTownStarRecords=JSON.stringify(starRecords);
    role.values.heartTownMasteryRecords=JSON.stringify(masteryRecords);
    return exportProfiles(root,scope,roleId);
  }
  async function readFile(event) {
    const file=event.target.files?.[0];event.target.value="";
    if(!file)return;
    const id=++selection.current;
    setIncoming(null);setConfirm(false);setMode("merge");setStatus("");setBusy(true);
    try {
      if(file.size>10*1024*1024)throw new Error("備份上限 10 MB。");
      let parsed;
      try{parsed=JSON.parse(await file.text());}catch{throw new Error("JSON 讀取失敗。");}
      const data=validateProfileBackup(parsed);
      if(selection.current===id)setIncoming(data);
    }catch(error){if(selection.current===id)setStatus(error.message);}
    finally{if(selection.current===id)setBusy(false);}
  }
  function apply() {
    if(!incoming||!ready||busy||!confirm)return;
    setBusy(true);setStatus("");
    try {
      const next=importProfiles(window.localStorage,incoming,mode,roleId);
      onImport(next);
    } catch(error) { setStatus(error.message);setBusy(false);try{setHasPrevious(!!window.localStorage.getItem(BEFORE_IMPORT_KEY));}catch{} }
  }
  const all=incoming?.scope==="all";
  return <div style={{marginTop:10,minWidth:0,overflowWrap:"anywhere"}}>
    <p style={{fontSize:12,color:"#666",margin:"7px 0 0",lineHeight:1.5}}>角色與進度僅儲存在目前瀏覽器；換裝置、換網址或清除資料前請備份。</p>
    <div style={{display:"grid",gap:9,marginTop:10,fontSize:12}}>
      <div role="group" aria-label="備份範圍" style={{display:"flex",gap:12,flexWrap:"wrap"}}>
        <label><input type="radio" name="backupScope" checked={scope==="single"} onChange={()=>setScope("single")}/> 單角色（目前角色）</label>
        <label><input type="radio" name="backupScope" checked={scope==="all"} onChange={()=>setScope("all")}/> 全部角色</label>
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        <button type="button" style={button} disabled={!ready||busy} onClick={()=>{try{download(current(),scope==="all"?"heartopia-all-roles":"heartopia-single-role");setStatus("已開始下載備份。");}catch(error){setStatus(error.message);}}}>匯出 JSON</button>
        <button type="button" style={button} disabled={!ready||busy} onClick={()=>input.current?.click()}>匯入 JSON</button>
        <input type="file" ref={input} accept=".json,application/json" onChange={readFile} style={{display:"none"}}/>
        {hasPrevious&&<button type="button" style={button} disabled={busy} onClick={()=>{try{
          const previous=window.localStorage.getItem(BEFORE_IMPORT_KEY);
          if(previous){const data=JSON.parse(previous);validateProfileBackup(data);download(data,"heartopia-before-import");}
          else download(validateBackup(JSON.parse(roleStore.getItem(BACKUP_KEY))),"heartopia-before-import");
          setStatus("已開始下載。");
        }catch(error){setStatus(error.message);}}}>下載操作前備份</button>}
      </div>
      {incoming&&<div style={{display:"grid",gap:8,padding:10,background:"#f7f7f7",borderRadius:8}}>
        <strong>匯入預覽：{all?"全部角色":incoming.scope==="legacy"?"舊版備份 → 目前角色":"單角色 → 目前角色"}</strong>
        <div>目前角色：星級 {count(makeBackup(starRecords,masteryRecords))} 筆｜精通 {Object.keys(masteryRecords).length} 筆</div>
        {incoming.profiles.map(p=><div key={p.id}>{p.name}：星級 {count(p.progress)} 筆｜精通 {masterCount(p.progress)} 筆<br/><span style={{color:"#595959"}}>{hobbySummary(p.settings)}</span></div>)}
        {incoming.exportedAt&&<div>備份時間（裝置本地時間）：{formatBackupPreviewTime(incoming.exportedAt) || "無法辨識"}</div>}
        <label><input type="radio" name="backupMode" checked={mode==="merge"} onChange={()=>{setMode("merge");setConfirm(false);}}/> 合併（較高星級、全部精通；匯入愛好等級，保留其他現有設定）</label>
        <label><input type="radio" name="backupMode" checked={mode==="replace"} onChange={()=>{setMode("replace");setConfirm(false);}}/> 覆蓋（{all?"替換所有角色與設定":"替換目前角色紀錄"}）</label>
        <label><input type="checkbox" checked={confirm} onChange={event=>setConfirm(event.target.checked)}/> {mode==="replace"?(all?"確認取代全部角色":"確認取代目前角色紀錄"):"確認合併"}</label>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button type="button" disabled={!ready||!confirm||busy} style={{...button,opacity:confirm?1:.5}} onClick={apply}>確認匯入</button>
          <button type="button" style={button} onClick={()=>{setIncoming(null);setConfirm(false);setStatus("已取消，進度不變。");}}>取消</button>
        </div>
      </div>}
      <span role="status" aria-live="polite">{status}</span>
      <details><summary style={{cursor:"pointer"}}>舊站進度移轉</summary><p>用原瀏覽器匯出舊站 JSON，再於本站選擇角色匯入。</p><div style={{display:"flex",flexWrap:"wrap",gap:8}}><a href="https://xny-heartopia.vercel.app/migration">xny-heartopia 舊站</a><a href="https://heart-town-encyclopedia.vercel.app/migration">heart-town-encyclopedia 舊站</a></div></details>
      <div style={{color:"#595959"}}>備份包含星級、精通、愛好等級與本機篩選設定，不會上傳。</div>
    </div>
  </div>;
}
