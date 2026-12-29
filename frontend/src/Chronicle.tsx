import {useEffect,useMemo,useState} from "react";
import {Headlines} from "./Live";
import SkyEvents from "./SkyEvents";
import type {Entry} from "./App";

type ChronicleTab="all"|"achievement"|"history"|"incident"|"news"|"upcoming";
const TABS:{id:ChronicleTab;label:string}[]=[
  {id:"all",label:"All moments"},
  {id:"achievement",label:"Achievements"},
  {id:"history",label:"Space history"},
  {id:"incident",label:"Incidents & lessons"},
  {id:"news",label:"Latest news"},
  {id:"upcoming",label:"Upcoming"}
];
const STATUS:Record<string,string>={occurred:"Confirmed historical event",confirmed:"Confirmed (calculated)",tentative:"Tentative · may change",reported:"Reported by source"};
const when=(e:Entry)=>e.date_label||e.date||"Date not recorded";

// Carefully selected public milestones. These are presentation-layer records, so
// they do not require a database migration and remain available with the normal API.
const MILESTONES:Entry[]=[
  {id:-101,kind:"achievement",name:"Sputnik 1 opens the Space Age",body:"The Soviet Union placed Sputnik 1, the first artificial satellite, into Earth orbit. Its beeping radio signal made the beginning of the Space Age a moment watched and discussed around the world.",date:"1957-10-04",source:"https://www.nasa.gov/history/dawn-of-the-space-age/",category:"achievement",status:"occurred",highlight:true,date_label:"4 October 1957",published_on:null,background:"Sputnik 1 helped trigger the space race and accelerated satellite science, communications research and the creation of NASA.",image_query:"Sputnik 1 satellite",details:{}},
  {id:-102,kind:"achievement",name:"Yuri Gagarin becomes the first human in space",body:"Cosmonaut Yuri Gagarin completed one orbit of Earth aboard Vostok 1, becoming the first human to travel into space.",date:"1961-04-12",source:"https://science.nasa.gov/resource/yuri-gagarin-first-human-in-space/",category:"achievement",status:"occurred",highlight:true,date_label:"12 April 1961",published_on:null,background:"The 108-minute flight proved that a human could survive and work during orbital spaceflight. Gagarin became an international figure in the history of exploration.",image_query:"Yuri Gagarin Vostok 1",details:{}},
  {id:-103,kind:"achievement",name:"Apollo 8 — humans orbit the Moon",body:"Apollo 8 carried the first crewed mission to orbit the Moon. The crew's Christmas Eve broadcast and the now-famous Earthrise photograph changed how many people saw our home planet.",date:"1968-12-24",source:"https://www.nasa.gov/history/the-1960s-from-dream-to-reality-in-10-years/",category:"achievement",status:"occurred",highlight:true,date_label:"24 December 1968",published_on:null,background:"Frank Borman, James Lovell and William Anders demonstrated that humans could travel to lunar orbit and return safely, paving the way for Apollo 11.",image_query:"Apollo 8 Earthrise photograph",details:{}},
  {id:-104,kind:"achievement",name:"Apollo 11 — first human Moon landing",body:"Neil Armstrong and Buzz Aldrin walked on the lunar surface while Michael Collins orbited above. The landing became one of the most widely recognised achievements in human exploration.",date:"1969-07-20",source:"https://www.nasa.gov/history/apollo-11-mission-overview/",category:"achievement",status:"occurred",highlight:true,date_label:"20 July 1969",published_on:null,background:"The crew collected lunar samples, deployed experiments and returned safely to Earth. The mission fulfilled the goal of a crewed lunar landing and return.",image_query:"Apollo 11 astronauts on Moon",details:{}},
  {id:-105,kind:"achievement",name:"Mars Pathfinder and Sojourner reach Mars",body:"NASA's Pathfinder mission landed on Mars and deployed Sojourner, the first rover to operate on the Martian surface. Its images and data brought Mars exploration into homes around the world.",date:"1997-07-04",source:"https://science.nasa.gov/mission/mars-pathfinder/",category:"achievement",status:"occurred",highlight:true,date_label:"4 July 1997",published_on:null,background:"Pathfinder demonstrated a lower-cost landing approach and returned valuable information about Martian rocks, soil and atmosphere.",image_query:"Mars Pathfinder Sojourner rover",details:{}},
  {id:-106,kind:"achievement",name:"Voyager 1 begins its journey",body:"Voyager 1 launched on a mission to explore the outer planets. Its encounters with Jupiter and Saturn transformed planetary science; it later entered interstellar space.",date:"1977-09-05",source:"https://science.nasa.gov/mission/voyager/voyager-1/",category:"achievement",status:"occurred",highlight:true,date_label:"5 September 1977",published_on:null,background:"Voyager 1 and its twin Voyager 2 expanded our view of the outer Solar System and continue to send scientific data from far beyond the planets.",image_query:"Voyager 1 spacecraft",details:{}},
  {id:-107,kind:"achievement",name:"Hubble Space Telescope begins its mission",body:"The Hubble Space Telescope launched into Earth orbit, opening a new era of detailed observations of stars, galaxies, nebulae and the expanding universe.",date:"1990-04-24",source:"https://science.nasa.gov/mission/hubble/overview/hubble-timeline/",category:"achievement",status:"occurred",highlight:true,date_label:"24 April 1990",published_on:null,background:"After an early optical correction and servicing missions, Hubble became one of the most productive observatories in astronomy.",image_query:"Hubble Space Telescope in orbit",details:{}},
  {id:-108,kind:"achievement",name:"International Space Station assembly begins",body:"The first ISS module, Zarya, launched into orbit. Its arrival marked the beginning of assembling a permanently crewed international research laboratory in space.",date:"1998-11-20",source:"https://www.nasa.gov/international-space-station/zarya-module/",category:"achievement",status:"occurred",highlight:true,date_label:"20 November 1998",published_on:null,background:"The station grew through international cooperation and became a long-running platform for research in microgravity, biology, physics and human spaceflight.",image_query:"International Space Station Zarya module",details:{}},
  {id:-109,kind:"achievement",name:"First image of a black hole is revealed",body:"The Event Horizon Telescope collaboration presented the first image of a black hole's shadow, showing the supermassive black hole at the centre of galaxy M87.",date:"2019-04-10",source:"https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole",category:"achievement",status:"occurred",highlight:true,date_label:"10 April 2019",published_on:null,background:"The result combined observations from radio telescopes around the world using very-long-baseline interferometry, turning Earth into an effective planet-sized telescope.",image_query:"Event Horizon Telescope first black hole image M87",details:{}},
  {id:-110,kind:"achievement",name:"Perseverance lands on Mars",body:"NASA's Perseverance rover landed in Jezero Crater to study ancient environments and collect rock and regolith samples for possible future return to Earth.",date:"2021-02-18",source:"https://science.nasa.gov/resource/nasas-perseverance-rover-lands-successfully-on-mars/",category:"achievement",status:"occurred",highlight:true,date_label:"18 February 2021",published_on:null,background:"The mission also carried Ingenuity, which demonstrated powered, controlled flight in the thin Martian atmosphere.",image_query:"Perseverance rover landing Mars",details:{}},
  {id:-111,kind:"achievement",name:"James Webb reveals its first full-colour images",body:"The James Webb Space Telescope released its first full-colour science images, revealing distant galaxies, star-forming regions and other cosmic targets in infrared light.",date:"2022-07-12",source:"https://science.nasa.gov/mission/webb/webbs-first-images/",category:"achievement",status:"occurred",highlight:true,date_label:"12 July 2022",published_on:null,background:"Webb observes infrared light, helping scientists study the early universe, star and planet formation, and the atmospheres of worlds beyond our Solar System.",image_query:"James Webb Space Telescope first deep field SMACS 0723",details:{}},
  {id:-112,kind:"achievement",name:"DART demonstrates asteroid deflection",body:"NASA's DART spacecraft intentionally impacted the asteroid moonlet Dimorphos. Follow-up observations confirmed that the impact changed its orbit, demonstrating a planetary-defence technique.",date:"2022-09-26",source:"https://science.nasa.gov/missions/webb/webb-hubble-capture-detailed-views-of-dart-impact/",category:"achievement",status:"occurred",highlight:true,date_label:"26 September 2022",published_on:null,background:"Dimorphos posed no threat to Earth. DART was a controlled test to learn whether a kinetic impact could alter the path of a potentially hazardous asteroid.",image_query:"NASA DART spacecraft Dimorphos impact",details:{}},
  {id:-113,kind:"achievement",name:"Chandrayaan-3 makes India's historic lunar landing",body:"ISRO's Vikram lander soft-landed on the Moon on 23 August 2023, and the Pragyan rover later rolled onto the lunar surface. India became the first country to land in the Moon's south polar region.",date:"2023-08-23",source:"https://www.isro.gov.in/Chandrayaan3.html",category:"achievement",status:"occurred",highlight:true,date_label:"23 August 2023",published_on:null,background:"The lander and rover conducted in-situ experiments on the lunar surface. The mission marked a major milestone for India's planetary exploration programme.",image_query:"Chandrayaan 3 Vikram lander Pragyan rover Moon",details:{}},
  {id:-114,kind:"achievement",name:"Aditya-L1 reaches its halo orbit",body:"India's first space-based solar observatory, Aditya-L1, entered its planned halo orbit around the Sun–Earth L1 point to study the Sun from space.",date:"2024-01-06",source:"https://www.isro.gov.in/",category:"achievement",status:"occurred",highlight:true,date_label:"6 January 2024",published_on:null,background:"The mission studies the solar atmosphere, solar wind and space-weather processes from a vantage point that allows continuous observation of the Sun.",image_query:"ISRO Aditya L1 solar observatory",details:{}},
];

