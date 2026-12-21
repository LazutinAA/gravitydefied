import { loadMrg } from "./levels.js";
import { MotorcyclePhysics } from "./physics.js";
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d",{alpha:false});
const menu=document.querySelector("#menu"),finish=document.querySelector("#finish");
const statusEl=document.querySelector("#status"),timerEl=document.querySelector("#timer");
const categoryEl=document.querySelector("#category"),levelEl=document.querySelector("#level");
const W=480,H=640,DT=1/60,keys={left:false,right:false,gas:false,brake:false};
let archive,track,bike,running=false,elapsed=0,acc=0,last=0,raf=0,cameraX=0,cameraY=0;
// Physics initializes body coordinates as startX << 1; GameView renders them in 1/16384 units.
const px=n=>n>>13, startPx=n=>n/8192;
const sprites={};
for(const name of ["s_wheel1","s_wheel2","s_bluearm","s_bluebody","s_blueleg","s_engine","s_fender","s_helmet","s_steering","s_flag_start0","s_flag_finish0"]){
 const img=new Image();img.src="../res/drawable-hdpi/"+name+".png";img.onload=draw;sprites[name]=img;
}
function groups(){return archive?.groups||[]}
function fillTracks(){levelEl.replaceChildren();(groups()[+categoryEl.value]||[]).forEach((t,i)=>{const o=document.createElement("option");o.value=i;o.textContent=t.name;levelEl.append(o)})}
function selected(){return groups()[+categoryEl.value]?.[+levelEl.value]}
function setTrack(t){track=t;if(!t)return;const x=I32(t.startX*2),y=I32(t.startY*2);bike=new MotorcyclePhysics(x,y);elapsed=0;running=false;cameraX=bike.center.x-110;cameraY=bike.center.y;statusEl.textContent=t.name.toUpperCase();timerEl.textContent="00:00.00";menu.classList.remove("hidden");finish.classList.add("hidden");draw()}
const I32=n=>n|0;
const fpMul=(a,b)=>Number((BigInt(a|0)*BigInt(b|0))>>16n)|0;
const fpDiv=(a,b)=>b?Number((BigInt(a|0)<<32n)/BigInt(b|0)>>16n)|0:0;
const fpLen=(x,y)=>{const ax=Math.abs(x),ay=Math.abs(y),hi=Math.max(ax,ay),lo=Math.min(ax,ay);return (fpMul(64448,hi)+fpMul(28224,lo))|0};
function groundAt(rawX,rawY,radius,kind,vx,vy){
 const p=track?.points;if(!p||p.length<2)return null;
 const x=rawX>>1,y=(rawY>>1)-0x10000;
 const r=[0x1c000,0x10000,0x8000][kind]||0x10000;
 const outer=fpMul((r+19660)>>1,(r+19660)>>1);
 const inner=fpMul((r-19660)>>1,(r-19660)>>1);
 let lo=0,hi=p.length-1;
 while(lo<hi){const m=(lo+hi)>>1;if(p[m][0]<x)lo=m+1;else hi=m}
 let near=0,sumX=0,sumY=0;
 for(let i=Math.max(0,lo-2);i<=Math.min(p.length-2,lo+1);i++){
  const a=p[i],b=p[i+1],dx=a[0]-b[0],dy=a[1]-b[1];
  const d=fpMul(dx,dx)+fpMul(dy,dy);if(Math.abs(d)<3)continue;
  let u=fpDiv(fpMul(x-a[0],-dx)+fpMul(y-a[1],-dy),d);
  u=Math.max(0,Math.min(65536,u));
  const cx=a[0]+fpMul(u,-dx),cy=a[1]+fpMul(u,-dy);
  const ex=x-cx,ey=y-cy,dist=fpMul(ex,ex)+fpMul(ey,ey);
  const normalLength=fpLen(-dy,dx)||1;
  const nx=fpDiv(-dy,normalLength),ny=fpDiv(dx,normalLength);
  const approach=fpMul(nx,vx)+fpMul(ny,vy);
  if(dist<inner&&approach<0)return {type:0,nx,ny};
  if(dist<outer&&approach<0){near++;sumX+=nx;sumY+=ny;}
 }
 if(near)return {type:1,nx:(sumX/near)|0,ny:(sumY/near)|0};
 return {type:2,nx:0,ny:0};
}
\nif ("serviceWorker" in navigator && location.protocol.startsWith("http")) {\n  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));\n}\n