import {ReactNode,useEffect,useState} from "react";
export const API=import.meta.env.VITE_API_URL||"http://localhost:8000";
export function Remote({path,children}:{path:string;children:(d:any,at:string)=>ReactNode}){
  const[res,setRes]=useState<any>(null),[err,setErr]=useState(""),[tries,setTries]=useState(0);
  useEffect(()=>{let on=true;setRes(null);setErr("");fetch(API+path,{signal:AbortSignal.timeout(15000)}).then(async r=>{const d=await r.json();if(!r.ok)throw d.error;on&&setRes(d)}).catch(e=>on&&setErr(typeof e==="string"?e:"Couldn’t reach the server."));return()=>{on=false}},[path,tries]);
  if(err)return <p role="alert">{err} <button onClick={()=>setTries(tries+1)}>Try again</button></p>;
  return res?<>{res.stale&&<p><small>The source is unreachable. Showing the last copy received.</small></p>}{children(res.data,new Date(res.fetched_at).toLocaleString())}</>:<p>Loading…</p>;
}
const Out=({href,children}:{href:string;children:ReactNode})=><a href={href} target="_blank" rel="noreferrer">{children}</a>;
export const Headlines=()=><><h3>Latest headlines</h3><Remote path="/api/news/">{(d,at)=><><p><small>From Spaceflight News API, fetched {at}. Each link opens the publisher.</small></p>{d.map((a:any)=><p key={a.url}><Out href={a.url}>{a.title}</Out><br/><small>{a.news_site}, {a.published_at.slice(0,10)}</small></p>)}</>}</Remote><h3>Curated articles</h3></>;
export const Objects=()=><><details><summary>Near-Earth objects today (NASA NeoWs)</summary><Remote path="/api/neo/">{d=>d.map((o:any)=><p key={o.name}><Out href={o.url}>{o.name}</Out>: up to {o.metres} m, passes at {o.km.toLocaleString()} km{o.hazardous&&", classed as potentially hazardous"}</p>)}</Remote></details>
  <details><summary>Comets reaching perihelion in 2027 (JPL)</summary><p><small>Orbit predictions. Perihelion does not mean the comet will be visible.</small></p><Remote path="/api/comets/">{d=>d.length?d.map((c:any)=><p key={c.full_name}>{c.full_name}: {c.tp_cal.slice(0,10)}, {Number(c.q).toFixed(2)} au from the Sun</p>):<p>No matching comets listed.</p>}</Remote></details></>;
