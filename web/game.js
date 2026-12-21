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
function setTrack(t){track=t;if(!t)return;const x=I32(t.startX*2),y=I32(t.startY*2);bike=new MotorcyclePhysics(x,y);elapsed=0;running=false;cameraX=x-110;cameraY=y;statusEl.textContent=t.name.toUpperCase();timerEl.textContent="00:00.00";menu.classList.remove("hidden");finish.classList.add("hidden");draw()}
const I32=n=>n|0;
function groundAt(rawX,rawY,radius,kind){
 const p=track?.points;if(!p||p.length<2)return null;
 const x=rawX/2,y=rawY/2-0x10000;
 const r=([0x1c000,0x10000,0x8000][kind]||0x10000);
 const outer=Math.imul(((r+19660)>>1),((r+19660)>>1))>>16;
 const inner=Math.imul(((r-19660)>>1),((r-19660)>>1))>>16;
 let lo=0,hi=p.length-1;
 while(lo<hi){const m=(lo+hi)>>1;if(p[m][0]<x)lo=m+1;else hi=m}
 const from=Math.max(0,lo-2),to=Math.min(p.length-2,lo+1);
 let nx=0,ny=0,near=0;
 for(let i=from;i<=to;i++){
  const a=p[i],b=p[i+1],dx=a[0]-b[0],dy=a[1]-b[1];
  const d=(Math.imul(dx,dx)>>16)+(Math.imul(dy,dy)>>16);
  if(!d)continue;
  let t=(((x-a[0])*(-dx)+(y-a[1])*(-dy))*65536/d)|0;
  t=Math.max(0,Math.min(65536,t));
  const cx=a[0]+Math.imul(t,-dx)>>16,cy=a[1]+Math.imul(t,-dy)>>16;
  const ex=x-cx,ey=y-cy,dist=(Math.imul(ex,ex)>>16)+(Math.imul(ey,ey)>>16);
  const segLen=Math.sqrt(d/65536)||1;
  const snx=(-dy/65536)/segLen,sny=(dx/65536)/segLen;
  const dot=snx*(radius||r)+sny*0;
  if(dist<inner){return {type:0,nx:(snx*65536)|0,ny:(sny*65536)|0};}
  if(dist<outer){near=1;nx=(snx*65536)|0;ny=(sny*65536)|0;}
 }
 return near?{type:1,nx,ny}:{type:2,nx:0,ny:0};
}
