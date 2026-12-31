import { CHANGELOG } from "@/lib/changelog";

export const metadata = { title: "更新日誌｜心動小鎮圖鑑", description: "心動小鎮圖鑑的版本更新紀錄。" };

// Source entries are newest first. Keep the latest version for each date,
// but show that day's changes in release order without modifying the history.
const dailyChangelog = Array.from(CHANGELOG.reduce((days, entry) => {
  const day = days.get(entry.date);
  if (day) {
    day.items = [...entry.items, ...day.items];
  } else {
    days.set(entry.date, { ...entry, items: [...entry.items] });
  }
  return days;
}, new Map()).values());

export default function ChangelogPage() {
  return (
    <main style={{minHeight:"100vh",padding:"clamp(16px, 4vw, 32px)",background:"#f7f7f7",color:"#111",fontFamily:"system-ui, sans-serif"}}>
      <div style={{maxWidth:800,margin:"0 auto"}}>
        <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:20}}>
          <h1 style={{fontSize:"clamp(24px, 4vw, 32px)",margin:0}}>更新日誌</h1>
          <a href="/" style={{color:"#333",fontSize:14,fontWeight:600,textUnderlineOffset:3}}>返回圖鑑</a>
        </header>
        {dailyChangelog.map(entry => (
          <section key={entry.date} style={{background:"#fff",border:"1px solid #e5e5e5",borderRadius:10,padding:"16px 20px",marginBottom:10}}>
            <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
              <h2 style={{fontSize:18,margin:0}}>{entry.version}</h2>
              <time dateTime={entry.date} style={{fontSize:13,color:"#666"}}>{entry.date}</time>
            </div>
            <ul style={{fontSize:14,lineHeight:1.7,paddingLeft:22,margin:"8px 0 0"}}>
              {entry.items.map((item,index)=><li key={index}>{item}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
