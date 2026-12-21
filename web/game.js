import { loadMrg } from "./levels.js";
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d",{alpha:false});
const menu=document.querySelector("#menu"),finish=document.querySelector("#finish");
const statusEl=document.querySelector("#status"),timerEl=document.querySelector("#timer");
const categoryEl=document.querySelector("#category"),levelEl=document.querySelector("#level");
const W=480,H=640,DT=1/60,keys={left:false,right:false,gas:false,brake:false};
let archive,track,bike,running=false,elapsed=0,acc=0,last=0,raf=0,cameraX=0,cameraY=0;
const px=n=>n>>13, startPx=n=>n/4096;
const sprites={};
for(const name of ["s_wheel1","s_wheel2","s_bluearm","s_bluebody","s_blueleg","s_engine","s_fender","s_helmet","s_steering","s_flag_start0","s_flag_finish0"]){
 const img=new Image();img.src="../res/drawable-hdpi/"+name+".png";img.onload=draw;sprites[name]=img;
}
function groups(){return archive?.groups||[]}
function fillTracks(){levelEl.replaceChildren();(groups()[+categoryEl.value]||[]).forEach((t,i)=>{const o=document.createElement("option");o.value=i;o.textContent=t.name;levelEl.append(o)})}
function selected(){return groups()[+categoryEl.value]?.[+levelEl.value]}
function setTrack(t){track=t;if(!t)return;const x=startPx(t.startX),y=startPx(t.startY);bike={x,y:y-18,vx:0,vy:0,a:0,av:0};elapsed=0;running=false;cameraX=Math.max(0,x-100);cameraY=y;statusEl.textContent=t.name.toUpperCase();timerEl.textContent="00:00.00";menu.classList.remove("hidden");finish.classList.add("hidden");draw()}
function groundAt(x){const p=track?.points;if(!p||p.length<2)return null;const wx=x*8192;let lo=0,hi=p.length-1;while(lo<hi){const m=(lo+hi)>>1;if(p[m][0]<wx)lo=m+1;else hi=m}const i=Math.max(0,Math.min(p.length-2,lo-1)),a=p[i],b=p[i+1],dx=b[0]-a[0],f=dx?Math.max(0,Math.min(1,(wx-a[0])/dx)):0;return {y:(a[1]+(b[1]-a[1])*f)/8192,slope:Math.atan2(b[1]-a[1],b[0]-a[0])}}
function resize(){const d=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);draw()}
function point(x,y){return {x:(x-cameraX)+110,y:470-(y-cameraY)}}
function lineTrack(){const p=track?.points;if(!p?.length)return;const a=point(px(p[0][0]),px(p[0][1]));ctx.beginPath();ctx.moveTo(a.x,a.y);for(let i=1;i<p.length;i++){const q=point(px(p[i][0]),px(p[i][1]));ctx.lineTo(q.x,q.y)}ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle="#303a38";ctx.lineWidth=4;ctx.stroke();const z=point(px(p.at(-1)[0]),px(p.at(-1)[1]));ctx.lineTo(z.x,H+30);ctx.lineTo(a.x,H+30);ctx.closePath();ctx.fillStyle="#aab9aa";ctx.fill();ctx.beginPath();ctx.moveTo(a.x,a.y);for(let i=1;i<p.length;i++){const q=point(px(p[i][0]),px(p[i][1]));ctx.lineTo(q.x,q.y)}ctx.strokeStyle="#303a38";ctx.lineWidth=4;ctx.stroke()}
function flag(x,y,name,label){const p=point(x,y),img=sprites[name];if(img?.complete&&img.naturalWidth)ctx.drawImage(img,p.x-3,p.y-26);else{ctx.strokeStyle="#39413e";ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-40);ctx.stroke()}ctx.fillStyle="#28312e";ctx.font="10px Arial";ctx.fillText(label,p.x+4,p.y+13)}
function drawBike(){
 if(!bike)return;const p=point(bike.x,bike.y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-bike.a);
 const draw=(name,x,y,w,h)=>{const im=sprites[name];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x-w/2,y-h/2,w,h)};
 draw("s_wheel1",-24,0,23,23);draw("s_wheel2",24,0,23,23);
 draw("s_fender",-24,-8,27,27);draw("s_engine",0,-14,30,30);
 draw("s_blueleg",-10,-22,18,18);draw("s_bluebody",0,-31,15,15);
 draw("s_bluearm",11,-30,12,12);draw("s_steering",20,-28,7,7);
 draw("s_helmet",0,-44,12,12);ctx.restore()
}
function draw(){ctx.fillStyle="#dce4e2";ctx.fillRect(0,0,W,H);ctx.fillStyle="#cbd7d4";for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(i*76+20,110+(i%3)*24,34,0,7);ctx.fill()}if(!track)return;const sx=startPx(track.startX),sy=startPx(track.startY),ex=startPx(track.finishX),ey=startPx(track.finishY);cameraX=Math.max(0,Math.min(Math.max(0,px(track.points.at(-1)[0])-380),bike?bike.x-110:cameraX));cameraY=bike?bike.y:sy;lineTrack();flag(sx,sy,"s_flag_start0","START");flag(ex,ey,"s_flag_finish0","FINISH");drawBike()}
function reset(){if(!track)return;const x=startPx(track.startX),y=startPx(track.startY);bike={x,y:y-18,vx:0,vy:0,a:0,av:0};elapsed=0;acc=0;last=0;running=true;menu.classList.add("hidden");finish.classList.add("hidden");cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function end(msg){running=false;statusEl.textContent=msg;finish.querySelector("b").textContent=msg;finish.classList.remove("hidden")}
function step(){const dt=DT;elapsed+=dt;const lean=(keys.right?1:0)-(keys.left?1:0);bike.av+=lean*2.7*dt;bike.av*=.985;bike.a+=bike.av*dt;if(keys.gas)bike.vx+=3.8*dt;if(keys.brake)bike.vx-=5.5*dt;bike.vx=Math.max(-5,Math.min(12,bike.vx))*.997;bike.vy-=9.8*dt;bike.x+=bike.vx*dt;bike.y+=bike.vy*dt;const g=groundAt(bike.x);if(g&&bike.y-12<g.y&&bike.vy<0){bike.y=g.y+12;bike.vy=0;bike.a+=(g.slope-bike.a)*.05}if(Math.abs(bike.a)>1.18)end("АВАРИЯ");if(g&&bike.y-30<g.y&&Math.abs(bike.a)>.8)end("АВАРИЯ");if(bike.x>=startPx(track.finishX))end("ФИНИШ!");timerEl.textContent=new Date(elapsed*1000).toISOString().slice(14,23)}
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
