"use client";

import { useState } from "react";
import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES, ACHIEVEMENT_KEY, parseAchievementRecords, updateAchievementRecord } from "@/lib/achievements.mjs";
import { panelStyle, miniChipStyle, inputStyle, selectStyle } from "@/styles/bioStyles";

export default function AchievementGallery({ roleStore }) {
  const [initial] = useState(() => {
    try { return { records: parseAchievementRecords(roleStore.getItem(ACHIEVEMENT_KEY)), error: "" }; }
    catch { return { records: {}, error: "成就紀錄讀取異常；原始紀錄未變更。" }; }
  });
  const [records, setRecords] = useState(initial.records);
  const [error, setError] = useState(initial.error);
  const [category, setCategory] = useState("全部");
  const [status, setStatus] = useState("全部");
  const [keyword, setKeyword] = useState("");
  const completed = ACHIEVEMENTS.filter(row => records[row.id] === true).length;
  const pct = completed / ACHIEVEMENTS.length * 100;
  const q = keyword.trim().toLowerCase();
  const visible = ACHIEVEMENTS.filter(row =>
    (category === "全部" || row.category === category) &&
    (status === "全部" || (status === "已達成" ? records[row.id] === true : records[row.id] !== true)) &&
    (!q || [row.name,row.condition,row.title,row.hint,row.category].some(v=>v?.toLowerCase().includes(q)))
  );

  function toggle(id, checked) {
    if (initial.error) return;
    try {
      // Read current scoped data before committing; never overwrite an invalid record.
      const next = updateAchievementRecord(parseAchievementRecords(roleStore.getItem(ACHIEVEMENT_KEY)), id, checked);
      roleStore.setItem(ACHIEVEMENT_KEY, JSON.stringify(next));
      setRecords(next);
      setError("");
    } catch { setError("成就紀錄儲存失敗，原有勾選未變更。請確認瀏覽器儲存空間。"); }
  }

  return (
    <section style={{...panelStyle,padding:"clamp(12px, 3vw, 24px)",minWidth:0}}>
      <style>{`
        .ht-achievement-list { display:grid; gap:8px; }
        .ht-achievement-row { display:grid; grid-template-columns: 42px minmax(0,1fr) minmax(0,0.65fr); align-items:center; gap:10px; padding:12px 8px; border-bottom:1px solid #eee; }
        .ht-achievement-title { font-size:14px; color:#444; overflow-wrap:anywhere; }
        .ht-achievement-filters { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; }
        @media(max-width:600px) {
          .ht-achievement-row { grid-template-columns:38px minmax(0,1fr); gap:4px 8px; padding:10px 2px; }
          .ht-achievement-title { grid-column:2; font-size:12px; }
          .ht-achievement-row label { grid-row:1 / 3; }
        }
      `}</style>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:8,flexWrap:"wrap"}}>
        <h2 style={{fontSize:22,fontWeight:800,margin:"0 0 8px",color:"#111"}}>成就圖鑑</h2>
        <strong aria-live="polite" style={{fontSize:15,fontVariantNumeric:"tabular-nums",color:"#111"}}>{completed}／{ACHIEVEMENTS.length} · {pct.toFixed(1)}%</strong>
      </div>
      <progress value={completed} max={ACHIEVEMENTS.length} aria-label="成就達成進度" style={{width:"100%",height:9,accentColor:"#111",marginBottom:14}} />
      <div className="ht-achievement-filters">
        <input aria-label="搜尋成就" placeholder="搜尋成就、稱號、達成方法" value={keyword} onChange={e=>setKeyword(e.target.value)} style={{...inputStyle,gridColumn:"1 / -1"}} />
        <select aria-label="成就分類" value={category} onChange={e=>setCategory(e.target.value)} style={selectStyle}>
          {["全部",...ACHIEVEMENT_CATEGORIES].map(c=><option key={c} value={c}>{c==="全部"?"全部分類":c}</option>)}
        </select>
        <select aria-label="達成狀態" value={status} onChange={e=>setStatus(e.target.value)} style={selectStyle}>
          {["全部","已達成","未達成"].map(s=><option key={s} value={s}>{s==="全部"?"全部狀態":s}</option>)}
        </select>
      </div>
      {error && <p role="alert" style={{fontSize:13,color:"#a22"}}>{error}</p>}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"12px 0 4px",gap:8,color:"#666",fontSize:13}}>
        <span aria-live="polite">顯示 {visible.length} 筆 · 剩餘 {ACHIEVEMENTS.length-completed} 項</span>
        {(category!=="全部" || status!=="全部" || keyword) && <button type="button" style={miniChipStyle} onClick={()=>{setCategory("全部");setStatus("全部");setKeyword("");}}>清除篩選</button>}
      </div>
      <div className="ht-achievement-list">
        {ACHIEVEMENT_CATEGORIES.map(group => {
          const items=visible.filter(row=>row.category===group);
          if (!items.length) return null;
          const total=ACHIEVEMENTS.filter(row=>row.category===group);
          return <section key={group}>
            <h3 style={{fontSize:16,margin:"18px 0 4px",paddingBottom:6,borderBottom:"1px solid #ccc",color:"#111"}}>{group} <span style={{fontSize:12,fontWeight:400,color:"#666"}}>{total.filter(row=>records[row.id]===true).length}／{total.length}</span></h3>
            {items.map(row=><div key={row.id} className="ht-achievement-row" style={{background:records[row.id]===true?"#f5f5f5":"transparent"}}>
              <label style={{display:"flex",alignItems:"center",justifyContent:"center",width:36,minHeight:44,cursor:initial.error?"default":"pointer"}}>
                <input type="checkbox" aria-label={row.name+" 已達成"} checked={records[row.id]===true} disabled={Boolean(initial.error)} onChange={e=>toggle(row.id,e.target.checked)} style={{width:21,height:21,accentColor:"#111",cursor:"pointer",margin:0}} />
              </label>
              <div style={{minWidth:0,overflowWrap:"anywhere"}}>
                <strong style={{fontSize:15,color:"#111",lineHeight:1.5}}>{row.name}</strong>
                <p style={{fontSize:13,lineHeight:1.6,margin:"3px 0 0",color:"#444"}}>{row.condition}</p>
                {row.hint && <p style={{fontSize:12,lineHeight:1.5,margin:"4px 0 0",color:"#666"}}>提示：{row.hint}</p>}
              </div>
              <div className="ht-achievement-title">稱號：{row.title}</div>
            </div>)}
          </section>;
        })}
        {!visible.length && <p style={{textAlign:"center",color:"#666",padding:"20px 0"}}>查無符合條件的成就</p>}
      </div>
      <p style={{fontSize:12,color:"#666",lineHeight:1.6,margin:"16px 0 0"}}>資料：2026/12/31 遊戲成就整理；隱藏提示參考 <a href="https://guide.ludens.com.tw/heartopia/achievements/" target="_blank" rel="noopener noreferrer" style={{color:"#444"}}>攻略資料站</a>、<a href="https://tidebell.com/zhHant/achievements" target="_blank" rel="noopener noreferrer" style={{color:"#444"}}>Tidebell</a>。勾選紀錄僅儲存在目前角色。</p>
    </section>
  );
}
