import {FormEvent,useEffect,useState} from "react";
import Chronicle from "./Chronicle";
import Hub,{Compare} from "./Hub";
import {Picture} from "./Chronicle";
import Palette from "./Palette";
import Saved,{keep} from "./Saved";
import {useLocation,useNavigate} from "react-router-dom";
import * as A from "astronomy-engine";
import {Remote} from "./Live";
import Portrait from "./Portrait";
import Orbit from "./Orbit";
import Scene,{Mode,Place} from "./Scene";
import {COSMIC_LABELS,COSMIC_LEVELS,CosmicLevel,levelForPage,modeForLevel,pageForLevel} from "./CosmicHierarchy";
type Entry={id:number;kind:string;name:string;body:string;date:string|null;source:string;category:string;status:string;highlight:boolean;date_label:string;published_on:string|null;background:string;image_query:string;details:Record<string,string>};
const ICONS:Record<string,string>={Home:"M3 11l9-8 9 8M5 10v10h14V10M9 20v-6h6",Galaxy:"M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z","Solar System":"M12 9a3 3 0 100 6 3 3 0 000-6M3 12a9 9 0 1018 0 9 9 0 10-18 0",Earth:"M3 12a9 9 0 1018 0 9 9 0 10-18 0M3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18","Research Hub":"M10 4a6 6 0 100 12 6 6 0 000-12M15 15l6 6","Orbit Explorer":"M12 10a2 2 0 100 4 2 2 0 000-4M4 19C0 15 9 3 15 3s8 3 5 8-12 12-16 8","Cosmic Chronicle":"M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",Learn:"M3 6l9-3 9 3-9 3zM6 8v8c3 3 9 3 12 0V8"};
const slug=(p:string)=>p.toLowerCase().replace(/ /g,"-");
const LAYERS:Record<string,string>={lit:"Day and night",satellite:"Satellite view with clouds",rain:"Rainfall rate",sst:"Sea surface temperature",veg:"Vegetation index"};
export type {Entry};
type Spot=Place&{country?:string;timezone?:string;sunrise?:string;sunset?:string;weather?:string;address?:string};
const ORION_ENTRY:Entry={id:-1,kind:"object",name:"Orion Nebula",body:"M42 is a nearby stellar nursery in the Orion Arm. Its young Trapezium stars illuminate layered gas and dust.",date:null,source:"",category:"",status:"",highlight:false,date_label:"",published_on:null,background:"",image_query:"Orion Nebula",details:{"Approximate distance":"About 1,300 light-years from the Sun","Young stars":"The Trapezium Cluster"}};
const API=import.meta.env.VITE_API_URL||"http://localhost:8000";
const load=<V,>(k:string,d:V):V=>{try{return JSON.parse(sessionStorage.getItem(k)!)??d}catch{return d}};
function useStored<V>(k:string,d:V){const[v,set]=useState<V>(()=>load(k,d));useEffect(()=>sessionStorage.setItem(k,JSON.stringify(v)),[k,v]);return[v,set] as const}
const PAGES:Record<string,string[]>={Home:[],Galaxy:[],"Solar System":[],"Earth":[],"Research Hub":["astronaut","agency","satellite","mission","discovery","achievement","research","object"],"Orbit Explorer":[],"Cosmic Chronicle":["event","history"],"Learn":["learn"]};
const json=async(u:string)=>{const r=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();return r.json()};
export default function App(){
  const[user,setUser]=useStored<{name:string;email:string}|null>("eclora-user",null);
  const[page,setPage]=useStored("eclora-page","Home");
  const[mode,setMode]=useStored<Mode>("eclora-mode","galaxy");
  const[level,setLevel]=useStored<CosmicLevel>("eclora-cosmic-level","observable-universe");
  const[focusPlanet,setFocusPlanet]=useStored("eclora-focus-planet","Earth");
  const[spot,setSpot]=useStored<Spot|null>("eclora-spot",null);
  const[picked,setPicked]=useStored<Entry|null>("eclora-picked",null);
  const[article,setArticle]=useStored<number|null>("eclora-article",null);
  const[layer,setLayer]=useStored("eclora-layer","lit"),[detail,setDetail]=useStored("eclora-detail",false);
  const[all,setAll]=useState<Entry[]>([]),[q,setQ]=useState(""),[results,setResults]=useState<(Entry|Spot)[]|null>(null),[msg,setMsg]=useState(""),[now,setNow]=useState(new Date());
  useEffect(()=>{json(API+"/api/entries/").then(setAll).catch(()=>setMsg("Can’t reach the ÉCLORA server. Start the backend, then reload."));const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[]);
  const[hint,setHint]=useState(()=>!localStorage.getItem("eclora-hint"));
  useEffect(()=>{const key=(e:KeyboardEvent)=>{const typing=/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
    if(e.key==="/"&&!typing){e.preventDefault();document.querySelector<HTMLInputElement>(".search input")?.focus()}
    if(e.key==="Escape"){setResults(null);setPicked(null);setMsg("")}};addEventListener("keydown",key);return()=>removeEventListener("keydown",key)},[]);
  const route=useNavigate(),{pathname}=useLocation();
  const[at,setAt]=useState<number|null>(null);
  useEffect(()=>{const p=Object.keys(PAGES).find(n=>slug(n)===pathname.split("/")[1]);if(!p)return route("/home",{replace:true});if(p!==page){setPage(p);const next=levelForPage(p);if(next){setLevel(next);setMode(modeForLevel(next))}}},[pathname]);
  if(!user)return <form className="login" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get("name")).trim();if(name)setUser({name,email:String(f.get("email"))})}}>
    <h1>ÉCLORA</h1><p>Beyond What the Eyes Can See.</p>
    <label>Name<input name="name" required/></label><label>Email<input name="email" type="email" required/></label>
    <button>Enter</button><small>Demo sign-in. Your email is not verified.</small></form>;
  const goLevel=(next:CosmicLevel,planet?:string)=>{const p=pageForLevel(next);setMsg("");setResults(null);setLevel(next);setPage(p);setMode(modeForLevel(next));if(planet)setFocusPlanet(planet);route("/"+slug(p))};
  const go=(p:string)=>{setMsg("");route("/"+slug(p));setPage(p);setResults(null);const next=levelForPage(p);if(next){setLevel(next);setMode(modeForLevel(next))}};
  const visit=async(p:Spot,nextLevel:CosmicLevel="city")=>{setPicked(null);goLevel(nextLevel);setSpot(p);try{
    const place=p.name==="Selected coordinates"?await json(`${API}/api/reverse/?lat=${p.lat}&lng=${p.lng}`).catch(()=>null):null;
    if(place?.name)p={...p,address:place.name};
    const d=await json(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&daily=sunrise,sunset&current=temperature_2m,relative_humidity_2m,wind_speed_10m,cloud_cover&timezone=auto`);
    const c=d.current;setSpot({...p,weather:c&&`${c.temperature_2m} °C, humidity ${c.relative_humidity_2m}%, wind ${c.wind_speed_10m} km/h, cloud ${c.cloud_cover}% (model estimate, ${c.time.replace("T"," ")})`,timezone:d.timezone,sunrise:d.daily.sunrise[0]?.slice(11),sunset:d.daily.sunset[0]?.slice(11)})}catch{const o=new A.Observer(p.lat,p.lng,0),noon=new Date();noon.setUTCHours(12-Math.round(p.lng/15),0,0,0);
      const t=(dir:number)=>A.SearchRiseSet(A.Body.Sun,o,dir,new Date(+noon-432e5),1)?.date.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
      setSpot({...p,weather:`Weather and local time are unavailable. Calculated in your time zone: sunrise ${t(1)??"none"}, sunset ${t(-1)??"none"}.`})}};
  const open=(entry:Entry)=>{const e=entry.name==="Orion Nebula"?{...ORION_ENTRY,id:entry.id,source:entry.source}:entry;setPicked(e);setResults(null);if(e.category){setPicked(null);setArticle(e.id);return go("Cosmic Chronicle")}setDetail(false);if(e.kind==="star"||["Black Hole","Orion Nebula"].includes(e.name))goLevel("milky-way");if(["Moon","Phobos","Deimos","Io","Europa","Ganymede","Callisto","Enceladus","Titan","Asteroid belt","Comet","Ceres","Pluto"].includes(e.name))goLevel("solar-system");if(e.kind==="planet"){setFocusPlanet(e.name);goLevel(e.name==="Earth"?"planet":"planet")}};
  const search=async(ev:FormEvent)=>{ev.preventDefault();const s=q.trim();if(!s)return;setMsg("Searching…");
    const aliases:Record<string,CosmicLevel>={universe:"observable-universe",galaxy:"milky-way","local group":"local-group","solar system":"solar-system"};
    const levelMatch=COSMIC_LEVELS.find(l=>COSMIC_LABELS[l].toLowerCase()===s.toLowerCase())||aliases[s.toLowerCase()];
    if(levelMatch){setMsg("");return goLevel(levelMatch)}
    const c=s.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if(c){const lat=+c[1],lng=+c[2];if(Math.abs(lat)>90||Math.abs(lng)>180)return setMsg("Latitude must be within ±90 and longitude within ±180.");setMsg("");return visit({name:"Selected coordinates",lat,lng})}
    const found:(Entry|Spot)[]=all.filter(e=>e.name.toLowerCase().includes(s.toLowerCase()));
    const query=s.toLowerCase();
    if(query.length>=3&&["orion nebula","m42","trapezium"].some(n=>n.includes(query)||query.includes(n))&&!found.some(e=>"kind" in e&&e.name==="Orion Nebula"))found.push(ORION_ENTRY);
    if(found.length){setResults(found);setMsg("");return}
    try{const d=await json("https://geocoding-api.open-meteo.com/v1/search?count=4&name="+encodeURIComponent(s));
      (d.results||[]).forEach((r:any)=>found.push({name:r.name,country:r.country,lat:r.latitude,lng:r.longitude}))}catch{}
    setResults(found);setMsg(found.length?"":"Nothing found. Try another name, or coordinates such as 13.0827, 80.2707.")};
  const sun=(kind:string)=>{if(kind==="now"||!spot)return setAt(null);const o=new A.Observer(spot.lat,spot.lng,0),from=new Date();
    const t=kind==="sunrise"||kind==="sunset"?A.SearchRiseSet(A.Body.Sun,o,kind==="sunrise"?1:-1,from,2)?.date:A.SearchHourAngle(A.Body.Sun,o,kind==="day"?0:12,from).time.date;
    if(t)setAt(t.getTime());else setMsg("The Sun does not rise or set there at this time of year.")};
  const kinds=PAGES[page],list=all.filter(e=>kinds.includes(e.kind));
  return <main>
    <Scene mode={mode} layer={layer} at={at} level={level} focusPlanet={focusPlanet} focus={picked?.name} place={spot||undefined} onLevelChange={goLevel} onFirstInteraction={()=>{if(hint){localStorage.setItem("eclora-hint","1");setHint(false)}}} onPlacePick={(place,placeLevel)=>visit(place,placeLevel)} onPick={(n,full)=>{const e=n==="Orion Nebula"?ORION_ENTRY:all.find(x=>x.name===n);if(e){if(e.kind==="planet"){setFocusPlanet(e.name);goLevel("planet",e.name)}setPicked(e);setDetail(full)}else if(n==="Trapezium Cluster"){setPicked({...ORION_ENTRY,name:n});setDetail(full)}}}/>
    <nav aria-label="Main navigation"><button className="brand" onClick={()=>goLevel("observable-universe")}>ÉCLORA</button>{Object.keys(PAGES).map(p=><button key={p} aria-current={p===page} onClick={()=>go(p)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[p]}/></svg>{p==="Home"?"Home":p}</button>)}<button onClick={()=>{sessionStorage.clear();location.reload()}}>Sign out</button></nav>
    <form className="search" onSubmit={search}><input aria-label="Search" list="names" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search the universe, discover a planet, or explore a place..."/><button>Search</button><datalist id="names">{all.map(e=><option key={e.id} value={e.name}/>)}</datalist></form>
    <nav className="breadcrumbs" aria-label="Cosmic hierarchy">{COSMIC_LEVELS.slice(0,COSMIC_LEVELS.indexOf(level)+1).map(l=><button key={l} aria-current={l===level} onClick={()=>goLevel(l)}>{COSMIC_LABELS[l]}</button>)}</nav>
    {hint&&level==="observable-universe"&&<div className="hint">Scroll to zoom in. Drag to pan, right-drag to rotate, and click to select.<button onClick={()=>{localStorage.setItem("eclora-hint","1");setHint(false)}}>Got it</button></div>}
    <div className="notes" role="status">{msg}
      {results?.map((r,i)=><button key={i} onClick={()=>"kind" in r?open(r):visit(r)}>{r.name}<small>{"kind" in r?r.kind:r.country||"place"}</small></button>)}</div>
    {page==="Orbit Explorer"&&<Orbit api={API}/>}
    {kinds.length>0&&<section className="page"><h2>{page}</h2>
      {page==="Cosmic Chronicle"?<Chronicle entries={all} openId={article} setOpenId={setArticle}/>:
  <Hub key={page} page={page} entries={list}/>}
      <button onClick={()=>go(mode==="solar"?"Solar System":mode==="earth"?"Earth":"Galaxy")}>Return to exploration</button></section>}
    {!kinds.length&&page!=="Orbit Explorer"&&picked&&<aside><h2>{picked.name}</h2><p>{picked.body}</p>
      {["Sun","Moon","Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune"].includes(picked.name)&&<Remote path={`/api/horizons/${picked.name}/`}>{d=><p>Distance from Earth on {d.date}: {d.au.toFixed(4)} au (JPL Horizons)</p>}</Remote>}
      {Object.entries(picked.details||{}).map(([k,v])=><p key={k}>{k.replace(/_/g," ")}: {v}</p>)}
      {detail?(picked.kind==="astronaut"?<Portrait name={picked.name}/>:<Picture query={picked.name}/>):<button onClick={()=>setDetail(true)}>Show details and image</button>}
      {picked.source&&<a href={picked.source} target="_blank" rel="noreferrer">Official source</a>}
      <button onClick={()=>keep(picked.name)}>Save discovery</button><button onClick={()=>setPicked(null)}>Close</button></aside>}
    {page==="Earth"&&spot&&!picked&&<aside><h2>{spot.name}</h2><p>{spot.address||spot.country}<br/>{spot.lat.toFixed(4)}, {spot.lng.toFixed(4)}</p>
      {spot.timezone&&<p>{now.toLocaleString("en-GB",{timeZone:spot.timezone,dateStyle:"full",timeStyle:"medium"})}<br/>{spot.timezone}<br/>Sunrise {spot.sunrise}, sunset {spot.sunset}</p>}{spot.weather&&<p>{spot.weather}</p>}{spot.timezone&&<small><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a> (CC BY 4.0). </small>}{spot.address&&<small>Place name © OpenStreetMap contributors</small>}</aside>}
    {page==="Solar System"&&!picked&&<Compare/>}
    {page==="Earth"&&<div className="layer row"><select aria-label="Map layer" value={layer} onChange={e=>setLayer(e.target.value)}>{Object.entries(LAYERS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      {spot?["now","sunrise","day","sunset","night"].map(k=><button key={k} onClick={()=>sun(k)}>{k[0].toUpperCase()+k.slice(1)}</button>):<small>Search a place to preview its sunrise and sunset.</small>}{at&&<small>Simulated: {new Date(at).toLocaleString()} (your time)</small>}</div>}
    <Palette items={[...Object.keys(PAGES).map(p=>({label:p,hint:"section",run:()=>go(p)})),...all.map(e=>({label:e.name,hint:e.kind,run:()=>open(e)}))]}/>
    <Saved api={API}/>
    <button className="reset" onClick={()=>{goLevel("observable-universe");dispatchEvent(new Event("eclora-reset"))}}>Reset view</button>
    <footer>{mode==="earth"?layer!=="lit"?"NASA GIBS data from three days ago. Gaps are areas without data. Not live. Sizes and distances are not to scale.":"Imagery: NASA GIBS (static). Sunlight is simulated. Borders and labels: Natural Earth. Sizes and distances are not to scale.":mode==="solar"?"Planet and orbit sizes and distances are not to scale.":`${COSMIC_LABELS[level]} is an illustrative view; sizes and distances are not to scale.`}</footer>
  </main>;
}
