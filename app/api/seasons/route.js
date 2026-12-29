import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import Papa from "papaparse";
import { validateSeasonRows } from "@/lib/season-order.mjs";
import snapshot from "@/public/season-snapshot.json";
const URL="https://docs.google.com/spreadsheets/d/1dCQmBErMhSXriigbgKQma1dQ2q7qNAo2AUTWiFv_AsQ/export?format=csv&gid=1879464009";
const readSeasons=unstable_cache(async()=>{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
    const res=await fetch(URL,{cache:"no-store",signal:controller.signal});
    if(!res.ok)throw new Error("Season HTTP "+res.status);
    const parsed=Papa.parse(await res.text(),{skipEmptyLines:"greedy"});
    if(parsed.errors.length)throw new Error("Invalid season CSV");
    validateSeasonRows(parsed.data);
    return {rows:parsed.data};
  }finally{clearTimeout(timer);}
},["heartopia-season-schedule-v1"],{revalidate:300});
export async function GET(){
  headers();
  try{return Response.json({...await readSeasons(), source:"current"},{headers:{"Cache-Control":"no-store"}});}
  catch(error){console.warn("Season refresh unavailable:",error.message);return Response.json({...snapshot, source:"snapshot"},{headers:{"Cache-Control":"no-store"}});}
}
