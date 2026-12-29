import {useState} from "react";
import {useLocation,useNavigate} from "react-router-dom";
import type {Entry} from "./App";
import Portrait from "./Portrait";
import {Remote,Objects} from "./Live";
const LABEL:Record<string,string>={fact:"Established",research:"Active research",hypothesis:"Hypothesis",speculative:"Speculative",astronaut:"Astronauts",agency:"Space agencies",satellite:"Satellites",mission:"Missions",discovery:"Discoveries",achievement:"Achievements",object:"Space objects"};
function Article({e}:{e:Entry}){
  return <Remote path={`/api/article/${e.id}/`}>{d=><>
    {e.kind==="astronaut"?<Portrait name={e.name}/>:d.image&&<figure><img src={d.image} alt={`Lead image of the Wikipedia article ${d.title}`}/><figcaption><a href={"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(d.image_file)} target="_blank" rel="noreferrer">Image credit and licence</a></figcaption></figure>}
    {d.text.split("\n").filter(Boolean).map((t:string,i:number)=>{const h=t.match(/^=+ (.*?) =+$/);return h?<h4 key={i}>{h[1]}</h4>:<p key={i}>{t}</p>})}
    <p><small>Text from <a href={"https://en.wikipedia.org/wiki/"+encodeURIComponent(d.title)} target="_blank" rel="noreferrer">Wikipedia: {d.title}</a>, plain-text extract, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</small></p></>}</Remote>;
}
export default function Hub({page,entries}:{page:string;entries:Entry[]}){
  const learn=page==="Learn",{pathname}=useLocation(),nav=useNavigate(),[,base,section="all",id]=pathname.split("/");
  const[q,setQ]=useState("");
  const group=(e:Entry)=>learn?e.status:e.kind;
  const one=entries.find(e=>String(e.id)===id);
  const list=entries.filter(e=>(section==="all"||group(e)===section)&&(e.name+e.body).toLowerCase().includes(q.toLowerCase()));
  return <div className="hub"><nav>{["all",...new Set(entries.map(group).filter(Boolean))].map(t=><button key={t} aria-pressed={t===section} onClick={()=>nav(`/${base}/${t}`)}>{t==="all"?"Discover":!learn&&t==="research"?"Scientific research":LABEL[t]}</button>)}</nav>
    <div>{one?<article><button onClick={()=>nav(`/${base}/${section}`)}>Back</button><h3>{one.name}</h3><p>{one.date}{learn&&` ${LABEL[one.status]}`}</p>
      {Object.entries(one.details).map(([k,v])=><p key={k}>{k.replace(/_/g," ").replace("norad id","NORAD ID")}: {v}</p>)}<p>{one.body}</p><a href={one.source} target="_blank" rel="noreferrer">Official source</a><Article e={one}/></article>
    :<><input aria-label={"Search "+page} placeholder="Search this section" value={q} onChange={e=>setQ(e.target.value)}/>
      {!learn&&section==="object"&&<Objects/>}
      <div className="cards">{list.map(e=><article key={e.id}><h3><button onClick={()=>nav(`/${base}/${section}/${e.id}`)}>{e.name}</button></h3><p>{e.body}</p></article>)}</div>{!list.length&&<p>Nothing matches. Clear the search or choose Discover.</p>}</>}</div></div>;
}
// NASA planetary fact sheet values: diameter km, mass 10^24 kg, gravity m/s², distance 10^6 km, year in days, mean °C
const P:Record<string,number[]>={Mercury:[4879,.33,3.7,57.9,88,167],Venus:[12104,4.87,8.9,108.2,224.7,464],Earth:[12756,5.97,9.8,149.6,365.2,15],Mars:[6792,.642,3.7,228,687,-65],Jupiter:[142984,1898,23.1,778.5,4331,-110],Saturn:[120536,568,9,1432,10747,-140],Uranus:[51118,86.8,8.7,2867,30589,-195],Neptune:[49528,102,11,4515,59800,-200]};
export function Compare(){
  const[a,setA]=useState("Earth"),[b,setB]=useState("Mars");
  const pick=(v:string,set:(s:string)=>void)=><select aria-label="Planet" value={v} onChange={e=>set(e.target.value)}>{Object.keys(P).map(n=><option key={n}>{n}</option>)}</select>;
  return <details className="compare"><summary>Compare planets</summary><table><thead><tr><th/><th>{pick(a,setA)}</th><th>{pick(b,setB)}</th></tr></thead>
    <tbody>{["Diameter (km)","Mass (10²⁴ kg)","Gravity (m/s²)","From Sun (million km)","Year (days)","Mean temp (°C)"].map((l,i)=><tr key={l}><th>{l}</th><td>{P[a][i]}</td><td>{P[b][i]}</td></tr>)}</tbody></table>
    <small>Source: NASA planetary fact sheet.</small></details>;
}
