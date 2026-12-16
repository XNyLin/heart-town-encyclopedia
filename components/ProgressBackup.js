"use client";

import { useEffect, useRef, useState } from "react";
import { BACKUP_KEY, makeBackup, validateBackup, mergeBackup, storeImportedBackup } from "@/lib/progress-backup";

const button = { border:"1px solid #ddd", borderRadius:8, padding:"8px 11px", background:"#fff", color:"#333", fontSize:13, cursor:"pointer" };
const count = data => Object.values(data.starRecords).filter(value=>value>0).length;
const masterCount = data => Object.keys(data.masteryRecords).length;

function download(data, prefix="heartopia-progress") {
  const blob = new Blob([JSON.stringify(data,null,2)], { type:"application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = prefix+"-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export default function ProgressBackup({ ready, starRecords, masteryRecords, onImport, compact = false, openRequest = 0 }) {
  const input = useRef(null);
  const selection = useRef(0);
  const [open,setOpen] = useState(false);
  const [incoming,setIncoming] = useState(null);
  const [mode,setMode] = useState("merge");
  const [confirm,setConfirm] = useState(false);
  const [status,setStatus] = useState("");
  const [busy,setBusy] = useState(false);
  const [hasPrevious,setHasPrevious] = useState(false);
  const current = () => validateBackup(makeBackup(starRecords,masteryRecords));

  const handledRequest = useRef(0);
  useEffect(() => {
    if (!ready || !openRequest || handledRequest.current === openRequest) return;
    handledRequest.current = openRequest;
    if (!open) {
      try { setHasPrevious(!!window.localStorage.getItem(BACKUP_KEY)); } catch { setHasPrevious(false); }
      setStatus("");
      setOpen(true);
    }
    const frame = requestAnimationFrame(() => document.getElementById("progress-backup")?.scrollIntoView({block:"start",behavior:"auto"}));
    return () => cancelAnimationFrame(frame);
  }, [openRequest, ready]);

  function toggle() {
    if(open){selection.current++;setIncoming(null);setConfirm(false);setBusy(false);}
    else {try{setHasPrevious(!!window.localStorage.getItem(BACKUP_KEY));}catch{setHasPrevious(false);}}
    setStatus("");setOpen(!open);
  }

  async function readFile(event) {
    const file=event.target.files?.[0];
    event.target.value="";
    if(!file)return;
    const id=++selection.current;
    setIncoming(null);setConfirm(false);setMode("merge");setStatus("");setBusy(true);
    try{
      if(file.size>2*1024*1024)throw new Error("備份上限 2 MB。");
      let parsed;
      try{parsed=JSON.parse(await file.text());}catch{throw new Error("JSON 讀取失敗。");}
      const data=validateBackup(parsed);
      if(selection.current===id)setIncoming(data);
    }catch(error){if(selection.current===id)setStatus(error.message);}
    finally{if(selection.current===id)setBusy(false);}
  }

  function apply(){
    if(!incoming||!ready||busy||!confirm)return;
    setBusy(true);setStatus("");
    try{
      const before=current();
      const next=validateBackup(mode==="merge"?mergeBackup(before,incoming):incoming);
      storeImportedBackup(window.localStorage,before,next);
      onImport(next);
      setHasPrevious(true);setIncoming(null);setConfirm(false);
      setStatus("匯入完成：星級紀錄 "+count(next)+" 筆，精通 "+masterCount(next)+" 筆。");
    }catch(error){try{setHasPrevious(!!window.localStorage.getItem(BACKUP_KEY));}catch{}setStatus(error.message);}
    finally{setBusy(false);}
  }

  return <div id="progress-backup" style={{marginTop:4,borderTop:compact?"none":"1px solid #eee",paddingTop:compact?0:10,scrollMarginTop:12}}>
    <button type="button" style={{...button,padding:compact?"5px 10px":"8px 11px",width:compact?"auto":"100%"}} disabled={!ready} onClick={toggle} aria-controls="progress-backup-body" aria-expanded={open}>備份／移轉 {open?"−":"+"}</button>
    {open && <p style={{fontSize:12,color:"#666",margin:"7px 0 0",lineHeight:1.5}}>進度僅存於此瀏覽器與網址；換裝置、換網址或清除資料前請備份。</p>}
    {open&&<div id="progress-backup-body" style={{display:"grid",gap:9,marginTop:10,fontSize:12}}>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        <button type="button" style={button} disabled={busy} onClick={()=>{try{download(current());setStatus("已開始下載備份。");}catch(error){setStatus(error.message);}}}>匯出 JSON</button>
        <button type="button" style={button} disabled={busy} onClick={()=>input.current?.click()}>匯入 JSON</button>
        <input type="file" ref={input} accept=".json,application/json" onChange={readFile} style={{display:"none"}}/>
        {hasPrevious&&<button type="button" style={button} disabled={busy} onClick={()=>{try{download(validateBackup(JSON.parse(window.localStorage.getItem(BACKUP_KEY))),"heartopia-before-import");setStatus("已開始下載。");}catch(error){setStatus(error.message);}}}>下載匯入前備份</button>}
      </div>
      {incoming&&<div style={{display:"grid",gap:8,padding:10,background:"#f7f7f7",borderRadius:8}}>
        <strong>匯入預覽</strong>
        <div>目前：星級 {Object.values(starRecords).filter(value=>value>0).length} 筆｜精通 {Object.keys(masteryRecords).length} 筆</div>
        <div>備份：星級 {count(incoming)} 筆｜精通 {masterCount(incoming)} 筆</div>
        {incoming.exportedAt&&<div>備份時間：{incoming.exportedAt}</div>}
        <label><input type="radio" name="backupMode" checked={mode==="merge"} onChange={()=>{setMode("merge");setConfirm(false);}}/> 合併（較高星級、全部精通）</label>
        <label><input type="radio" name="backupMode" checked={mode==="replace"} onChange={()=>{setMode("replace");setConfirm(false);}}/> 覆蓋（取代現有紀錄）</label>
        <label><input type="checkbox" checked={confirm} onChange={event=>setConfirm(event.target.checked)}/> {mode==="replace"?"確認取代現有紀錄":"確認合併"}</label>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button type="button" disabled={!confirm||busy} style={{...button,opacity:confirm?1:.5}} onClick={apply}>確認匯入</button>
          <button type="button" style={button} onClick={()=>{setIncoming(null);setConfirm(false);setStatus("已取消，進度不變。");}}>取消</button>
        </div>
      </div>}
      <span role="status" aria-live="polite">{status}</span>
      <details><summary style={{cursor:"pointer"}}>舊站進度移轉</summary><p>用原瀏覽器匯出舊站 JSON，再於本站匯入。</p><div style={{display:"flex",flexWrap:"wrap",gap:8}}><a href="https://xny-heartopia.vercel.app/migration">xny-heartopia 舊站</a><a href="https://heart-town-encyclopedia.vercel.app/migration">heart-town-encyclopedia 舊站</a></div></details>
      <div style={{color:"#595959"}}>僅備份星級與精通，不含篩選；不上傳。</div>
    </div>}
  </div>;
}
