"use client";

import { useEffect, useRef, useState } from "react";
import { SITE_ORIGIN } from "@/lib/site-url";

const COLORS = ["#6b9d9f","#c3a264","#7f9b79","#a48bb3","#c28570","#89a36a"];
const buttonStyle = { border:"1px solid #ddd", borderRadius:8, background:"#fff", color:"#333", padding:"8px 11px", fontSize:13, fontWeight:600, cursor:"pointer" };

function drawCard(snapshot) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  function rounded(x,y,w,h,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x,y,w,h,r) : ctx.rect(x,y,w,h);
    ctx.fill();
  }
  function text(value,x,y,size,color="#263d34",weight=400) {
    ctx.fillStyle=color;
    ctx.font=weight+" "+size+"px -apple-system, BlinkMacSystemFont, 'Noto Sans TC', 'PingFang TC', sans-serif";
    ctx.fillText(String(value),x,y);
  }
  ctx.fillStyle="#eaf0e4";ctx.fillRect(0,0,1080,1350);
  rounded(54,54,972,1242,36,"#fff");
  text("HEARTOPIA  /  COLLECTION",108,147,26,"#60796a",700);
  text("我的心動小鎮圖鑑",108,222,56,"#263d34",700);
  text("常駐圖鑑星級完成度",108,280,29,"#60796a");
  text(snapshot.percent+"%",108,420,112,"#263d34",700);
  text(snapshot.owned+" / "+snapshot.total+" 星",112,474,30,"#60796a");
  rounded(108,510,864,20,10,"#e5eae3");
  if(snapshot.percent>0) rounded(108,510,864*Math.min(100,snapshot.percent)/100,20,10,"#648c79");
  snapshot.rows.forEach((row,i)=>{
    const y=590+i*98;
    text(row.label,108,y,32,"#263d34",700);
    ctx.textAlign="right";
    text(row.percent+"%  ·  "+row.owned+"/"+row.total,972,y,28,"#52675b");
    ctx.textAlign="left";
    rounded(108,y+16,864,12,6,"#e5eae3");
    if(row.percent>0) rounded(108,y+16,864*Math.min(100,row.percent)/100,12,6,COLORS[i]);
  });
  ctx.fillStyle="#dbe4da";ctx.fillRect(108,1160,864,2);
  text("心動小鎮｜生物圖鑑",108,1209,30,"#263d34",700);
  text(new URL(snapshot.url).hostname,108,1250,23,"#60796a");
  ctx.textAlign="right";
  text("© X.Ny",972,1250,23,"#60796a",600);
  ctx.textAlign="left";
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("PNG generation failed")),"image/png"));
}

export default function ProgressShare({ ready, percent, owned, total, rows }) {
  const [snapshot,setSnapshot]=useState(null);
  const [blob,setBlob]=useState(null);
  const [imageUrl,setImageUrl]=useState("");
  const [status,setStatus]=useState("");
  const [manual,setManual]=useState(false);
  const [busy,setBusy]=useState(false);
  const generation=useRef(0);
  const previewRef=useRef(null);

  useEffect(()=>{
    if(!blob) { setImageUrl(""); return; }
    const url=URL.createObjectURL(blob);
    setImageUrl(url);
    return ()=>URL.revokeObjectURL(url);
  },[blob]);

  function open(){
    const data={percent,owned,total,rows:rows.map(row=>({...row})),url:SITE_ORIGIN+"/"};
    const id=++generation.current;
    setSnapshot(data);setBlob(null);setStatus("");setManual(false);setBusy(false);
    drawCard(data).then(value=>{if(generation.current===id)setBlob(value);}).catch(()=>{if(generation.current===id)setStatus("圖片產生失敗，仍可分享文字。");});
  }
  function close(){generation.current++;setSnapshot(null);setBlob(null);setStatus("");setManual(false);}
  const shareText=snapshot ? "我的心動小鎮常駐圖鑑完成度 "+snapshot.percent+"%（"+snapshot.owned+"/"+snapshot.total+" 星）\n"+snapshot.rows.map(row=>row.label+" "+row.percent+"%").join("｜")+"\n"+snapshot.url : "";

  async function shareWords(copyOnly=false){
    if(!snapshot||busy)return;
    setBusy(true);setStatus("");setManual(false);
    try{
      if(!copyOnly && typeof navigator.share==="function"){
        try{await navigator.share({title:"我的心動小鎮圖鑑完成度",text:shareText});return;}
        catch(error){if(error?.name==="AbortError")return;}
      }
      if(navigator.clipboard?.writeText){
        try{await navigator.clipboard.writeText(shareText);setStatus("進度文字已複製");return;}catch{}
      }
      setManual(true);setStatus("請手動複製下方文字");
    }finally{setBusy(false);}
  }
  function saveImage(){
    if(!imageUrl)return;
    const link=document.createElement("a");link.href=imageUrl;link.download="heartopia-collection.png";document.body.appendChild(link);link.click();link.remove();
    setStatus("已開啟圖片儲存；若瀏覽器未下載，可長按預覽圖片儲存。");
  }
  async function shareImage(){
    if(!blob||busy)return;
    const file=new File([blob],"heartopia-collection.png",{type:"image/png"});
    const data={files:[file],title:"我的心動小鎮圖鑑完成度"};
    if(typeof navigator.share!=="function" || typeof navigator.canShare!=="function" || !navigator.canShare(data)){saveImage();return;}
    setBusy(true);setStatus("");
    try{await navigator.share(data);}
    catch(error){if(error?.name!=="AbortError")saveImage();}
    finally{setBusy(false);}
  }
  return <div style={{marginTop:12,borderTop:"1px solid #eee",paddingTop:10}}>
    <button type="button" style={{...buttonStyle,width:"100%",opacity:ready?1:.55}} disabled={!ready} onClick={snapshot?close:open} aria-expanded={!!snapshot}>
      {snapshot?"關閉進度分享":"分享我的進度"}
    </button>
    {snapshot&&<div ref={previewRef} style={{display:"grid",gap:9,marginTop:10}}>
      <div style={{fontSize:12,color:"#666"}}>預覽即將公開的總完成度與六類星級統計。不會上傳個別紀錄。</div>
      {imageUrl?<img src={imageUrl} alt="我的心動小鎮圖鑑完成度圖片卡" style={{width:"100%",maxWidth:360,borderRadius:10,justifySelf:"center"}}/>:<div style={{fontSize:12,color:"#777"}}>圖片預覽準備中；也可直接分享文字。</div>}
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        <button type="button" disabled={busy} style={buttonStyle} onClick={()=>shareWords(false)}>分享文字</button>
        <button type="button" disabled={busy} style={buttonStyle} onClick={()=>shareWords(true)}>複製文字</button>
        <button type="button" disabled={!imageUrl||busy} style={buttonStyle} onClick={shareImage}>分享圖片</button>
        <button type="button" disabled={!imageUrl||busy} style={buttonStyle} onClick={saveImage}>儲存圖片</button>
      </div>
      <span role="status" aria-live="polite" style={{fontSize:12,color:"#555"}}>{status}</span>
      {manual&&<textarea readOnly aria-label="可複製的進度文字" value={shareText} onFocus={event=>event.target.select()} rows={5} style={{width:"100%",boxSizing:"border-box",fontSize:12}}/>}
    </div>}
  </div>;
}
