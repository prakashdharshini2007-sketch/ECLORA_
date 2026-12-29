import {useEffect,useRef} from "react";
import * as T from "three";
import {EffectComposer} from "three/examples/jsm/postprocessing/EffectComposer.js";
import {RenderPass} from "three/examples/jsm/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "three/examples/jsm/postprocessing/OutputPass.js";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {COSMIC_LEVELS,COSMIC_LABELS,CosmicLevel} from "./CosmicHierarchy";
export type Mode="galaxy"|"solar"|"earth";
export type Place={name:string;lat:number;lng:number};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export const vec=(lat:number,lng:number,r:number)=>{const a=lat*Math.PI/180,o=lng*Math.PI/180;return new T.Vector3(r*Math.cos(a)*Math.cos(o),r*Math.sin(a),-r*Math.cos(a)*Math.sin(o))};
export function sunDirection(d=new Date()){
  const day=(d.getTime()-Date.UTC(d.getUTCFullYear(),0,0))/864e5;
  const declination=-23.44*Math.cos(2*Math.PI*(day-172)/365);
  const utcHours=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;
  const subsolarLongitude=(12-utcHours)*15;
  return vec(declination,subsolarLongitude,1);
}
// Static NASA GIBS layers; see THIRD_PARTY_LICENSES.md for the acknowledgement.
export const gibs=(layer:string)=>`https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=${layer}&STYLES=&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=2048&HEIGHT=1024&FORMAT=image/jpeg`;
const PLANETS=["Mercury","Venus","Earth","Mars","Jupiter","Saturn","Uranus","Neptune"];
const COLORS=[0x999999,0xe3bb76,0x3b82f6,0xc1440e,0xc99c6b,0xe2cd9c,0x8fd8e0,0x4169e1];
// Original procedural art: an impression of each world, not a photograph or map.
const LOOK:Record<string,[string[],number]>={Mercury:[["#8d8780","#6f6a66","#a49d94"],700],Venus:[["#e8cf9a","#d9b377","#f0dcae"],60],Earth:[["#1f5f99","#2a6f4e","#1a4f85"],250],Mars:[["#b5532f","#8f3d24","#cf7248"],350],
  Jupiter:[["#d8c3a5","#a9794f","#eadfc8","#b98c64"],0],Saturn:[["#e3cf9f","#c9ae7b","#efe0b8"],0],Uranus:[["#a6dde0","#97d2d8"],0],Neptune:[["#3f66c9","#4f7be0","#355ab4"],0],moon:[["#b9b6b0","#97948f","#cbc8c2"],500]};
function canvasTexture(w:number,h:number,draw:(x:CanvasRenderingContext2D)=>void){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d")!);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function surface(name:string){const[colors,spots]=LOOK[name]||LOOK.moon;return canvasTexture(512,256,x=>{
  x.fillStyle=colors[0];x.fillRect(0,0,512,256);
  if(!spots)for(let y=0;y<256;){const h=4+Math.random()*18;x.fillStyle=colors[Math.floor(Math.random()*colors.length)];x.globalAlpha=.8;x.fillRect(0,y,512,h);y+=h}
  for(let i=0;i<spots;i++){x.globalAlpha=.15+Math.random()*.3;x.fillStyle=colors[1+i%(colors.length-1)];x.beginPath();x.ellipse(Math.random()*512,Math.random()*256,2+Math.random()**3*40,2+Math.random()**3*22,0,0,7);x.fill()}})}
