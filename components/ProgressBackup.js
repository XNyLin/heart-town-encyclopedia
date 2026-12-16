"use client";

import { useRef, useState } from "react";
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

export default function ProgressBackup({ ready, starRecords, masteryRecords, onImport }) {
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
      if(file.size>2*1024*1024)throw new Error("備份檔案不得超過 2 MB。");
      let parsed;
      try{parsed=JSON.parse(await file.text());}catch{throw new Error("無法讀取 JSON 備份。");}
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

  return <div style={{marginTop:10,borderTop:"1px solid #eee",paddingTop:10}}>
    <button type="button" style={{...button,width:"100%"}} disabled={!ready} onClick={toggle} aria-expanded={open}>圖鑑進度備份／移轉 {open?"−":"+"}</button>
    <p style={{fontSize:12,color:"#666",margin:"7px 0 0",lineHeight:1.5}}>進度僅儲存在目前瀏覽器與網址；換手機、切換網域或清除網站資料前，請先匯出備份。</p>
    {open&&<div style={{display:"grid",gap:9,marginTop:10,fontSize:12}}>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        <button type="button" style={button} disabled={busy} onClick={()=>{try{download(current());setStatus("已開始下載 JSON 備份，請妥善保存。");}catch(error){setStatus(error.message);}}}>匯出 JSON</button>
        <button type="button" style={button} disabled={busy} onClick={()=>input.current?.click()}>匯入 JSON</button>
        <input type="file" ref={input} accept=".json,application/json" onChange={readFile} style={{display:"none"}}/>
        {hasPrevious&&<button type="button" style={button} disabled={busy} onClick={()=>{try{download(validateBackup(JSON.parse(window.localStorage.getItem(BACKUP_KEY))),"heartopia-before-import");setStatus("已開始下載匯入前備份。");}catch(error){setStatus(error.message);}}}>下載匯入前備份</button>}
      </div>
      {incoming&&<div style={{display:"grid",gap:8,padding:10,background:"#f7f7f7",borderRadius:8}}>
        <strong>匯入預覽（尚未寫入）</strong>
        <div>目前：星級 {Object.values(starRecords).filter(value=>value>0).length} 筆｜精通 {Object.keys(masteryRecords).length} 筆</div>
        <div>備份：星級 {count(incoming)} 筆｜精通 {masterCount(incoming)} 筆</div>
        {incoming.exportedAt&&<div>備份時間：{incoming.exportedAt}</div>}
        <label><input type="radio" name="backupMode" checked={mode==="merge"} onChange={()=>{setMode("merge");setConfirm(false);}}/> 合併（保留較高星級及所有精通）</label>
        <label><input type="radio" name="backupMode" checked={mode==="replace"} onChange={()=>{setMode("replace");setConfirm(false);}}/> 覆蓋（以備份取代現有紀錄）</label>
        <label><input type="checkbox" checked={confirm} onChange={event=>setConfirm(event.target.checked)}/> {mode==="replace"?"我了解現有紀錄將被取代":"確認合併備份與目前進度"}</label>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button type="button" disabled={!confirm||busy} style={{...button,opacity:confirm?1:.5}} onClick={apply}>確認匯入</button>
          <button type="button" style={button} onClick={()=>{setIncoming(null);setConfirm(false);setStatus("已取消匯入，原進度未變更。");}}>取消</button>
        </div>
      </div>}
      <span role="status" aria-live="polite">{status}</span>
      <div style={{color:"#777"}}>備份僅含星級及精通紀錄；不包含篩選設定，不會上傳檔案。</div>
    </div>}
  </div>;
}