const EXTRA_INCIDENTS:Entry[]=[
  {id:-201,kind:"history",name:"Apollo 13 in-flight emergency",body:"An oxygen-tank failure forced Apollo 13 to abandon its planned lunar landing. The crew and ground teams worked together to bring the astronauts safely back to Earth.",date:"1970-04-13",source:"https://www.nasa.gov/the-apollo-program/",category:"incident",status:"occurred",highlight:true,date_label:"13 April 1970",published_on:null,background:"Apollo 13 is remembered as a major in-flight emergency and a demonstration of teamwork, engineering improvisation and mission-control problem-solving.",image_query:"Apollo 13 mission crew spacecraft",details:{}},
];

const curated=[...MILESTONES,...EXTRA_INCIDENTS];
const typeLabel=(category:string)=>category==="achievement"?"Achievement":category==="incident"?"Incident & lesson":category==="history"?"Space history":category==="news"?"News":"Chronicle";
const typeIcon=(category:string)=>category==="achievement"?"✦":category==="incident"?"◇":category==="history"?"◷":"✧";

export function Picture({query}:{query:string}){
  const[img,setImg]=useState<{src:string;title:string;id:string;date:string}|null>(),[failed,setFailed]=useState(false);
  useEffect(()=>{let on=true;setImg(undefined);setFailed(false);if(!query)return setImg(null);
    fetch("https://images-api.nasa.gov/search?media_type=image&q="+encodeURIComponent(query),{signal:AbortSignal.timeout(12000)}).then(r=>r.json()).then(d=>{
      const i=d.collection.items.find((x:any)=>!/©|copyright/i.test(JSON.stringify(x.data[0]))&&x.links?.[0]?.href);
      if(on)setImg(i?{src:i.links[0].href,title:i.data[0].title,id:i.data[0].nasa_id,date:i.data[0].date_created?.slice(0,10)||"date unavailable"}:null)}).catch(()=>on&&setImg(null));
    return()=>{on=false}},[query]);
  if(img===undefined)return <p className="chronicle-image-loading">Finding a related NASA archive image…</p>;
  if(!img||failed)return <p><small>No archive image is available right now. The article and source link are still available.</small></p>;
  return <figure className="chronicle-figure"><img src={img.src} alt={img.title} onError={()=>setFailed(true)}/><figcaption>Related NASA library image; it may illustrate the mission rather than this exact moment. <a href={"https://images.nasa.gov/details/"+encodeURIComponent(img.id)} target="_blank" rel="noreferrer">View image details</a> · {img.date}</figcaption></figure>;
}