const soft=(inner:string,outer:string)=>canvasTexture(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,inner);g.addColorStop(.25,outer);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,128,128)});
export default function Scene({mode,place,layer,at,focus,level,focusPlanet,onPick,onLevelChange,onFirstInteraction,onPlacePick}:{at:number|null;layer:string;focus?:string;mode:Mode;place?:Place;level:CosmicLevel;focusPlanet:string;onPick:(n:string,open:boolean)=>void;onLevelChange:(l:CosmicLevel,planet?:string)=>void;onFirstInteraction:()=>void;onPlacePick:(p:Place,level:"country"|"city")=>void}){
  const host=useRef<HTMLDivElement>(null),api=useRef<{set:(m:Mode,p?:Place)=>void;layer:(l:string)=>void;focus:(n?:string)=>void;hierarchy:(l:CosmicLevel)=>void}>();
  const time=useRef(at);time.current=at;
  const pick=useRef(onPick);pick.current=onPick;
  const requestedLevel=useRef(onLevelChange);requestedLevel.current=onLevelChange;
  const firstInteraction=useRef(onFirstInteraction);firstInteraction.current=onFirstInteraction;
  const planetFocus=useRef(focusPlanet);planetFocus.current=focusPlanet;
  const placeRef=useRef(place);placeRef.current=place;
  const placePick=useRef(onPlacePick);placePick.current=onPlacePick;
  useEffect(()=>{
    const el=host.current!,gl=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
    gl.setPixelRatio(Math.min(devicePixelRatio,1.5));el.appendChild(gl.domElement);
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.1,2000),ctl=new OrbitControls(cam,gl.domElement);
    ctl.enableDamping=true;ctl.dampingFactor=.075;ctl.enablePan=true;ctl.screenSpacePanning=true;ctl.zoomToCursor=true;
    ctl.zoomSpeed=.45;ctl.rotateSpeed=.42;ctl.panSpeed=.36;
    ctl.mouseButtons={LEFT:T.MOUSE.PAN,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.ROTATE};
    ctl.touches={ONE:T.TOUCH.PAN,TWO:T.TOUCH.DOLLY_ROTATE};
    // Bloom makes stars and the Sun glow. Skipped on Earth (keeps the map legible) and on small screens (speed).
    gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=.85;
    const composer=el.clientWidth<650?undefined:new EffectComposer(gl);
    if(composer){composer.addPass(new RenderPass(scene,cam));composer.addPass(new UnrealBloomPass(new T.Vector2(512,512),.28,.25,.8));composer.addPass(new OutputPass())}
    const dotMap=soft("#fff","rgba(255,255,255,.7)");
    const glowSprite=(size:number,color:string,parent:T.Object3D)=>{const s=new T.Sprite(new T.SpriteMaterial({map:soft("#ffffff",color),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.setScalar(size);s.raycast=()=>{};parent.add(s);return s};
    const cloud=(n:number,spread:number,size:number,color:number,opacity=.55)=>{
      const p=new Float32Array(n*3);
      for(let i=0;i<n;i++){const r=Math.random()**.6*spread,a=r*.05+(i%4)*Math.PI/2+Math.random()*.8;p.set([Math.cos(a)*r,(Math.random()-.5)*spread*.15,Math.sin(a)*r],i*3)}
      const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));
      return new T.Points(g,new T.PointsMaterial({map:dotMap,size:size*1.8,color,transparent:true,opacity,depthWrite:false}))};
    const spiralStars=(count:number,radius:number)=>{
      const positions=new Float32Array(count*3),colors=new Float32Array(count*3),sizes=new Float32Array(count),arms=4;
      const palette=[new T.Color("#a9c8ff"),new T.Color("#dce8ff"),new T.Color("#ffe2b7"),new T.Color("#ffb27b")];
      for(let i=0;i<count;i++){
        const r=Math.sqrt(Math.random())*radius,arm=i%arms;
        const a=arm*Math.PI*2/arms+r*.075+(Math.random()-.5)*.42;
        const x=Math.cos(a)*r+(Math.random()-.5)*2.5,y=(Math.random()-.5)*(1.2+r*.018),z=Math.sin(a)*r+(Math.random()-.5)*2.5;
        positions.set([x,y,z],i*3);
        const c=palette[Math.random()<.58?0:Math.random()<.65?1:Math.random()<.7?2:3].clone().multiplyScalar(.65+Math.random()*.55);
        colors.set([c.r,c.g,c.b],i*3);sizes[i]=Math.random()<.012?2.5+Math.random()*1.8:.55+Math.random()*1.15;
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute("position",new T.BufferAttribute(positions,3));
      geometry.setAttribute("color",new T.BufferAttribute(colors,3));
      geometry.setAttribute("starSize",new T.BufferAttribute(sizes,1));
      const material=new T.ShaderMaterial({uniforms:{map:{value:dotMap}},vertexShader:"attribute float starSize;attribute vec3 color;varying vec3 vColor;void main(){vColor=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(starSize*220.0/max(1.0,-mv.z),.8,9.0);gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform sampler2D map;varying vec3 vColor;void main(){vec4 dot=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vColor,dot.a*.78);}",transparent:true,depthWrite:false,blending:T.AdditiveBlending});
      return new T.Points(geometry,material);
    };
    const makeLabel=(text:string,parent:T.Object3D,position:T.Vector3,size=3)=>{
      const c=document.createElement("canvas");c.width=1024;c.height=128;
      const x=c.getContext("2d")!;x.font="600 42px system-ui";x.textAlign="center";x.fillStyle="#e8ecff";x.shadowColor="#050714";x.shadowBlur=12;x.fillText(text,512,80);
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
      const material=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,opacity:0});
      const sprite=new T.Sprite(material);sprite.scale.set(size*4,size*.85,1);sprite.position.copy(position);parent.add(sprite);return sprite;
    };
    const outerRoot=new T.Group();scene.add(outerRoot);
    const outerGroups=new Map<CosmicLevel,T.Group>();
    const addFilaments=(group:T.Group,count:number,radius:number,color:number)=>{
      const positions=new Float32Array(count*3),lines:number[]=[];
      for(let i=0;i<count;i++){
        const arm=i%24,t=Math.random(),r=Math.pow(t,.82)*radius,a=arm*Math.PI/12+r*.025+(Math.random()-.5)*.09;
        const wobble=(Math.random()-.5)*radius*.045;
        positions.set([Math.cos(a)*r+wobble,(Math.random()-.5)*radius*.055,Math.sin(a)*r+wobble],i*3);
      }
      for(let arm=0;arm<24;arm++){
        const a=arm*Math.PI/12;
        const curve=new T.CatmullRomCurve3([
          new T.Vector3(0,0,0),new T.Vector3(Math.cos(a)*radius*.3,radius*.08,Math.sin(a)*radius*.3),
          new T.Vector3(Math.cos(a+.15)*radius*.65,-radius*.04,Math.sin(a+.15)*radius*.65),
          new T.Vector3(Math.cos(a+.25)*radius,0,Math.sin(a+.25)*radius)
        ]);
        const pts=curve.getPoints(24);for(let i=1;i<pts.length;i++)lines.push(...pts[i-1].toArray(),...pts[i].toArray());
      }
      const dots=new T.BufferGeometry();dots.setAttribute("position",new T.BufferAttribute(positions,3));
      group.add(new T.Points(dots,new T.PointsMaterial({map:dotMap,size:1.6,color,transparent:true,opacity:.48,depthWrite:false})));
      const strands=new T.BufferGeometry();strands.setAttribute("position",new T.Float32BufferAttribute(lines,3));
      group.add(new T.LineSegments(strands,new T.LineBasicMaterial({color,transparent:true,opacity:.24,depthWrite:false})));
    };
    const makeOuter=(which:CosmicLevel)=>{
      const group=new T.Group();group.name=COSMIC_LABELS[which];outerRoot.add(group);outerGroups.set(which,group);
      if(which==="observable-universe"){
        const shell=new T.Mesh(new T.SphereGeometry(86,36,24),new T.MeshBasicMaterial({color:0x52699a,wireframe:true,transparent:true,opacity:.12,depthWrite:false}));
        group.add(shell);addFilaments(group,2600,78,0x93aaff);
        for(let i=0;i<32;i++){const a=i*2.4,r=22+(i%7)*7,p=new T.Mesh(new T.SphereGeometry(.65+(i%3)*.25,8,6),new T.MeshBasicMaterial({color:i%3===0?0xffd5a1:0xaac7ff}));p.position.set(Math.cos(a)*r,Math.sin(a*.7)*18,Math.sin(a)*r);group.add(p)}
      }else if(which==="cosmic-web"){
        addFilaments(group,3400,82,0x91baff);
        for(let i=0;i<10;i++){const a=i*Math.PI/5,r=25+(i%4)*11,p=glowSprite(12,"rgba(125,170,255,.35)",group);p.position.set(Math.cos(a)*r,(i%3-1)*12,Math.sin(a)*r)}
      }else if(which==="laniakea"){
        addFilaments(group,2400,68,0x82c9ff);
        for(let i=0;i<8;i++){const a=i*Math.PI/4,p=glowSprite(16,"rgba(255,195,130,.48)",group);p.position.set(Math.cos(a)*28,(i%3-1)*8,Math.sin(a)*28)}
        makeLabel("LANIAKEA",group,new T.Vector3(0,16,0),8);
      }else if(which==="virgo"){
        addFilaments(group,1500,52,0xaecbff);
        for(let i=0;i<180;i++){const a=i*2.399,r=Math.sqrt(i/180)*48,p=new T.Mesh(new T.SphereGeometry(.25+(i%5)*.08,6,5),new T.MeshBasicMaterial({color:i%7===0?0xffd8ad:0xa9c8ff}));p.position.set(Math.cos(a)*r,(Math.random()-.5)*12,Math.sin(a)*r);group.add(p)}
        makeLabel("VIRGO CLUSTER",group,new T.Vector3(0,15,0),8);
      }else if(which==="local-group"){
        const galaxies:[string,number,number,number,number][]=[["Milky Way",-27,0,2,0x8db7ff],["Andromeda Galaxy",24,2,-4,0xffd29e],["Triangulum Galaxy",7,-8,29,0xa5c7ff],["Large Magellanic Cloud",-5,5,16,0xffc28e],["Small Magellanic Cloud",-13,-3,20,0xffdcad]];
        galaxies.forEach(([name,x,y,z,color])=>{const s=glowSprite(name==="Milky Way"?16:11,`#${Number(color).toString(16).padStart(6,"0")}66`,group);s.position.set(x,y,z);const marker=new T.Mesh(new T.SphereGeometry(name==="Milky Way"?3:1.8,12,8),new T.MeshBasicMaterial({color}));marker.name=name;marker.position.set(x,y,z);group.add(marker);makeLabel(name,group,new T.Vector3(x,y+5,z),3.2)});
      }
      return group;
    };
    const ensureOuter=(which:CosmicLevel)=>outerGroups.get(which)||makeOuter(which);
    const initialOuter=COSMIC_LEVELS.indexOf(level)<5?ensureOuter(level):undefined;
    if(initialOuter)initialOuter.visible=true;
    const galaxy=new T.Group(),solar=new T.Group(),earth=new T.Group();
    galaxy.visible=level==="milky-way"||level==="solar-system"||level==="planet";
    earth.visible=level==="earth"||level==="country"||level==="city";
    const sunLocation=new T.Vector3(0,0,47.3);solar.position.copy(sunLocation);solar.scale.setScalar(.0001);solar.visible=false;galaxy.add(solar);
    const solarView=()=>sunLocation.clone().add(cam.aspect<.8?new T.Vector3(0,56,128):new T.Vector3(0,27,58));
    const spin=spiralStars(18000,90);galaxy.add(spin,cloud(2200,13,.85,0xffd2a0,.18));
    const dust=cloud(2600,78,.75,0x080c1a,.72);dust.renderOrder=2;galaxy.add(dust);
    const sky=cloud(3000,700,1.2,0xb7c9f8,.6);    scene.add(sky,galaxy,earth);
    const galaxyLabels=[
      {sprite:makeLabel("MILKY WAY",galaxy,new T.Vector3(0,18,0),12),near:165,far:300},
      {sprite:makeLabel("SAGITTARIUS A*  ·  GALACTIC CENTRE",galaxy,new T.Vector3(0,5,0),10),near:65,far:145},
      {sprite:makeLabel("ORION ARM",galaxy,new T.Vector3(0,5,30),7),near:45,far:100},
      {sprite:makeLabel("SOLAR SYSTEM  ·  26,000 LIGHT-YEARS FROM THE CENTRE",galaxy,sunLocation.clone().add(new T.Vector3(0,3,0)),10),near:25,far:110}
    ];
    const ball=(name:string,r:number,color:number,parent:T.Object3D)=>{const m=new T.Mesh(new T.SphereGeometry(r,24,16),new T.MeshBasicMaterial({color}));m.name=name;parent.add(m);return m};
    const namedStars=["Sirius","Betelgeuse","Vega","Polaris"];
    const namedStarLabels:T.Sprite[]=[];
    namedStars.forEach((n,i)=>{const star=ball(n,.38,[0xcfe0ff,0xff9966,0xffffff,0xfff1c1][i],galaxy);glowSprite(2.4,["rgba(150,180,255,.45)","rgba(255,130,70,.45)","rgba(210,225,255,.45)","rgba(255,225,150,.45)"][i],star);star.position.copy(sunLocation).add(new T.Vector3([-2.8,4.2,1.8,-1.3][i],[.2,1.8,-.4,1.1][i],[1.2,-2.1,2.7,-3.3][i]));namedStarLabels.push(makeLabel(n,galaxy,star.position.clone().add(new T.Vector3(0,.8,0)),3.5))});
    const solarPin=ball("Solar System — You are here",.8,0x67e8f9,galaxy);solarPin.position.copy(sunLocation);
    glowSprite(4,"rgba(103,232,249,.42)",solarPin);
    const sun=ball("Sun",3,0xffd27a,solar);glowSprite(14,"rgba(255,170,60,.55)",sun);
    solar.add(new T.AmbientLight(0x8090c0,.35),new T.PointLight(0xfff2dd,3,0,0));
    glowSprite(22,"rgba(200,170,255,.16)",galaxy);
    const planetMaps:Record<string,string>={Mercury:"mercury",Venus:"venus_surface",Mars:"mars",Jupiter:"jupiter",Saturn:"saturn",Uranus:"uranus",Neptune:"neptune"};
    const tex=new T.TextureLoader(),queuedTextures:{solar:(()=>void)[];earth:(()=>void)[]}={solar:[],earth:[]},startedTextures={solar:false,earth:false};
    const startTextures=(kind:"solar"|"earth")=>{if(startedTextures[kind])return;startedTextures[kind]=true;queuedTextures[kind].forEach(load=>load());queuedTextures[kind]=[]};
    const loadTexture=(file:string,loaded:(t:T.Texture)=>void,kind:"solar"|"earth"="solar")=>{
      const request=()=>{const local=`${import.meta.env.BASE_URL}textures/${file}`;
        tex.load(local,t=>{t.colorSpace=T.SRGBColorSpace;loaded(t)},undefined,()=>tex.load(`https://www.solarsystemscope.com/textures/download/${file}`,t=>{t.colorSpace=T.SRGBColorSpace;loaded(t)}))};
      if(startedTextures[kind])request();else queuedTextures[kind].push(request);
    };
    const lit=(m:T.Mesh,name:string)=>{const material=new T.MeshStandardMaterial({map:surface(name),roughness:1});m.material=material;const file=planetMaps[name]|| (name==="moon"?"moon":"");if(file)loadTexture(`2k_${file}.jpg`,t=>{material.map=t;material.needsUpdate=true});return m};
    const planets=PLANETS.map((n,i)=>{const r=6+i*3.5;const ring=new T.Mesh(new T.RingGeometry(r-.03,r+.03,128),new T.MeshBasicMaterial({color:0x2c3566,side:T.DoubleSide}));ring.rotation.x=Math.PI/2;solar.add(ring);const body=lit(ball(n,[.55,.8,.85,.65,2,1.7,1.15,1.1][i],COLORS[i],solar),n);if(n==="Saturn"){const srMat=new T.MeshBasicMaterial({color:0xcdb98a,side:T.DoubleSide,transparent:true,opacity:.72});const sr=new T.Mesh(new T.RingGeometry(2.2,3.4,96),srMat);sr.rotation.x=1.25;body.add(sr);loadTexture("2k_saturn_ring_alpha.png",t=>{srMat.map=t;srMat.needsUpdate=true})}return{m:body,r,a:i*2,s:.03/(i+1)}});
    const dwarfs=["Ceres","Pluto"].map((n,i)=>{const body=ball(n,i?0.42:0.32,i?0xaaa9b7:0x8f8b82,solar);body.position.set(i?35:22,0,i?0:1);return body});
    const flat=(r:number,g:number,b:number)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t};
    // Plain colours stay in place if the texture host can't be reached.
    const u={day:{value:flat(30,80,140) as T.Texture},night:{value:flat(6,12,30) as T.Texture},sun:{value:sunDirection()},sat:{value:null as T.Texture|null},useSat:{value:0}};
    loadTexture("2k_earth_daymap.jpg",t=>u.day.value=t,"earth");
    loadTexture("2k_earth_nightmap.jpg",t=>u.night.value=t,"earth");
    let earthBordersStarted=false;
    const startEarthBorders=()=>{if(earthBordersStarted)return;earthBordersStarted=true;
      type BorderGeometry={coordinates:number[][][]};
      type BorderMap={objects:{countries:unknown}};
      const topo=import("topojson-client") as Promise<{mesh:(topology:unknown,object:unknown)=>BorderGeometry}>;
      const atlas=import("world-atlas/countries-110m.json") as Promise<{default:BorderMap}>;
      Promise.all([topo,atlas]).then(([{mesh},{default:world}])=>{
        const edges:T.Vector3[]=[];
        mesh(world,world.objects.countries).coordinates.forEach(l=>l.slice(1).forEach((b,i)=>edges.push(vec(l[i][1],l[i][0],10.03),vec(b[1],b[0],10.03))));
        earth.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(edges),new T.LineBasicMaterial({color:0x67e8f9,transparent:true,opacity:.35})));
      }).catch(e=>console.error("Could not load Earth borders",e))};
    let earthSatelliteStarted=false;
    const startEarthMaps=()=>{startTextures("earth");startEarthBorders();if(earthSatelliteStarted)return;earthSatelliteStarted=true;
      tex.load(gibs("BlueMarble_NextGeneration"),t=>u.day.value=t);tex.load(gibs("VIIRS_CityLights_2012"),t=>u.night.value=t)};
    const earthVertexShader="varying vec2 v; varying vec3 n; void main(){v=uv;n=normalize(normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
    const earthFragmentShader="uniform sampler2D day,night,sat;uniform float useSat;uniform vec3 sun;varying vec2 v;varying vec3 n;void main(){float d=dot(normalize(n),normalize(sun));vec3 c=mix(texture2D(night,v).rgb,texture2D(day,v).rgb,smoothstep(-.18,.22,d));gl_FragColor=vec4(mix(c,texture2D(sat,v).rgb,texture2D(sat,v).a*useSat),1.);}";
    const earthGlobe=new T.Mesh(
      new T.SphereGeometry(10,96,64),
      new T.ShaderMaterial({uniforms:u,vertexShader:earthVertexShader,fragmentShader:earthFragmentShader})
    );
    earthGlobe.name="Earth";
    earthGlobe.rotation.z=-23.44*Math.PI/180;
    earth.add(earthGlobe);
    earth.add(new T.Mesh(new T.SphereGeometry(10.6,64,48),new T.ShaderMaterial({side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:"varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec3 n;void main(){float i=pow(max(-n.z,0.)*3.,2.);gl_FragColor=vec4(.3,.6,1.,min(i,.6));}"})));
    const moons=([["Moon",2,1.4,.8],["Phobos",3,1,1.6],["Deimos",3,1.5,.9],["Io",4,1.7,1.4],["Europa",4,2.2,1.1],["Ganymede",4,2.7,.8],["Callisto",4,3.2,.5],["Enceladus",5,1.8,1],["Titan",5,2.6,.6]] as const).map(([n,i,r,s])=>({m:lit(ball(n,.22,0xcccccc,planets[i].m),"moon"),r:r+(i===5?1.6:i===4?.7:0),s}));
    const belt=cloud(1500,1,.12,0x9c8f7a),bp=belt.geometry.attributes.position;
    for(let i=0;i<bp.count;i++){const a=Math.random()*7,r=18+Math.random()*1.5;bp.setXYZ(i,Math.cos(a)*r,(Math.random()-.5)*.6,Math.sin(a)*r)}
    belt.name="Asteroid belt";solar.add(belt);
    const comet=ball("Comet",.4,0xbfe9ff,solar),tail=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0x67e8f9}));solar.add(tail);
    const hole=ball("Black Hole",1.3,0x020206,galaxy);hole.position.set(0,0,0);
    const disk=new T.Mesh(new T.TorusGeometry(3.4,.45,2,96),new T.MeshBasicMaterial({color:0xffa94d,transparent:true,opacity:.48,depthWrite:false}));disk.rotation.x=1.25;hole.add(disk);
    const holeLabel=makeLabel("SAGITTARIUS A*  ·  CENTRAL BLACK HOLE",galaxy,new T.Vector3(0,4,0),8);
    const neb=new T.Group();neb.name="Orion Nebula";neb.position.copy(sunLocation).add(new T.Vector3(2.1,0,-1.1));galaxy.add(neb);
    const nebulaClouds=[0x8062c7,0x4778a8,0xb85d91,0x596fba].map((c,i)=>{const p=cloud(1700,13-i*1.5,.75,c,.22);p.position.set((i-1.5)*.8,(i%2?1:-1)*.65,0);p.rotation.y=i*.72;neb.add(p);return p});
    const nebulaDust=cloud(850,10,.55,0x08070d,.82);nebulaDust.position.set(.4,0,.7);neb.add(nebulaDust);
    const nebHit=ball("Orion Nebula",1,0x180f27,neb);(nebHit.material as T.MeshBasicMaterial).transparent=true;(nebHit.material as T.MeshBasicMaterial).opacity=.035;(nebHit.material as T.MeshBasicMaterial).depthWrite=false;
    const trapezium=new T.Group();trapezium.name="Trapezium Cluster";trapezium.position.set(.3,.7,1.4);neb.add(trapezium);
    [[0xffffff,0,0,0],[0xd8e8ff,1.2,.35,.4],[0xffe6c6,-.8,-.4,.7],[0xe4f0ff,.45,-.75,-.5]].forEach(([c,x,y,z],i)=>{
      const star=ball(i===0?"Trapezium Cluster":`Trapezium star ${i+1}`,.2,c,trapezium);star.position.set(x,y,z);glowSprite(1.3,"rgba(220,232,255,.32)",star);
    });
    const nebulaLabel=makeLabel("ORION NEBULA  ·  M42",neb,new T.Vector3(0,9,0),6);
    const addScreenLabel=(text:string)=>{const node=document.createElement("span");node.className="world-label";node.textContent=text;node.hidden=true;el.appendChild(node);return node};
    const hierarchyLabel=addScreenLabel(COSMIC_LABELS[level]);
    const screenLabels=[
      {node:addScreenLabel("MILKY WAY"),point:()=>new T.Vector3(0,18,0),near:110,far:520,mode:"galaxy"},
      {node:addScreenLabel("SAGITTARIUS A*  ·  CENTRAL BLACK HOLE"),point:()=>hole.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,4,0)),near:15,far:130,mode:"galaxy"},
      {node:addScreenLabel("SOLAR SYSTEM  ·  26,000 LIGHT-YEARS FROM THE CENTRE"),point:()=>sunLocation.clone().add(new T.Vector3(0,4,0)),near:12,far:440,mode:"both"},
      {node:addScreenLabel("ORION NEBULA  ·  M42"),point:()=>neb.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,10,0)),near:0,far:120,mode:"galaxy"},
      ...namedStars.map(n=>({node:addScreenLabel(n),point:()=>galaxy.getObjectByName(n)?.getWorldPosition(new T.Vector3())||new T.Vector3(),near:0,far:55,mode:"galaxy"})),
      {node:addScreenLabel("SUN"),point:()=>sun.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,5,0)),near:0,far:165,mode:"solar"},
      ...planets.map(p=>({node:addScreenLabel(p.m.name),point:()=>p.m.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,2,0)),near:0,far:165,mode:"solar"})),
      ...dwarfs.map(p=>({node:addScreenLabel(p.name),point:()=>p.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,2,0)),near:0,far:165,mode:"solar"}))
    ];
    const names:Record<string,T.Group>={};let labelsStarted=false;
    const startEarthLabels=()=>{if(labelsStarted)return;labelsStarted=true;
      fetch(`${import.meta.env.BASE_URL}labels.json`).then(r=>{if(!r.ok)throw Error(`Earth labels returned ${r.status}`);return r.json()})
        .then(d=>Object.entries(d as Record<string,[string,number,number][]>).forEach(([kind,rows])=>{const g=names[kind]=new T.Group();earth.add(g);
          rows.forEach(([n,lat,lng])=>{const c=document.createElement("canvas");c.width=256;c.height=32;const x=c.getContext("2d")!;x.font=kind==="country"?"600 20px system-ui":"17px system-ui";x.textAlign="center";x.fillStyle=kind==="city"?"#67e8f9":"#e8ecff";x.fillText(n,128,22);
            const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),sizeAttenuation:false,depthWrite:false}));sp.name=n;sp.userData={kind,lat,lng};sp.scale.set(kind==="city"?.11:.16,kind==="city"?0.018:.022,1);sp.position.copy(vec(lat,lng,10.25));g.add(sp)})}))
        .catch(e=>console.error("Could not load Earth labels",e))};
    const glow=cloud(60,2.5,.18,0xffffff);glow.visible=false;scene.add(glow);
    const home=(spin.geometry.attributes.position.array as Float32Array).slice();let moved=false;
    const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentLevel=level,selectedPlanet=focusPlanet;
    let goal:T.Vector3|undefined,focusTarget:T.Vector3|undefined,seen=sessionStorage.getItem("eclora-focus");
    let transition:{fromCamera:T.Vector3;toCamera:T.Vector3;fromTarget:T.Vector3;toTarget:T.Vector3;fromScale:number;toScale:number;start:number;duration:number;to:Mode}|null=null;
    let hierarchyTransition:{from:T.Group;to:T.Group;fromCamera:T.Vector3;toCamera:T.Vector3;fromTarget:T.Vector3;toTarget:T.Vector3;start:number;duration:number}|null=null;
    let autoRequested=false;
    const pin=ball("pin",.18,0x67e8f9,earth);
    const meteor=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(8,3,0)]),new T.LineBasicMaterial({color:0xbfe9ff}));meteor.visible=false;scene.add(meteor);
    const key=(m:Mode)=>"eclora-cam-v2-"+m;
    let cur:Mode|undefined,lastPlace="";
    const galaxyView=()=>{const d=cam.aspect<.8?140:120;return new T.Vector3(0,d*.32,d)};
    const outerDistances=[220,178,136,96,59];
    const viewFor=(l:CosmicLevel)=>COSMIC_LEVELS.indexOf(l)<5
      ?new T.Vector3(0,outerDistances[COSMIC_LEVELS.indexOf(l)]*.32,outerDistances[COSMIC_LEVELS.indexOf(l)])
      :l==="milky-way"?galaxyView():new T.Vector3(0,0,0);
    const outerView=()=>viewFor(currentLevel);
    const sceneFor=(l:CosmicLevel)=>COSMIC_LEVELS.indexOf(l)<5?ensureOuter(l):l==="milky-way"?galaxy:undefined;
    const updateVisibility=()=>{
      outerGroups.forEach((g,l)=>{g.visible=l===currentLevel});galaxy.visible=currentLevel==="milky-way"||cur==="solar";
      solar.visible=cur==="solar";earth.visible=cur==="earth";
    };
    const save=()=>{if(cur)sessionStorage.setItem(key(cur),JSON.stringify([(goal||cam.position).toArray(),ctl.target.toArray()]))};
    const hierarchy=(next:CosmicLevel)=>{
      if(next!=="planet")selectedPlanet=planetFocus.current;
      if(next===currentLevel)return;
      const previous=currentLevel,fromIndex=COSMIC_LEVELS.indexOf(previous),toIndex=COSMIC_LEVELS.indexOf(next);
      currentLevel=next;autoRequested=false;transition=null;goal=undefined;focusTarget=undefined;
      if(next==="solar-system"||next==="planet")startTextures("solar");
      if(next==="earth"||next==="country"||next==="city"){startEarthMaps();startEarthLabels()}
      if(fromIndex<6&&toIndex<6){
        const from=sceneFor(previous),to=sceneFor(next);
        if(from&&to){
          from.visible=true;to.visible=true;from.scale.setScalar(1);to.scale.setScalar(.02);
          const toCamera=viewFor(next);
          hierarchyTransition={from,to,fromCamera:cam.position.clone(),toCamera,fromTarget:ctl.target.clone(),toTarget:new T.Vector3(),start:performance.now(),duration:still?1:1350};
        }
      }else if(next==="planet"&&cur==="solar"){
        const object=solar.getObjectByName(selectedPlanet)||planets.find(p=>p.m.name===selectedPlanet)?.m||sun;
        focusTarget=object.getWorldPosition(new T.Vector3());goal=focusTarget.clone().add(new T.Vector3(0,4,14));
      }else if(next==="solar-system"&&cur==="solar"){
        focusTarget=sunLocation.clone();goal=solarView();
      }else if(next==="earth"&&cur==="earth"){
        focusTarget=earth.position.clone();goal=earth.position.clone().add(new T.Vector3(0,5,28));
      }else if((next==="country"||next==="city")&&cur==="earth"){
        const p=lastPlace?placeRef.current:undefined,target=p?earth.position.clone().add(vec(p.lat,p.lng,0)):ctl.target.clone();
        focusTarget=earth.position.clone();goal=p?earth.position.clone().add(vec(p.lat,p.lng,next==="country"?18:13)):target.clone().add(new T.Vector3(0,0,next==="country"?18:13));
      }else updateVisibility();
    };
    api.current={set(m,p){
      if(m!==cur){
        const previous=cur;save();cur=m;autoRequested=false;goal=undefined;focusTarget=undefined;
        const blend=(previous==="galaxy"&&m==="solar")||(previous==="solar"&&m==="galaxy")||(previous==="solar"&&m==="earth")||(previous==="earth"&&m==="solar")||(previous==="galaxy"&&m==="earth")||(previous==="earth"&&m==="galaxy");
        const saved=sessionStorage.getItem(key(m));
        let destination:T.Vector3,target:T.Vector3;
        if(cur==="earth"){
          const earthPlanet=planets.find(x=>x.m.name==="Earth")!.m;earth.position.copy(sunLocation).add(earthPlanet.position);
        }
        if(m==="earth"){destination=earth.position.clone().add(new T.Vector3(0,5,28));target=earth.position.clone()}
        else if(m==="solar"){destination=solarView();target=sunLocation.clone()}
        else if(COSMIC_LEVELS.indexOf(currentLevel)<5){destination=outerView();target=new T.Vector3()}
        else{destination=galaxyView();target=new T.Vector3()}
        if(saved&&m!=="earth"&&previous!==undefined){const[c,t]=JSON.parse(saved);destination=new T.Vector3().fromArray(c);target=new T.Vector3().fromArray(t)}
        if(blend){
          galaxy.visible=true;solar.visible=true;earth.visible=true;
          if(m==="earth")startEarthMaps();
          transition={fromCamera:cam.position.clone(),toCamera:destination,fromTarget:ctl.target.clone(),toTarget:target,fromScale:Math.max(solar.scale.x,.0001),toScale:m==="solar"?1:.0001,start:performance.now(),duration:still?1:1900,to:m};
        }else{
          transition=null;updateVisibility();solar.scale.setScalar(m==="solar"?1:.0001);cam.position.copy(destination);ctl.target.copy(target);
        }
        if(m==="earth"){
          ctl.mouseButtons={LEFT:T.MOUSE.PAN,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.ROTATE};
          ctl.touches={ONE:T.TOUCH.PAN,TWO:T.TOUCH.DOLLY_ROTATE};
          ctl.enablePan=false;
        }else{
          ctl.mouseButtons={LEFT:T.MOUSE.PAN,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.ROTATE};
          ctl.touches={ONE:T.TOUCH.PAN,TWO:T.TOUCH.DOLLY_ROTATE};
          ctl.enablePan=true;
        }
      }
      if(m==="solar")startTextures("solar");
      if(m==="earth"){startEarthMaps();startEarthLabels()}
      pin.visible=!!p;
      if(p){pin.position.copy(vec(p.lat,p.lng,10.1));const id=p.lat+","+p.lng;
        if(m==="earth"&&id!==(lastPlace||sessionStorage.getItem("eclora-flown"))){goal=earth.position.clone().add(vec(p.lat,p.lng,currentLevel==="city"?13:19));ctl.target.copy(earth.position);sessionStorage.setItem("eclora-flown",id)}lastPlace=id}
    },
    hierarchy,
    layer(l){want=l;u.useSat.value=0;
      const id=({satellite:"MODIS_Terra_CorrectedReflectance_TrueColor",rain:"IMERG_Precipitation_Rate",sst:"GHRSST_L4_MUR_Sea_Surface_Temperature",veg:"MODIS_Terra_NDVI_8Day"} as Record<string,string>)[l];if(!id)return;
      const show=(t:T.Texture)=>{loaded[l]=t;if(want===l){u.sat.value=t;u.useSat.value=1}};
      if(loaded[l])return show(loaded[l]);
      startEarthMaps();
      const date=new Date(Date.now()-2592e5).toISOString().slice(0,10);
      tex.load(`https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=${id}&STYLES=&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=2048&HEIGHT=1024&FORMAT=image/png&TRANSPARENT=TRUE&TIME=${date}`,show)},
    focus(n){if(!n||n===seen)return;const o=scene.getObjectByName(n);if(!o)return;seen=n;sessionStorage.setItem("eclora-focus",n);
      transition=null;focusTarget=o.getWorldPosition(new T.Vector3());goal=focusTarget.clone().add(new T.Vector3(0,4,14))}};
    let want="lit";const loaded:Record<string,T.Texture>={};
    const tag=document.createElement("div");tag.className="tag";tag.hidden=true;el.appendChild(tag);
    const nebInfo=document.createElement("aside");nebInfo.className="scene-info";nebInfo.hidden=true;nebInfo.textContent="ORION NEBULA · M42 — A nearby stellar nursery, about 1,300 light-years from the Sun. The Trapezium’s young stars illuminate layered gas and dust.";el.appendChild(nebInfo);
    const ray=new T.Raycaster(),mouse=new T.Vector2();let hoverName="",solarZoomTicks=0;
    const hit=(e:MouseEvent)=>{const b=el.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);
      const g=cur==="solar"?solar:cur==="earth"?earth:sceneFor(currentLevel)||galaxy;
      const named:T.Object3D[]=[];g.traverse(o=>{if(o.name)named.push(o)});return ray.intersectObjects(named,false)[0]?.object};
    const requestLevel=(next:CosmicLevel,planet?:string)=>{
      if(currentLevel===next)return;
      if(planet)selectedPlanet=planet;
      firstInteraction.current();api.current?.hierarchy(next);requestedLevel.current(next,planet);
    };
    const zoomTowardSolar=(e:WheelEvent)=>{
      firstInteraction.current();
      const index=COSMIC_LEVELS.indexOf(currentLevel),distance=cam.position.distanceTo(ctl.target);
      if(e.deltaY<0){
        const inwardThreshold=[190,152,112,79,49];
        if(index<4&&distance<inwardThreshold[index]){requestLevel(COSMIC_LEVELS[index+1]);return}
        if(currentLevel==="local-group"&&distance<49){requestLevel("milky-way");return}
        if(currentLevel==="milky-way"&&hoverName===solarPin.name){solarZoomTicks++;if(solarZoomTicks>=2)requestLevel("solar-system");return}
        if(cur==="solar"&&currentLevel==="solar-system"&&hoverName&&[...PLANETS,"Sun","Ceres","Pluto","Moon","Phobos","Deimos","Io","Europa","Ganymede","Callisto","Enceladus","Titan"].includes(hoverName)){requestLevel("planet",hoverName);return}
        if(cur==="solar"&&currentLevel==="planet"&&selectedPlanet==="Earth"&&hoverName==="Earth"){requestLevel("earth");return}
        if(cur==="earth"&&currentLevel==="earth"&&distance<23){requestLevel("country");return}
        if(cur==="earth"&&currentLevel==="country"&&distance<17){requestLevel("city");return}
      }else{
        solarZoomTicks=0;
        const outwardThreshold=[0,214,172,130,91,160];
        if(index>0&&index<=5&&distance>outwardThreshold[index]){requestLevel(COSMIC_LEVELS[index-1]);return}
        if(currentLevel==="city"&&distance>18){requestLevel("country");return}
        if(currentLevel==="country"&&distance>25){requestLevel("earth");return}
        if(currentLevel==="earth"){requestLevel("planet","Earth");return}
        if(currentLevel==="planet"){requestLevel("solar-system");return}
        if(currentLevel==="solar-system"&&distance>115){requestLevel("milky-way");return}
      }
    };
    const earthRotationTarget=earth.rotation.clone(),solarRotationTarget=solar.rotation.clone();
    let down=[0,0],manualDrag:"earth"|"solar"|null=null,dragX=0,dragY=0;
    const pointerDown=(e:PointerEvent)=>{
      firstInteraction.current();down=[e.clientX,e.clientY];
      if(e.button!==0)return;
      const object=hit(e);
      if(cur==="earth"&&object===earthGlobe)manualDrag="earth";
      else if(cur==="solar"&&object&&solar.getObjectByName(object.name))manualDrag="solar";
      if(manualDrag){
        e.preventDefault();e.stopImmediatePropagation();
        dragX=e.clientX;dragY=e.clientY;
        if(manualDrag==="earth"){earthRotationTarget.copy(earth.rotation)}
        else{solarRotationTarget.copy(solar.rotation)}
        ctl.enabled=false;
        el.setPointerCapture?.(e.pointerId);
        el.style.cursor="grabbing";
      }
    };
    el.addEventListener("pointerdown",pointerDown,true);
    el.onpointerup=e=>{
      if(manualDrag){manualDrag=null;ctl.enabled=true;el.releasePointerCapture?.(e.pointerId);el.style.cursor="grab"}
    };
    el.onpointercancel=()=>{if(manualDrag){manualDrag=null;ctl.enabled=true;el.style.cursor="grab"}};
    const dragged=(e:MouseEvent)=>Math.hypot(e.clientX-down[0],e.clientY-down[1])>6;
    let dragging=false;el.style.cursor="grab";
    const controlStart=()=>{firstInteraction.current();dragging=true;goal=undefined;focusTarget=undefined;transition=null;hierarchyTransition=null;const active=sceneFor(currentLevel);if(active)active.scale.setScalar(1);updateVisibility();el.style.cursor="grabbing"};
    const controlEnd=()=>{dragging=false;el.style.cursor="grab";save()};
    ctl.maxDistance=300;ctl.addEventListener("start",controlStart);ctl.addEventListener("end",controlEnd);
    const reset=()=>{if(currentLevel!=="observable-universe"){requestLevel("observable-universe");return}
      goal=undefined;focusTarget=undefined;transition=null;hierarchyTransition=null;cam.position.copy(outerView());ctl.target.set(0,0,0);updateVisibility();ctl.update();save()};
    addEventListener("eclora-reset",reset);
    gl.domElement.oncontextmenu=e=>e.preventDefault();
    el.addEventListener("wheel",zoomTowardSolar,{passive:true});
    el.onclick=e=>{if(dragged(e))return;firstInteraction.current();const object=hit(e),n=object?.name||"";
      if(currentLevel==="local-group"&&n==="Milky Way")requestLevel("milky-way");
      else if(n===solarPin.name)requestLevel("solar-system");
      else if(object?.userData.kind&&typeof object.userData.lat==="number"&&typeof object.userData.lng==="number"){
        const kind=object.userData.kind==="city"?"city":"country";placePick.current({name:n,lat:object.userData.lat,lng:object.userData.lng},kind);
      }
      else if(n)pick.current(n,false)};
    el.ondblclick=e=>{const object=hit(e),n=object?.name;if(n)pick.current(n,true)};
    el.onpointermove=e=>{
      if(manualDrag){
        const dx=e.clientX-dragX,dy=e.clientY-dragY;
        const target=manualDrag==="earth"?earthRotationTarget:solarRotationTarget;
        target.y+=dx*(manualDrag==="earth"?.0035:.0026);
        target.x=clamp(target.x+dy*(manualDrag==="earth"?.0025:.002),-1.25,1.25);
        dragX=e.clientX;dragY=e.clientY;
      }
      const object=hit(e),over=manualDrag?"":object?.name;hoverName=over||"";
      if(!manualDrag)el.style.cursor=dragging?"grabbing":over?"pointer":"grab";
      tag.textContent=over||"";tag.hidden=!over;tag.style.left=e.clientX+14+"px";tag.style.top=e.clientY+14+"px";sky.position.set(-mouse.x*4,-mouse.y*4,0);
      glow.visible=cur==="galaxy";if(glow.visible){ray.ray.at(cam.position.distanceTo(ctl.target),glow.position);
        const p=spin.geometry.attributes.position,local=spin.worldToLocal(glow.position.clone()),v=new T.Vector3();
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const d=v.distanceTo(local);if(d<5&&d>0){v.addScaledVector(v.clone().sub(local).normalize(),(5-d)*.08);p.setXYZ(i,v.x,v.y,v.z)}}p.needsUpdate=true;moved=true}};
    const resize=()=>{gl.setSize(el.clientWidth,el.clientHeight);composer?.setSize(el.clientWidth,el.clientHeight);cam.aspect=el.clientWidth/el.clientHeight;cam.updateProjectionMatrix()};
    const watch=new ResizeObserver(resize);watch.observe(el);addEventListener("pagehide",save);resize();
    let next=performance.now()+90000,start=0,prev=0;
    gl.setAnimationLoop(t=>{const dt=Math.min((t-prev)/1000,.1);prev=t;
      if(!still){spin.rotation.y+=dt*.0015;planets.forEach(p=>p.a+=dt*p.s);
        if(t>next){start=t;next=t+90000+Math.random()*150000;meteor.visible=true}
        const k=(t-start)/6000;if(meteor.visible){meteor.position.set(40-80*k,25-30*k,0);if(k>1)meteor.visible=false}}
      planets.forEach(p=>p.m.position.set(Math.cos(p.a)*p.r,0,Math.sin(p.a)*p.r));
      if(moved){const a=spin.geometry.attributes.position.array as Float32Array,k=Math.min(1,dt*1.5);let far=0;
        for(let i=0;i<a.length;i++){a[i]+=(home[i]-a[i])*k;far=Math.max(far,Math.abs(home[i]-a[i]))}
        spin.geometry.attributes.position.needsUpdate=true;moved=far>.01}
      const axialSpeeds=[.012,.004,.10,.065,.028,.018,.014,.012];
      planets.forEach((p,i)=>{p.m.rotation.y+=still?0:dt*axialSpeeds[i]});
      earthGlobe.rotation.y+=still?0:dt*.06;
      const manualEase=still?1:Math.min(1,dt*9);
      earth.rotation.x+=(earthRotationTarget.x-earth.rotation.x)*manualEase;
      earth.rotation.y+=(earthRotationTarget.y-earth.rotation.y)*manualEase;
      solar.rotation.x+=(solarRotationTarget.x-solar.rotation.x)*manualEase;
      solar.rotation.y+=(solarRotationTarget.y-solar.rotation.y)*manualEase;
      moons.forEach((x,i)=>{const a=still?i:t/1000*x.s*.035;x.m.position.set(Math.cos(a)*x.r,0,Math.sin(a)*x.r)});
      const ca=still?1:t/90000;comet.position.set(Math.cos(ca)*30+12,2,Math.sin(ca)*14);tail.geometry.setFromPoints([comet.position,comet.position.clone().multiplyScalar(1.18)]);
      if(hierarchyTransition){
        const p=clamp((t-hierarchyTransition.start)/hierarchyTransition.duration,0,1),e=1-Math.pow(1-p,3);
        hierarchyTransition.from.scale.setScalar(1-e);hierarchyTransition.to.scale.setScalar(.02+.98*e);
        cam.position.lerpVectors(hierarchyTransition.fromCamera,hierarchyTransition.toCamera,e);ctl.target.lerpVectors(hierarchyTransition.fromTarget,hierarchyTransition.toTarget,e);
        if(p>=1){hierarchyTransition.from.scale.setScalar(1);hierarchyTransition.from.visible=false;hierarchyTransition.to.scale.setScalar(1);hierarchyTransition.to.visible=true;hierarchyTransition=null;updateVisibility()}
      }
      if(transition){
        const p=clamp((t-transition.start)/transition.duration,0,1),e=1-Math.pow(1-p,3);
        cam.position.lerpVectors(transition.fromCamera,transition.toCamera,e);ctl.target.lerpVectors(transition.fromTarget,transition.toTarget,e);
        solar.scale.setScalar(Math.exp(Math.log(transition.fromScale)*(1-e)+Math.log(transition.toScale)*e));
        if(p>=1){solar.scale.setScalar(transition.toScale);transition=null;updateVisibility()}
      }
      if(goal){cam.position.lerp(goal,still?1:.05);if(cam.position.distanceTo(goal)<.15){cam.position.copy(goal);goal=undefined}}
      if(focusTarget){ctl.target.lerp(focusTarget,still?1:.06);if(ctl.target.distanceTo(focusTarget)<.15){ctl.target.copy(focusTarget);focusTarget=undefined}}
      ctl.autoRotate=!still&&cur==="earth"&&!pin.visible;ctl.autoRotateSpeed=.3;
      u.sun.value.copy(sunDirection(time.current?new Date(time.current):new Date()));const dist=cam.position.distanceTo(earth.position);if(names.country){names.country.visible=dist<38;names.state.visible=dist<24;names.city.visible=dist<16}
      ctl.minDistance=cur==="earth"?12:cur==="solar"?2:3;ctl.update();
      if(cur==="solar"&&currentLevel==="solar-system"&&cam.position.distanceTo(ctl.target)>115&&!autoRequested){autoRequested=true;requestLevel("milky-way")}
      if(cur==="galaxy"&&cam.position.distanceTo(neb.position)<12){const away=cam.position.clone().sub(neb.position).normalize();cam.position.copy(neb.position).addScaledVector(away,12)}
      galaxyLabels.forEach(({sprite,near,far})=>{const d=cam.position.distanceTo(sprite.getWorldPosition(new T.Vector3()));const fade=cur==="galaxy"&&currentLevel==="milky-way"?clamp((d-near)/(near+12-near),0,1)*(1-clamp((d-(far-15))/15,0,1)):0;(sprite.material as T.SpriteMaterial).opacity=fade});
      holeLabel.material.opacity=cur==="galaxy"&&currentLevel==="milky-way"?clamp((130-cam.position.distanceTo(hole.position))/85,0,1):0;
      namedStarLabels.forEach((sprite,i)=>{const star=galaxy.getObjectByName(namedStars[i]);const d=star?cam.position.distanceTo(star.getWorldPosition(new T.Vector3())):Infinity;(sprite.material as T.SpriteMaterial).opacity=cur==="galaxy"&&currentLevel==="milky-way"?clamp((34-d)/25,0,1):0});
      const nebDistance=cam.position.distanceTo(neb.position);(nebulaLabel.material as T.SpriteMaterial).opacity=cur==="galaxy"&&currentLevel==="milky-way"?clamp((36-nebDistance)/24,0,1):0;
      nebInfo.hidden=cur!=="galaxy"||currentLevel!=="milky-way"||nebDistance>25;
      screenLabels.forEach(({node,point,near,far,mode})=>{
        const world=point(),d=cam.position.distanceTo(world),ndc=world.project(cam);
        const active=mode==="both"?(cur==="solar"||cur==="galaxy"&&currentLevel==="milky-way"):mode==="galaxy"?cur==="galaxy"&&currentLevel==="milky-way":cur===mode;
        const fade=Math.min(1,clamp((d-near)/8,0,1),clamp((far-d)/12,0,1));
        const onScreen=ndc.z>-1&&ndc.z<1&&Math.abs(ndc.x)<1.08&&Math.abs(ndc.y)<1.08;
        node.hidden=!active||!onScreen||fade<.02;node.style.opacity=String(fade);
        node.style.left=`${(ndc.x+1)*el.clientWidth/2}px`;node.style.top=`${(1-ndc.y)*el.clientHeight/2}px`;
      });
      hierarchyLabel.textContent=COSMIC_LABELS[currentLevel];
      const hierarchyPoint=new T.Vector3(0,20,0).project(cam);
      hierarchyLabel.hidden=COSMIC_LEVELS.indexOf(currentLevel)>4||hierarchyPoint.z<=-1||hierarchyPoint.z>=1;
      hierarchyLabel.style.left=`${(hierarchyPoint.x+1)*el.clientWidth/2}px`;hierarchyLabel.style.top=`${(1-hierarchyPoint.y)*el.clientHeight/2}px`;
      if(cur==="earth"||!composer)gl.render(scene,cam);else composer.render()});
    return()=>{save();gl.setAnimationLoop(null);watch.disconnect();removeEventListener("eclora-reset",reset);removeEventListener("pagehide",save);el.removeEventListener("wheel",zoomTowardSolar);el.removeEventListener("pointerdown",pointerDown,true);ctl.removeEventListener("start",controlStart);ctl.removeEventListener("end",controlEnd);ctl.dispose();composer?.dispose();gl.dispose();el.replaceChildren()};
  },[]);
  useEffect(()=>api.current?.hierarchy(level),[level]);
  useEffect(()=>api.current?.set(mode,place),[mode,place]);
  useEffect(()=>{api.current?.layer(layer)},[layer]);
  useEffect(()=>api.current?.focus(focus),[focus,mode]);
  return <div ref={host} className="scene" aria-label="Interactive 3D view"/>;
}
