import { loadMrg } from "./levels.js";
import { MotorcyclePhysics } from "./physics.js";
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d",{alpha:false});
const menu=document.querySelector("#menu"),finish=document.querySelector("#finish");
const statusEl=document.querySelector("#status"),timerEl=document.querySelector("#timer");
const categoryEl=document.querySelector("#category"),levelEl=document.querySelector("#level"),bestEl=document.querySelector("#best-record");
const W=480,H=640,DT=1/60,keys={left:false,right:false,gas:false,brake:false};
let archive,track,bike,running=false,elapsed=0,acc=0,last=0,raf=0,cameraX=0,cameraY=0;
// Physics initializes body coordinates as startX << 1; GameView renders them in 1/16384 units.
const px=n=>n>>13, startPx=n=>n/8192;
const sprites={};
for(const name of ["s_wheel1","s_wheel2","s_bluearm","s_bluebody","s_blueleg","s_engine","s_fender","s_helmet","s_steering","s_flag_start0","s_flag_finish0"]){
 const img=new Image();img.src="../res/drawable-hdpi/"+name+".png";img.onload=draw;sprites[name]=img;
}
const recordKey="gravity-defied-records-v1";
function readRecords(){try{return JSON.parse(localStorage.getItem(recordKey)||"{}")}catch{return {}}}
function formatTime(seconds){const cs=Math.floor(seconds*100)%100,whole=Math.floor(seconds);return String(Math.floor(whole/60)).padStart(2,"0")+":"+String(whole%60).padStart(2,"0")+"."+String(cs).padStart(2,"0")}
function currentLevelKey(){return categoryEl.value+":"+levelEl.value}
function showBest(){const best=readRecords()[currentLevelKey()];if(bestEl)bestEl.textContent="ЛУЧШЕЕ ВРЕМЯ: "+(Number.isFinite(best)?formatTime(best):"—")}
function groups(){return archive?.groups||[]}
function fillTracks(){levelEl.replaceChildren();(groups()[+categoryEl.value]||[]).forEach((t,i)=>{const o=document.createElement("option");o.value=i;o.textContent=t.name;levelEl.append(o)})}
function selected(){return groups()[+categoryEl.value]?.[+levelEl.value]}
function setTrack(t){track=t;if(!t)return;const x=I32(t.startX*2),y=I32(t.startY*2);bike=new MotorcyclePhysics(x,y);elapsed=0;running=false;cameraX=bike.center.x-110;cameraY=bike.center.y;statusEl.textContent=t.name.toUpperCase();timerEl.textContent="00:00.00";showBest();menu.classList.remove("hidden");finish.classList.add("hidden");draw()}
const I32=n=>n|0;
const fpMul=(a,b)=>Number((BigInt(a|0)*BigInt(b|0))>>16n)|0;
const fpDiv=(a,b)=>b?Number((BigInt(a|0)<<32n)/BigInt(b|0)>>16n)|0:0;
const fpLen=(x,y)=>{const ax=Math.abs(x),ay=Math.abs(y),hi=Math.max(ax,ay),lo=Math.min(ax,ay);return (fpMul(64448,hi)+fpMul(28224,lo))|0};
function groundAt(rawX,rawY,radius,kind,vx,vy){
 const p=track?.points;if(!p||p.length<2)return {type:2,nx:0,ny:0};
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
  const normalLength=fpLen(dy,-dx)||1;
  const nx=fpDiv(dy,normalLength),ny=fpDiv(-dx,normalLength);
  const approach=fpMul(nx,vx)+fpMul(ny,vy);
  if(dist<inner&&approach<0)return {type:0,nx,ny};
  if(dist<outer&&approach<0){near++;sumX+=nx;sumY+=ny;}
 }
 if(near)return {type:1,nx:(sumX/near)|0,ny:(sumY/near)|0};
 return {type:2,nx:0,ny:0};
}
function resize(){const d=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);draw()}
function point(x,y){return {x:(x-cameraX)+110,y:470-(y-cameraY)}}
function lineTrack(){
 const p=track?.points;if(!p?.length)return;
 const first=point(px(p[0][0]),px(p[0][1]));
 ctx.beginPath();ctx.moveTo(first.x,first.y);
 for(let i=1;i<p.length;i++){const q=point(px(p[i][0]),px(p[i][1]));ctx.lineTo(q.x,q.y)}
 ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle="#00ff00";ctx.lineWidth=2;ctx.stroke();
}
function flag(x,y,name,label){const p=point(x,y),img=sprites[name];if(img?.complete&&img.naturalWidth)ctx.drawImage(img,p.x-3,p.y-26);else{ctx.strokeStyle="#39413e";ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-40);ctx.stroke()}ctx.fillStyle="#28312e";ctx.font="10px Arial";ctx.fillText(label,p.x+4,p.y+13)}
function drawBike(){
 if(!bike)return;
 const n=bike.nodes,pts=n.map(v=>point(v.x,v.y));
 const midpoint=(a,b)=>({x:(pts[a].x+pts[b].x)/2,y:(pts[a].y+pts[b].y)/2});
 const angle=(a,b)=>Math.atan2(pts[b].y-pts[a].y,pts[b].x-pts[a].x);
 const sprite=(name,p,w,h,rotation=0)=>{
  const im=sprites[name];if(!im?.complete||!im.naturalWidth)return;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rotation);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();
 };
 const seg=(a,b,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(pts[a].x,pts[a].y);ctx.lineTo(pts[b].x,pts[b].y);ctx.stroke()};
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 seg(1,0,"#30383a",4);seg(0,2,"#30383a",4);
 seg(1,3,"#30383a",3);seg(2,4,"#30383a",3);
 seg(3,4,"#24618b",5);seg(5,3,"#24618b",4);seg(5,4,"#24618b",4);seg(5,0,"#4c91c0",4);
 sprite("s_wheel1",pts[1],27,27,-(n[1].rotation||0));
 sprite("s_wheel2",pts[2],27,27,-(n[2].rotation||0));
 sprite("s_bluebody",pts[0],19,27,angle(4,3));
 sprite("s_bluearm",midpoint(0,1),22,9,angle(0,1));
 sprite("s_blueleg",midpoint(5,4),24,9,angle(5,4));
 sprite("s_engine",midpoint(0,3),29,29,angle(0,3));
 sprite("s_fender",midpoint(0,4),32,19,angle(0,4));
 sprite("s_steering",pts[1],15,15,angle(1,0));
 sprite("s_helmet",pts[5],17,17,angle(5,0));
 ctx.restore();
}function draw(){ctx.fillStyle="#dce4e2";ctx.fillRect(0,0,W,H);ctx.fillStyle="#cbd7d4";for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(i*76+20,110+(i%3)*24,34,0,7);ctx.fill()}if(!track)return;const sx=track.points[track.startIndex],ex=track.points[track.finishIndex];cameraX=Math.max(px(track.points[0][0])-110,Math.min(px(track.points.at(-1)[0])-370,bike?bike.center.x-110:cameraX));cameraY=bike?bike.center.y:cameraY;lineTrack();if(sx)flag(px(sx[0]),px(sx[1]),"s_flag_start0","START");if(ex)flag(px(ex[0]),px(ex[1]),"s_flag_finish0","FINISH");drawBike()}
function reset(){if(!track)return;const x=I32(track.startX*2),y=I32(track.startY*2);bike=new MotorcyclePhysics(x,y);elapsed=0;acc=0;last=0;running=true;menu.classList.add("hidden");finish.classList.add("hidden");cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function end(msg){
 running=false;statusEl.textContent=msg;finish.querySelector("b").textContent=msg;
 if(msg==="ФИНИШ!"){
  const records=readRecords(),key=currentLevelKey(),old=records[key];
  if(!Number.isFinite(old)||elapsed<old){records[key]=elapsed;try{localStorage.setItem(recordKey,JSON.stringify(records))}catch{};if(bestEl)bestEl.textContent="НОВЫЙ РЕКОРД: "+formatTime(elapsed)}
 }
 finish.classList.remove("hidden");
}
function step(){elapsed+=DT;bike.step(DT,keys,groundAt);const c=bike.center;if(bike.crashed)end("АВАРИЯ");if(c.x>=startPx(track.finishX))end("ФИНИШ!");timerEl.textContent=new Date(elapsed*1000).toISOString().slice(14,23)}
function loop(ts){if(!running)return;if(!last)last=ts;acc+=Math.min(.1,(ts-last)/1000);last=ts;while(acc>=DT&&running){step();acc-=DT}draw();if(running)raf=requestAnimationFrame(loop)}
function setKey(k,v){keys[k]=v;document.querySelectorAll('[data-key="'+k+'"]').forEach(b=>b.classList.toggle("active",v))}
const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"gas",Space:"gas",ArrowDown:"brake"};
window.addEventListener("keydown",e=>{if(map[e.code]){e.preventDefault();setKey(map[e.code],true)}if(e.code==="KeyR")reset();if(e.code==="Escape"){running=false;menu.classList.remove("hidden");finish.classList.add("hidden")}});
window.addEventListener("keyup",e=>{if(map[e.code]){e.preventDefault();setKey(map[e.code],false)}});
window.addEventListener("blur",()=>Object.keys(keys).forEach(k=>setKey(k,false)));
document.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setKey(k,true)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,()=>setKey(k,false)))});
document.querySelector("#start").addEventListener("click",reset);document.querySelector("#restart").addEventListener("click",reset);
document.querySelector("#back").addEventListener("click",()=>{running=false;menu.classList.remove("hidden");finish.classList.add("hidden")});
categoryEl.addEventListener("change",()=>{fillTracks();setTrack(selected())});levelEl.addEventListener("change",()=>setTrack(selected()));
(async()=>{try{statusEl.textContent="ЗАГРУЗКА УРОВНЕЙ…";archive=await loadMrg("../assets/levels.mrg");categoryEl.replaceChildren();["Лёгкие","Средние","Сложные"].forEach((n,i)=>{const o=document.createElement("option");o.value=i;o.textContent=n;categoryEl.append(o)});fillTracks();setTrack(selected());document.querySelector(".overlay small").textContent=archive.groups.reduce((n,g)=>n+g.length,0)+" ОРИГИНАЛЬНЫХ ТРАСС ИЗ MRG"}catch(e){statusEl.textContent="ОШИБКА";document.querySelector(".overlay p").textContent=e.message;console.error(e)}})();
new ResizeObserver(resize).observe(canvas);resize();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}
