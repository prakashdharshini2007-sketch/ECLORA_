import {useEffect,useRef,useState} from "react";
import * as T from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {gibs} from "./Scene";
import {json2satrec,propagate,gstime} from "satellite.js";
// Approximate reference values, used for labels and when no orbit data is available.
const INFO=[
  {id:"25544",name:"International Space Station",op:"NASA, Roscosmos, ESA, JAXA, CSA",status:"Operational",alt:400,period:93,inc:51.6},
  {id:"20580",name:"Hubble Space Telescope",op:"NASA and ESA",status:"Operational",alt:500,period:94,inc:28.5},
  {id:"48274",name:"Tiangong space station",op:"China Manned Space Agency",status:"Operational",alt:390,period:92,inc:41.5},
  {id:"43013",name:"NOAA-20 weather satellite",op:"NOAA",status:"Operational",alt:824,period:101,inc:98.7},
  {id:"debris",name:"Cosmos 2251 debris",op:"None (uncontrolled fragments)",status:"Debris",alt:790,period:101,inc:74},
  {id:"moon",name:"Moon",op:"None (natural satellite)",status:"Natural",alt:384400,period:39343,inc:5.1},
  {id:"earth",name:"Earth",op:"Not applicable",status:"Planet",alt:0,period:0,inc:0}];
