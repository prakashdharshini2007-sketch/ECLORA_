import {useEffect,useRef,useState} from "react";
type Item={label:string;hint:string;run:()=>void};
// Quick jump: Ctrl+K (or Cmd+K) to any section or catalogue entry.
export default function Palette({items}:{items:Item[]}){
  const[open,setOpen]=useState(false),[q,setQ]=useState(""),[at,setAt]=useState(0),box=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setOpen(o=>!o)}};addEventListener("keydown",key);return()=>removeEventListener("keydown",key)},[]);
  useEffect(()=>{if(open){setQ("");setAt(0);box.current?.showModal()}else box.current?.close()},[open]);
  const list=items.filter(i=>i.label.toLowerCase().includes(q.toLowerCase())).slice(0,8);
  const run=(i?:Item)=>{if(!i)return;setOpen(false);i.run()};
  useEffect(()=>{document.getElementById("pal-"+at)?.scrollIntoView({block:"nearest"})},[at]);
  return <><button className="jump" onClick={()=>setOpen(true)}>Quick jump <kbd>Ctrl K</kbd></button>
    <dialog ref={box} className="palette" aria-label="Quick jump" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===box.current)setOpen(false)}}>
      <input autoFocus aria-label="Jump to" placeholder="Go to a section, planet, mission or article" value={q} onChange={e=>{setQ(e.target.value);setAt(0)}}
        onKeyDown={e=>{if(e.key==="ArrowDown"){e.preventDefault();setAt(Math.min(at+1,list.length-1))}if(e.key==="ArrowUp"){e.preventDefault();setAt(Math.max(at-1,0))}if(e.key==="Enter")run(list[at])}}/>
      {list.map((i,n)=><button id={"pal-"+n} key={i.label+i.hint} aria-current={n===at} onMouseEnter={()=>setAt(n)} onClick={()=>run(i)}>{i.label}<small>{i.hint}</small></button>)}
      {!list.length&&<p>No match. Try the search bar for cities and coordinates.</p>}
    </dialog></>;
}
