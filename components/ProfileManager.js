"use client";
import { useState } from "react";

const control = {border:"1px solid #ddd",borderRadius:8,background:"#fff",color:"#333",fontSize:13,padding:"7px 9px",minHeight:36,boxSizing:"border-box"};
export default function ProfileManager({ profiles, activeId, onChange, onError, storageError }) {
  const active=profiles.find(p=>p.id===activeId);
  const [editing,setEditing]=useState(null);
  const [name,setName]=useState("");
  function act(action,id,value) {
    try { onChange(action,id,value);setEditing(null); }
    catch(error){onError(error.message);}
  }
  return <div style={{marginTop:10,display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",fontSize:13}}>
    <label htmlFor="ht-profile-select" style={{fontWeight:600}}>角色</label>
    <select id="ht-profile-select" aria-label="切換角色" style={{...control,maxWidth:"50%"}} value={activeId} disabled={!!storageError}
      onChange={e=>act("switch",e.target.value)}>
      {profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
    <button type="button" style={control} disabled={!!storageError} onClick={()=>{setEditing("add");setName("");}}>新增</button>
    <button type="button" style={control} disabled={!!storageError} onClick={()=>{setEditing("rename");setName(active.name);}}>改名</button>
    <button type="button" style={control} disabled={profiles.length===1||!!storageError} onClick={()=>{
      if(window.confirm("確定刪除「"+active.name+"」？此角色的本機紀錄將被移除，刪除前會自動保留全角色備份。"))act("delete",activeId);
    }}>刪除</button>
    {editing&&<form style={{display:"flex",gap:6,flexWrap:"wrap",width:"100%"}} onSubmit={e=>{
      e.preventDefault();act(editing,editing==="add"?window.crypto.randomUUID():activeId,name);
    }}>
      <input aria-label="角色名稱" autoFocus value={name} maxLength={40} onChange={e=>setName(e.target.value)} required style={{...control,flex:"1 1 120px"}} placeholder="角色名稱"/>
      <button style={control} type="submit">儲存</button>
      <button style={control} type="button" onClick={()=>setEditing(null)}>取消</button>
    </form>}
  </div>;
}