type Data=Record<string,{elements:any[];fetched_at:string|null}>;
const R=5/6371;
const ring=(info:typeof INFO[number],a:number)=>{const r=info.id==="moon"?18:5+info.alt*R,i=info.inc*Math.PI/180;return new T.Vector3(r*Math.cos(a),r*Math.sin(a)*Math.sin(i),-r*Math.sin(a)*Math.cos(i))};
export default function Orbit({api}:{api:string}){
  const host=useRef<HTMLDivElement>(null);
  const[data,setData]=useState<Data>({}),[note,setNote]=useState("Loading orbit data…"),[q,setQ]=useState(""),[sel,setSel]=useState(()=>sessionStorage.getItem("eclora-orbit")||"25544"),[offset,setOffset]=useState(0);
  const state=useRef({data,sel,offset,pick:setSel});state.current={data,sel,offset,pick:setSel};
  useEffect(()=>{fetch(api+"/api/orbit/",{signal:AbortSignal.timeout(45000)}).then(r=>{if(!r.ok)throw 0;return r.json()}).then((d:Data)=>{setData(d);setNote(Object.values(d).some(x=>!x.elements.length)?"Some orbit data is unavailable. Those orbits are illustrative.":"")}).catch(()=>setNote("Orbit data is unavailable. All orbits shown are illustrative."))},[api]);
  useEffect(()=>sessionStorage.setItem("eclora-orbit",sel),[sel]);
  useEffect(()=>{
    const el=host.current!,gl=new T.WebGLRenderer({antialias:true});el.appendChild(gl.domElement);gl.setSize(el.clientWidth,el.clientHeight);
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,el.clientWidth/el.clientHeight,.1,500),ctl=new OrbitControls(cam,gl.domElement);
    cam.position.set(0,8,18);
    try{const s=JSON.parse(sessionStorage.getItem("eclora-orbit-cam")!);if(s)cam.position.fromArray(s)}catch{}
    const earth=new T.Mesh(new T.SphereGeometry(5,64,48),new T.MeshBasicMaterial({map:new T.TextureLoader().load(gibs("BlueMarble_NextGeneration"))}));earth.name="earth";scene.add(earth);
    const dots=INFO.slice(0,-1).map(info=>{
      const color=info.id==="debris"?0xf97373:info.id==="moon"?0xcccccc:0x67e8f9;
      scene.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:128},(_,k)=>ring(info,k/64*Math.PI))),new T.LineBasicMaterial({color:0x2c3566})));
      return Array.from({length:info.id==="debris"?150:1},()=>{const m=new T.Mesh(new T.SphereGeometry(info.id==="moon"?.8:info.id==="debris"?.05:.16,10,8),new T.MeshBasicMaterial({color}));m.name=info.id;scene.add(m);return m})});
    ctl.minDistance=7;ctl.maxDistance=80;ctl.addEventListener("end",()=>sessionStorage.setItem("eclora-orbit-cam",JSON.stringify(cam.position.toArray())));
    const recs=new Map<any,any>(),ray=new T.Raycaster();
    el.onclick=e=>{const b=el.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);const h=ray.intersectObjects(scene.children.filter(o=>o.name&&o.visible))[0];if(h)state.current.pick(h.object.name)};
    const resize=()=>{gl.setSize(el.clientWidth,el.clientHeight);cam.aspect=el.clientWidth/el.clientHeight;cam.updateProjectionMatrix()};addEventListener("resize",resize);
    gl.setAnimationLoop(()=>{const{data,sel,offset}=state.current,date=new Date(Date.now()+offset*6e4);
      earth.rotation.y=gstime(date);
      INFO.slice(0,-1).forEach((info,n)=>{const els=data[info.id]?.elements||[];
        dots[n].forEach((m,k)=>{const el=els[k];m.scale.setScalar(sel===info.id?1.8:1);
          if(!el){m.visible=k===0;m.position.copy(ring(info,info.id==="moon"?date.getTime()/864e5/27.32*2*Math.PI:n));return}
          if(!recs.has(el))recs.set(el,json2satrec(el));
          const p=propagate(recs.get(el),date)?.position;m.visible=!!p&&typeof p!=="boolean";if(p&&typeof p!=="boolean")m.position.set(p.x*R,p.z*R,-p.y*R)})});
      ctl.update();gl.render(scene,cam)});
    return()=>{sessionStorage.setItem("eclora-orbit-cam",JSON.stringify(cam.position.toArray()));gl.setAnimationLoop(null);removeEventListener("resize",resize);ctl.dispose();gl.dispose();el.replaceChildren()};
  },[]);
  const info=INFO.find(x=>x.id===sel)||INFO[0],el=sel==="debris"?undefined:data[sel]?.elements[0];
  const period=el?1440/el.MEAN_MOTION:info.period,inc=el?el.INCLINATION:info.inc;
  const alt=el?Math.cbrt(398600.4418/(el.MEAN_MOTION*2*Math.PI/86400)**2)-6371:info.alt;
  return <section className="page orbit"><div ref={host} className="orbit-view" aria-label="3D orbit view"/>
    <div className="orbit-panel"><h2>Orbit Explorer</h2><p role="status">{note}</p>
      <input aria-label="Search orbital objects" placeholder="Search objects" value={q} onChange={e=>setQ(e.target.value)}/>
      <div className="row">{INFO.filter(x=>x.name.toLowerCase().includes(q.toLowerCase())).map(x=><button key={x.id} aria-pressed={x.id===sel} onClick={()=>setSel(x.id)}>{x.name}</button>)}</div>
      <h3>{info.name}</h3><p>{({"25544":"Crewed research laboratory","20580":"Ultraviolet, visible and near-infrared astronomy","48274":"Crewed research station","43013":"Weather and climate observation",debris:"Fragments of the 2009 Iridium–Cosmos collision",moon:"Earth’s natural satellite",earth:"Home planet"} as Record<string,string>)[sel]}</p><p>Operator: {info.op}<br/>Status (curated, December 2026): {info.status}
        {({"25544":"1998-11-20","20580":"1990-04-24","48274":"2021-04-29","43013":"2017-11-18"} as Record<string,string>)[sel]&&<><br/>Launched: {({"25544":"1998-11-20","20580":"1990-04-24","48274":"2021-04-29","43013":"2017-11-18"} as Record<string,string>)[sel]}</>}{el&&<><br/>Eccentricity: {el.ECCENTRICITY}<br/>Perigee / apogee altitude: {Math.round((alt+6371)*(1-el.ECCENTRICITY)-6371)} / {Math.round((alt+6371)*(1+el.ECCENTRICITY)-6371)} km<br/>International designator: {el.OBJECT_ID}</>}{sel!=="earth"&&<><br/>{sel==="moon"?"Average distance from Earth":"Mean altitude"}: about {Math.round(alt).toLocaleString()} km<br/>Orbital period: {sel==="moon"?"27.3 days":Math.round(period)+" minutes"}<br/>Inclination: {inc.toFixed(1)}°{sel==="moon"&&" to the ecliptic"}</>}</p>
      <p><small>{el?`Predicted position (SGP4) from CelesTrak orbit data dated ${el.EPOCH} UTC.`:sel==="debris"&&data.debris?.elements.length?`Predicted positions of up to 150 fragments from CelesTrak data fetched ${data.debris.fetched_at}. Figures above are approximate.`:sel==="earth"?"Static imagery.":"Illustrative orbit with approximate values. Not a real position."} No live telemetry is used.</small></p>
      <label>Predict ahead: {offset} minutes<input type="range" min="0" max="180" value={offset} onChange={e=>setOffset(+e.target.value)}/></label>
      <p><small>The Moon's distance and object sizes are not to scale.</small></p></div></section>;
}
