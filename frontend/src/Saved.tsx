import {useEffect,useState} from "react";
const read=():string[]=>{try{return JSON.parse(localStorage.getItem("eclora-saved")||"[]")}catch{return []}};
export function keep(name:string){localStorage.setItem("eclora-saved",JSON.stringify([...new Set([...read(),name])]));dispatchEvent(new Event("eclora-saved"))}
const token=()=>{let t=localStorage.getItem("eclora-token");if(!t){t=crypto.randomUUID();localStorage.setItem("eclora-token",t)}return t};
export default function Saved({api}:{api:string}){
  const[list,setList]=useState(read),[msg,setMsg]=useState("");
  useEffect(()=>{const f=()=>setList(read());addEventListener("eclora-saved",f);return()=>removeEventListener("eclora-saved",f)},[]);
  const save=async()=>{dispatchEvent(new Event("pagehide"));
    const view=Object.fromEntries(Object.keys(sessionStorage).filter(k=>k.startsWith("eclora-")&&k!=="eclora-user").map(k=>[k,sessionStorage.getItem(k)]));
    try{const r=await fetch(`${api}/api/state/${token()}/`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({view,discoveries:read()})});if(!r.ok)throw 0;setMsg("View saved.")}catch{setMsg("Couldn’t save. Check that the server is running.")}};
  const restore=async()=>{try{const r=await fetch(`${api}/api/state/${token()}/`);if(!r.ok)throw 0;const d=await r.json();
      // Remount from the stored values: stop the unload handlers from overwriting them.
      addEventListener("pagehide",()=>Object.entries(d.view as Record<string,string>).forEach(([k,v])=>sessionStorage.setItem(k,v)),{once:true});location.assign("/")}catch{setMsg("There is no saved view to restore.")}};
  return <details className="saved"><summary>Saved</summary><button onClick={save}>Save this view</button> <button onClick={restore}>Restore saved view</button>
    <p role="status">{msg}</p>{list.length?<ul>{list.map(n=><li key={n}>{n}</li>)}</ul>:<p>No saved discoveries yet.</p>}</details>;
}
