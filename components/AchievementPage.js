"use client";
import {useEffect,useState} from "react";
import AchievementGallery from "@/components/AchievementGallery";
import ProfileManager from "@/components/ProfileManager";
import {readProfiles,roleStorage,changeRole} from "@/lib/profiles.mjs";
import {chipStyle} from "@/styles/bioStyles";

export default function AchievementPage({initialCatalog}) {
  const [root,setRoot]=useState(null);
  const [error,setError]=useState("");
  const [storageError,setStorageError]=useState("");
  useEffect(()=>{
    try {setRoot(readProfiles(window.localStorage));}
    catch {setStorageError("無法安全讀取本機角色資料；原始紀錄未變更。");}
  },[]);
  function manage(action,id,name) {
    const next=changeRole(window.localStorage,action,id,name);
    setRoot(next);setError("");setStorageError("");
  }
  let store=null;
  if(root) {
    const scoped=roleStorage(window.localStorage,root.activeId);
    store={getItem:k=>scoped.getItem(k), setItem(k,v){try{scoped.setItem(k,v);}catch(err){setStorageError("本機儲存失敗，請先備份目前進度。");throw err;}},removeItem:k=>scoped.removeItem(k)};
  }
  return <main style={{minHeight:"100vh",background:"#f7f7f7",padding:"20px 12px",fontFamily:"sans-serif"}}>
    <div style={{maxWidth:1000,margin:"auto"}}>
      <header style={{marginBottom:16}}>
        <h1 style={{fontSize:28,margin:"0 0 8px",color:"#111"}}>心動小鎮成就圖鑑</h1>
        <p style={{color:"#666",fontSize:15,lineHeight:1.6}}>成就解鎖條件查詢及個人達成進度紀錄。</p>
        <nav style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:12}}>
          <a href="/" style={chipStyle}>返回圖鑑</a><a href="/catalog" style={chipStyle}>分類索引</a><a href="/guide#achievements" style={chipStyle}>使用教學</a>
        </nav>
        {root ? <ProfileManager profiles={root.profiles} activeId={root.activeId} onChange={manage} onError={setError} storageError={storageError}/> : <p role="status">{storageError||"正在讀取本機角色資料…"}</p>}
        {root&&(error||storageError)&&<p role="alert" style={{color:"#a22"}}>{storageError||error}</p>}
      </header>
      <AchievementGallery key={root?.activeId||"public"} roleStore={store} initialCatalog={initialCatalog}/>
    </div>
  </main>;
}