export default function Chronicle({entries,openId,setOpenId}:{entries:Entry[];openId:number|null;setOpenId:(n:number|null)=>void}){
  const[tab,setTab]=useState<ChronicleTab>("achievement");
  const[year,setYear]=useState("");
  const[q,setQ]=useState("");
  const[sort,setSort]=useState<"newest"|"oldest">("newest");
  const combined=useMemo(()=>{
    const names=new Set(entries.map(x=>x.name.trim().toLowerCase()));
    return [...entries,...curated.filter(x=>!names.has(x.name.trim().toLowerCase()))];
  },[entries]);
  const e=combined.find(x=>x.id===openId);
  const archive=combined.filter(x=>["achievement","history","incident"].includes(x.category));
  const achievements=archive.filter(x=>x.category==="achievement");
  const incidents=archive.filter(x=>x.category==="incident");
  const filtered=useMemo(()=>{
    const term=q.trim().toLowerCase();
    const list=combined.filter(x=>{
      const isArchive=["achievement","history","incident"].includes(x.category);
      const matchesTab=tab==="all"?isArchive:tab==="upcoming"?x.category==="upcoming":x.category===tab;
      const searchable=[x.name,x.body,x.background,x.date_label].join(" ").toLowerCase();
      return matchesTab&&(!term||searchable.includes(term))&&(!year||x.date?.startsWith(year));
    });
    return list.sort((a,b)=>{
      const ad=a.date||"0000-00-00",bd=b.date||"0000-00-00";
      return sort==="newest"?bd.localeCompare(ad):ad.localeCompare(bd);
    });
  },[combined,tab,q,year,sort]);
  const featured=achievements.find(x=>x.name.includes("Chandrayaan-3"))||achievements[0];

  if(e)return <div className="chronicle-detail">
    <button className="chronicle-back" onClick={()=>setOpenId(null)}>← Back to Chronicle</button>
    <div className="chronicle-detail-heading"><span className={`chronicle-type ${e.category}`}>{typeIcon(e.category)} {typeLabel(e.category)}</span><p className="chronicle-date">{when(e)}</p><h2>{e.name}</h2><p className="chronicle-status">{STATUS[e.status]||"Historical record"}</p></div>
    <Picture query={e.image_query}/>
    <div className="chronicle-story"><p className="chronicle-lead">{e.body}</p><h3>Why it matters</h3><p>{e.background||"This moment forms part of the continuing story of space exploration."}</p>
      {e.published_on&&<p><small>Source published: {e.published_on}</small></p>}
      {e.source&&<a className="chronicle-source" href={e.source} target="_blank" rel="noreferrer">Read the original mission record ↗</a>}
    </div>
  </div>;

  return <div className="chronicle">
    <header className="chronicle-hero">
      <div className="chronicle-kicker">THE HUMAN STORY BEYOND EARTH</div>
      <h2>Cosmic Chronicle</h2>
      <p>Explore the breakthroughs, turning points and hard lessons that shaped our journey into space.</p>
      <div className="chronicle-stats">
        <div><strong>{achievements.length}</strong><span>Milestones</span></div>
        <div><strong>{incidents.length}</strong><span>Incidents</span></div>
        <div><strong>{archive.length}</strong><span>Archive stories</span></div>
      </div>
    </header>

    {tab==="achievement"&&featured&&<button className="chronicle-feature" onClick={()=>setOpenId(featured.id)}>
      <span className="chronicle-feature-label">FEATURED MILESTONE · INDIA</span><strong>{featured.name}</strong><span>{featured.body}</span><small>{when(featured)}　·　Explore story ↗</small>
    </button>}

    <div className="chronicle-controls">
      <div className="chronicle-tabs" role="tablist" aria-label="Chronicle categories">
        {TABS.map(t=><button key={t.id} role="tab" aria-selected={tab===t.id} className={tab===t.id?"active":""} onClick={()=>setTab(t.id)}>{t.label}</button>)}
      </div>
      <div className="chronicle-tools">
        <label className="chronicle-search"><span aria-hidden="true">⌕</span><input aria-label="Search the Chronicle" placeholder="Search missions, people, events…" value={q} onChange={ev=>setQ(ev.target.value)}/>{q&&<button aria-label="Clear search" onClick={()=>setQ("")}>×</button>}</label>
        <label className="chronicle-filter">Year <select value={year} onChange={ev=>setYear(ev.target.value)}><option value="">All years</option>{Array.from(new Set(combined.map(x=>x.date?.slice(0,4)).filter((v):v is string=>!!v))).sort((a,b)=>b.localeCompare(a)).map(y=><option key={y}>{y}</option>)}</select></label>
        <label className="chronicle-filter">Order <select value={sort} onChange={ev=>setSort(ev.target.value as "newest"|"oldest")}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
      </div>
    </div>

    {tab==="news"&&<div className="chronicle-news"><Headlines/><p><small>News headlines are a curated snapshot from the existing project feed, not a guaranteed live news service.</small></p></div>}
    {tab==="upcoming"&&<SkyEvents year={year}/>}

    <div className="chronicle-results-heading"><div><span className="chronicle-kicker">EXPLORE THE ARCHIVE</span><h3>{TABS.find(t=>t.id===tab)?.label}</h3></div><span>{filtered.length} {filtered.length===1?"story":"stories"}</span></div>
    <div className="chronicle-grid">
      {filtered.map((x,index)=><article className="chronicle-card" key={`${x.id}-${x.name}`}>
        <div className="chronicle-card-top"><span className={`chronicle-type ${x.category}`}>{typeIcon(x.category)} {typeLabel(x.category)}</span><span className="chronicle-card-index">{String(index+1).padStart(2,"0")}</span></div>
        <p className="chronicle-card-date">{when(x)}</p>
        <h3><button onClick={()=>setOpenId(x.id)}>{x.name}</button></h3>
        <p className="chronicle-card-copy">{x.body}</p>
        <button className="chronicle-read" onClick={()=>setOpenId(x.id)}>Explore story <span aria-hidden="true">↗</span></button>
      </article>)}
    </div>
    {!filtered.length&&<div className="chronicle-empty"><span>✧</span><h3>No stories found</h3><p>Try another keyword, year or category.</p><button onClick={()=>{setQ("");setYear("");setTab("all")}}>Clear filters</button></div>}
    <p className="chronicle-footnote">Historical summaries are linked to mission and agency sources. Dates refer to the event described, not the date an article was published.</p>
  </div>;
}
