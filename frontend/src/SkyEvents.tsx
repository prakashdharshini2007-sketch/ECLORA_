import {useMemo} from "react";
import * as A from "astronomy-engine";
type Ev={date:Date;name:string;note:string;body?:A.Body};
function calculate():Ev[]{
  const now=new Date(),end=new Date(Date.UTC(2028,0,1)),out:Ev[]=[];
  for(let q=A.SearchMoonQuarter(now);q.time.date<end;q=A.NextMoonQuarter(q))
    if(q.quarter%2===0)out.push({date:q.time.date,name:q.quarter?"Full Moon":"New Moon",note:"Phase instant.",body:q.quarter?A.Body.Moon:undefined});
  for(const e of out){const km=A.GeoVector(A.Body.Moon,e.date,true).Length()*149597870.7;if(e.name==="Full Moon"&&km<362000){e.name="Full Moon (supermoon)";e.note=`About ${Math.round(km/1000)*1000} km away. Supermoon here means closer than 362,000 km.`}}
  const planets=[A.Body.Venus,A.Body.Mars,A.Body.Jupiter,A.Body.Saturn,A.Body.Mercury];
  planets.forEach((a,i)=>planets.slice(i+1).forEach(b=>{const sep=(t:number)=>A.AngleBetween(A.GeoVector(a,new Date(t),true),A.GeoVector(b,new Date(t),true));
    for(let t=+now+864e5;t<+end;t+=864e5){const s=sep(t);if(s<2&&s<=sep(t-864e5)&&s<sep(t+864e5))out.push({date:new Date(t),name:`${a} and ${b} conjunction`,note:`About ${s.toFixed(1)}° apart. Hard to see if close to the Sun.`,body:a})}}));
  for(let e=A.SearchGlobalSolarEclipse(now);e.peak.date<end;e=A.NextGlobalSolarEclipse(e.peak))
    out.push({date:e.peak.date,name:`Solar eclipse (${e.kind})`,note:"Visible only from parts of Earth. Use certified eye protection."});
  for(let e=A.SearchLunarEclipse(now);e.peak.date<end;e=A.NextLunarEclipse(e.peak))
    out.push({date:e.peak.date,name:`Lunar eclipse (${e.kind})`,note:"Visible where the Moon is above the horizon.",body:A.Body.Moon});
  for(const b of [A.Body.Mars,A.Body.Jupiter,A.Body.Saturn]){
    for(let t=A.SearchRelativeLongitude(b,0,now);t.date<end;t=A.SearchRelativeLongitude(b,0,new Date(t.date.getTime()+30*864e5)))
      out.push({date:t.date,name:`${b} at opposition`,note:"Opposite the Sun in the sky and well placed for much of the night.",body:b})}
  for(const y of [2026,2027])for(const[m,d,n] of [[0,3,"Quadrantids"],[3,22,"Lyrids"],[7,12,"Perseids"],[9,21,"Orionids"],[11,14,"Geminids"]] as const){
    const date=new Date(Date.UTC(y,m,d,12));if(date>now)out.push({date,name:`${n} meteor shower`,note:"Typical annual peak, approximate to a day or so. Best from dark skies."})}
  return out.sort((a,b)=>+a.date-+b.date);
}
function local(e:Ev){
  let s:any;try{s=JSON.parse(sessionStorage.getItem("eclora-spot")!)}catch{}
  if(!s)return "";const o=new A.Observer(s.lat,s.lng,0);
  if(e.name.startsWith("Solar")){const x=A.SearchLocalSolarEclipse(new Date(+e.date-864e5),o);return Math.abs(+x.peak.time.date-+e.date)<864e5&&x.peak.altitude>0?`At ${s.name}: ${Math.round(x.obscuration*100)}% of the Sun covered.`:`Not visible at ${s.name}.`}
  if(!e.body)return "";const q=A.Equator(e.body,e.date,o,true,true),h=A.Horizon(e.date,o,q.ra,q.dec,"normal").altitude;
  return `At ${s.name} at that moment: ${h>0?`${Math.round(h)}° above the horizon`:"below the horizon"}.`;
}
export default function SkyEvents({year}:{year:string}){
  const all=useMemo(calculate,[]),list=all.filter(e=>!year||String(e.date.getFullYear())===year);
  return <details open><summary>Calculated sky calendar</summary><p><small>Computed in your browser with Astronomy Engine. Times are in your time zone. Meteor peaks are approximate.</small></p>
    {list.map(e=><p key={e.name+e.date.toISOString()}><b>{e.name}</b>, {e.name.includes("meteor")?e.date.toLocaleDateString():e.date.toLocaleString()}<br/><small>{e.note} {local(e)}</small></p>)}{!list.length&&<p>No upcoming calculated events for this year.</p>}</details>;
}
