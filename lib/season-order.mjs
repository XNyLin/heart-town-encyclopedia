export function parseSeasonDate(value) {
  const m=String(value??"").trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return null;
  const [,year,month,day,hour="0",minute="0",second="0"]=m;
  const y=Number(year),mo=Number(month),d=Number(day),h=Number(hour),min=Number(minute),sec=Number(second);
  const t=Date.UTC(y,mo-1,d,h,min,sec),date=new Date(t);
  if(date.getUTCFullYear()!==y||date.getUTCMonth()!==mo-1||date.getUTCDate()!==d||h>23||min>59||sec>59)return null;
  return t-8*60*60*1000;
}
function normalizeSeasonName(value) {
  const name = String(value ?? "").trim();
  return name === "妙喜經營季" ? "妙想經營季" : name;
}

export function validateSeasonRows(rows) {
  if(!Array.isArray(rows)||rows[0]?.map(v=>String(v).replace(/^\uFEFF/,"").trim()).join("|")!=="名稱|種類|開始|結束")throw new Error("Invalid season schema");
  const dates=Object.create(null);
  for(const row of rows.slice(1)){
    const name=normalizeSeasonName(row[0]);
    if(!name||name==="常駐")continue;
    const start=parseSeasonDate(row[2]),end=parseSeasonDate(row[3]);
    if(start===null||end===null||end<start||Object.hasOwn(dates,name))throw new Error("Invalid season dates");
    dates[name]=start;
  }
  if(!Object.keys(dates).length)throw new Error("Empty season schedule");
  return dates;
}
export function sortSeasonNames(names,dates){
  return [...names].sort((a,b)=>{
    if(a==="常駐")return b==="常駐"?0:-1;
    if(b==="常駐")return 1;
    const at=Object.hasOwn(dates,a)?dates[a]:-Infinity,bt=Object.hasOwn(dates,b)?dates[b]:-Infinity;
    return at===bt?a.localeCompare(b,"zh-TW"):bt-at;
  });
}

export function getSeasonOptions(dates, catalogSeasons = [], selected = "") {
  const names = new Set(["常駐", ...Object.keys(dates), ...catalogSeasons, selected]);
  names.delete("全部");
  names.delete("");
  return sortSeasonNames([...names].filter(name => typeof name === "string" && name.trim()), dates);
}

// Schedule timestamps use Taiwan time; end times include the displayed final minute.
export function getActiveSeasonNames(rows, now = new Date()) {
  const time = Number(now);
  const active = new Set();
  for (const row of rows.slice(1)) {
    const name = normalizeSeasonName(row[0]);
    if (!name || name === "常駐") continue;
    const start = parseSeasonDate(row[2]);
    const end = parseSeasonDate(row[3]);
    if (start !== null && end !== null && time >= start && time < end + 60000) active.add(name);
  }
  return active;
}

// Group filtered rows once, preserving their sort order within each season.
export function groupCatalogBySeason(rows, dates) {
  const groups = new Map();
  for (const row of rows) {
    const season = normalizeSeasonName(row._season) || "其他季節";
    if (!groups.has(season)) groups.set(season, []);
    groups.get(season).push(row);
  }
  return sortSeasonNames([...groups.keys()], dates).map(season => ({ season, rows: groups.get(season) }));
}
