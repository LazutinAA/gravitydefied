import { loadMrg, parseMrgHeader, parseMrgTrack } from "./levels.js";
import { MotorcyclePhysics, createTrackCollisionQuery } from "./physics.js";
import { fpMul, fpDiv, fpLength, fpSin, fpCos } from "./fpmath.js";
import { createProgress, isGroupUnlocked, isLeagueUnlocked, isTrackUnlocked, completeOriginalTrack } from "./progress.js";
import { insertHighScore, formatCentiseconds, normalizePlayerName, migrateLegacyRecords } from "./records.js";
import { normalizeSettings } from "./settings.js";
import { normalizeSelection } from "./selection.js";
import { createLevelEditor } from "./level-editor.js";
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d",{alpha:false});
const menu=document.querySelector("#menu"),finish=document.querySelector("#finish"),pauseEl=document.querySelector("#pause");
const statusEl=document.querySelector("#status"),timerEl=document.querySelector("#timer");
const categoryEl=document.querySelector("#category"),levelEl=document.querySelector("#level"),leagueEl=document.querySelector("#league"),bestEl=document.querySelector("#best-record"),playerNameEl=document.querySelector("#player-name"),scoreboardEl=document.querySelector("#scoreboard"),finishScoreboardEl=document.querySelector("#finish-scoreboard");
const editorBtn=document.querySelector("#open-editor"),importBtn=document.querySelector("#import-pack"),originalBtn=document.querySelector("#original-pack"),packFile=document.querySelector("#pack-file"),nextBtn=document.querySelector("#next"),clearRecordsBtn=document.querySelector("#clear-records"),resetProgressBtn=document.querySelector("#reset-progress");
const settingInputs={perspective:document.querySelector("#setting-perspective"),shadows:document.querySelector("#setting-shadows"),driverSprite:document.querySelector("#setting-driver"),bikeSprite:document.querySelector("#setting-bike"),lookAhead:document.querySelector("#setting-lookahead"),vibrate:document.querySelector("#setting-vibrate")};
const W=480,H=640,DT=1/50,keys={left:false,right:false,gas:false,brake:false};
let archive,originalArchive=null,track,bike,trackCollision=null,shadowAlpha=0,packId="original",running=false,restartTimer=0,progressState=null,nextTarget=null,elapsed=0,started=false,startGateX=0,acc=0,last=0,raf=0,cameraX=0,cameraY=0;
// Physics initializes body coordinates as startX << 1; GameView renders them in 1/16384 units.
const px=n=>n>>13, startPx=n=>n/8192;
const sprites={};
for(const name of ["s_wheel1","s_wheel2","s_bluearm","s_bluebody","s_blueleg","s_engine","s_fender","s_helmet","s_steering","s_flag_start0","s_flag_start1","s_flag_start2","s_flag_finish0","s_flag_finish1","s_flag_finish2"]){
 const img=new Image();img.src="./res/drawable-hdpi/"+name+".png";img.onload=draw;sprites[name]=img;
}
const recordKey="gravity-defied-records-v2";
const progressKey="gravity-defied-progress-v1";
const settingsKey="gravity-defied-settings-v1";
const playerNameKey="gravity-defied-player-name-v1";
const selectionKey="gravity-defied-selection-v1";
let savedSelection={group:0,track:0,league:0};
try{savedSelection=normalizeSelection(JSON.parse(localStorage.getItem(selectionKey)||"{}"),progressState)}catch{}
function readProgress(){try{return createProgress(JSON.parse(localStorage.getItem(progressKey)||"{}"))}catch{return createProgress()}}
progressState=readProgress();
try{playerNameEl.value=normalizePlayerName(localStorage.getItem(playerNameKey)||playerNameEl.value)}catch{}
let settingsState=(()=>{try{return normalizeSettings(JSON.parse(localStorage.getItem(settingsKey)||"{}"))}catch{return normalizeSettings()}})();

function applySettingsUI(){
 for(const [key,input] of Object.entries(settingInputs))if(input)input.checked=!!settingsState[key];
}
function saveSettings(){
 settingsState=normalizeSettings(Object.fromEntries(Object.entries(settingInputs).map(([key,input])=>[key,!!input?.checked])));
 try{localStorage.setItem(settingsKey,JSON.stringify(settingsState))}catch{}
 draw();
}
applySettingsUI();
Object.values(settingInputs).forEach(input=>input?.addEventListener("change",saveSettings));
playerNameEl?.addEventListener("change",()=>{playerNameEl.value=normalizePlayerName(playerNameEl.value);try{localStorage.setItem(playerNameKey,playerNameEl.value)}catch{}});
clearRecordsBtn?.addEventListener("click",()=>{
 if(!window.confirm("Очистить все таблицы рекордов?"))return;
 try{localStorage.removeItem(recordKey);localStorage.removeItem("gravity-defied-records-v1")}catch{}showBest();
});
resetProgressBtn?.addEventListener("click",()=>{
 if(!window.confirm("Сбросить открытые трассы, лиги и все рекорды?"))return;
 try{localStorage.removeItem(progressKey);localStorage.removeItem(recordKey);localStorage.removeItem("gravity-defied-records-v1")}catch{}
 progressState=createProgress();applyProgress();setTrack(selected());
});
function readRecords(){
 try{
  const saved=JSON.parse(localStorage.getItem(recordKey)||"null");
  if(saved&&typeof saved==="object")return saved;
  const legacy=JSON.parse(localStorage.getItem("gravity-defied-records-v1")||"{}"),migrated=migrateLegacyRecords(legacy);
  localStorage.setItem(recordKey,JSON.stringify(migrated));return migrated;
 }catch{return {}}
}
function currentTrackKey(){return packId+":"+categoryEl.value+":"+levelEl.value}
function showBest(){
 const table=readRecords()[currentTrackKey()]||{},scores=table[String(leagueEl.value)]||[],best=scores[0];
 if(bestEl)bestEl.textContent="ЛУЧШЕЕ ВРЕМЯ: "+(best?best.name+" "+formatCentiseconds(best.time):"—");
 for(const list of [scoreboardEl,finishScoreboardEl])if(list){list.replaceChildren();scores.forEach((entry,i)=>{const li=document.createElement("li");li.textContent=(i+1)+". "+entry.name+"  "+formatCentiseconds(entry.time);list.append(li)})}
}
function saveHighScore(){
 const name=normalizePlayerName(playerNameEl?.value);if(playerNameEl)playerNameEl.value=name;try{localStorage.setItem(playerNameKey,name)}catch{}
 const records=readRecords(),key=currentTrackKey(),table=records[key]||{},league=String(leagueEl.value),old=table[league]||[];
 const time=Math.max(1,Math.round(elapsed*100));
 const rank=old.findIndex(x=>x.time>time),position=rank<0?old.length:rank,inserted=position<3,next=insertHighScore(old,name,time);
 if(inserted){table[league]=next;records[key]=table;try{localStorage.setItem(recordKey,JSON.stringify(records))}catch{}}
 showBest();return inserted;
}
function saveSelection(){if(packId!=="original")return;savedSelection=normalizeSelection({group:+categoryEl.value,track:+levelEl.value,league:+leagueEl.value},progressState);try{localStorage.setItem(selectionKey,JSON.stringify(savedSelection))}catch{}}
function groups(){return archive?.groups||[]}
function fillTracks(){
 const group=+categoryEl.value,tracks=groups()[group]||[],custom=packId!=="original";
 levelEl.replaceChildren();
 tracks.forEach((t,i)=>{const o=document.createElement("option");o.value=i;o.textContent=t.name;o.disabled=!custom&&!isTrackUnlocked(progressState,group,i);levelEl.append(o)});
 if(levelEl.options.length&&levelEl.options[+levelEl.value]?.disabled){
  const first=Array.from(levelEl.options).find(o=>!o.disabled);if(first)levelEl.value=first.value;
 }
}
function applyProgress(){
 const custom=packId!=="original";
 Array.from(categoryEl.options).forEach((o,i)=>o.disabled=!custom&&i>progressState.unlockedGroups);
 if(categoryEl.options.length&&categoryEl.options[+categoryEl.value]?.disabled)categoryEl.value=String(progressState.unlockedGroups);
 Array.from(leagueEl.options).forEach((o,i)=>o.disabled=!custom&&i>progressState.unlockedLeagues);
 if(leagueEl.options[+leagueEl.value]?.disabled)leagueEl.value=String(progressState.unlockedLeagues);
 fillTracks();
}
function completeTrack(){
 const group=+categoryEl.value,index=+levelEl.value,count=(groups()[group]||[]).length,custom=packId!=="original";
 if(!custom){
  const result=completeOriginalTrack(progressState,group,index,count);
  progressState=result.progress;nextTarget=result.nextTarget;
  try{localStorage.setItem(progressKey,JSON.stringify(progressState))}catch{}
  applyProgress();
 }else{
  nextTarget=index+1<count?{group,track:index+1}:group+1<groups().length?{group:group+1,track:0}:null;
 }
 nextBtn.classList.toggle("hidden",!nextTarget);
}
const levelEditor=createLevelEditor({onPlay:level=>{
 packId="editor:"+level.name;archive={groups:[[level]]};
 categoryEl.value="0";levelEl.replaceChildren(new Option(level.name,"0"));levelEl.value="0";
 setTrack(level);menu.classList.add("hidden");reset();
}});
editorBtn?.addEventListener("click",()=>levelEditor.open());
function setTrack(t){if(playerNameEl)playerNameEl.value=normalizePlayerName(playerNameEl.value);if(restartTimer)clearTimeout(restartTimer);restartTimer=0;nextTarget=null;nextBtn.classList.add("hidden");track=t;if(!t)return;trackCollision=createTrackCollisionQuery(t.points);shadowAlpha=0;const x=I32(t.startX*2),y=I32(t.startY*2);bike=new MotorcyclePhysics(x,y,{league:Number(leagueEl.value)});startGateX=track.points[track.startIndex][0]*2;started=bike.nodes[1].rawX>=startGateX;elapsed=0;running=false;cameraX=bike.center.x-110;cameraY=bike.center.y;statusEl.textContent=t.name.toUpperCase();timerEl.textContent="00:00.00";showBest();menu.classList.remove("hidden");finish.classList.add("hidden");draw()}
const I32=n=>n|0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fpLen=fpLength;
function resize(){const d=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);draw()}
function point(x,y){return {x:(x-cameraX)+110,y:470-(y-cameraY)}}
function lineTrack(){
 const p=track?.points;if(!p?.length)return;
 const left=(cameraX-110)*8192,right=(cameraX+370)*8192;
 let lo=0,hi=p.length-1;
 while(lo<hi){const m=(lo+hi)>>1;if(p[m][0]<left)lo=m+1;else hi=m;}
 const from=Math.max(0,lo-1);
 ctx.beginPath();
 const first=point(px(p[from][0]),px(p[from][1]));ctx.moveTo(first.x,first.y);
 for(let i=from+1;i<p.length&&p[i-1][0]<=right;i++){
  const q=point(px(p[i][0]),px(p[i][1]));ctx.lineTo(q.x,q.y);
 }
 ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle="#00ff00";ctx.lineWidth=2;ctx.stroke();
}
function perspectiveTrack(){
 if(!settingsState.perspective||!track?.points?.length||!bike)return;
 const p=track.points,body=bike.nodes[0],cx=body.rawX>>1,cy=body.rawY>>1;
 const left=(cameraX-110)*8192,right=(cameraX+370)*8192;
 let index=0;while(index<p.length-1&&p[index][0]<=left)index++;if(index>0)index--;
 const vector=(point)=>{const dx=cx-point[0],dy=cy+0x320000-point[1],d=fpLen(dx,dy)>>2||1;return {x:fpDiv(dx,d),y:fpDiv(dy,d)}};
 let offset=vector(p[index]);
 ctx.strokeStyle="#00aa00";ctx.lineWidth=1;
 for(let i=index;i<p.length-1;i++){
  const next=vector(p[i+1]);
  const a=point((p[i][0]+offset.x)/8192,(p[i][1]+offset.y)/8192);
  const b=point((p[i+1][0]+next.x)/8192,(p[i+1][1]+next.y)/8192);
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  const base=point(px(p[i][0]),px(p[i][1]));
  ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(a.x,a.y);ctx.stroke();
  if(i===track.startIndex)flag((p[i][0]+offset.x)/8192,(p[i][1]+offset.y)/8192,"start","START");
  if(i===track.finishIndex)flag((p[i][0]+offset.x)/8192,(p[i][1]+offset.y)/8192,"finish","FINISH");
  offset=next;
  if(p[i][0]>right)break;
 }
 const last=p[p.length-1],base=point(px(last[0]),px(last[1])),far=point((last[0]+offset.x)/8192,(last[1]+offset.y)/8192);
 ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(far.x,far.y);ctx.stroke();
}
function drawShadow(){
 if(!settingsState.shadows||!track?.points?.length||!bike)return;
 const p=track.points,n=bike.nodes;
 const minX=Math.min(n[1].rawX,n[2].rawX,n[5].rawX),maxX=Math.max(n[1].rawX,n[2].rawX,n[5].rawX);
 const left=(minX-0x10000)>>1;
 const right=(maxX+0x10000)>>1;
 const head=n[5].rawY>>1;
 const find=x=>{let lo=0,hi=p.length-1;while(lo<hi){const m=(lo+hi)>>1;if(p[m][0]<x)lo=m+1;else hi=m;}return Math.max(0,Math.min(p.length-2,lo>0?lo-1:0));};
 const k=find(left),i1=find(right);
 if(i1<k)return;
 let gap=Math.max(head-((p[k][1]+p[Math.min(i1+1,p.length-1)][1])>>1),0);
 if(head<=p[k][1]||head<=p[Math.min(i1+1,p.length-1)][1])gap=Math.min(gap,0x50000);
 shadowAlpha=fpMul(shadowAlpha,49152)+fpMul(gap,16384);
 if(shadowAlpha>0x88000)return;
 const gray=Math.max(0,Math.min(255,Number((BigInt(0x190000)*BigInt(shadowAlpha))>>32n)));
 const slopeAt=x=>{
  const a=p[x],b=p[x+1],dx=a[0]-b[0]||1;
  const slope=fpDiv(a[1]-b[1],dx);
  return fpMul(x===k?left:right,slope)+a[1]-fpMul(a[0],slope);
 };
 const y0=slopeAt(k),y1=slopeAt(i1);
 ctx.strokeStyle=`rgb(${gray},${gray},${gray})`;ctx.lineWidth=1;
 const draw=(x1,y1,x2,y2)=>{const a=point(px(x1),px(y1+0x10000)),b=point(px(x2),px(y2+0x10000));ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
 if(k===i1){draw(left,y0,right,y1);return;}
 draw(left,y0,p[k+1][0],p[k+1][1]);
 for(let j=k+1;j<i1;j++)draw(p[j][0],p[j][1],p[j+1][0],p[j+1][1]);
 draw(p[i1][0],p[i1][1],right,y1);
}
function flag(x,y,kind,label){const p=point(x,y),frame=Math.floor(performance.now()/90)%4,index=(kind==="start"?[2,0,1,0]:[4,3,5,3])[frame],img=sprites["s_flag_"+kind+index];if(img?.complete&&img.naturalWidth)ctx.drawImage(img,p.x-3,p.y-26);else{ctx.strokeStyle="#39413e";ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-40);ctx.stroke()}ctx.fillStyle="#28312e";ctx.font="10px Arial";ctx.fillText(label,p.x+4,p.y+13)}
function drawBike(){
 if(!bike)return;
 const n=bike.nodes,p=n.map(v=>({x:v.rawX|0,y:v.rawY|0}));
 const world=(x,y)=>point(x*4/65535,y*4/65535);
 const line=(a,b,color="#303030",width=2)=>{
  const A=world(a.x,a.y),B=world(b.x,b.y);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();
 };
 const sprite=(name,x,y,angle=0)=>{
  const im=sprites[name];if(!im?.complete||!im.naturalWidth)return;
  const w=im.naturalWidth/1.5,h=im.naturalHeight/1.5,q=world(x,y);
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(angle);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();
 };
 const ring=(x,y,r,color)=>{
  const q=world(x,y);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.stroke();
 };
 const rotate=(x,y,angle)=>{
  const c=fpCos(angle),sn=fpSin(angle);
  return {x:fpMul(c,x)-fpMul(sn,y),y:fpMul(sn,x)+fpMul(c,y)};
 };
 const wheel=(index)=>{
  const radius=0x1c000,j1=fpMul(radius,58982),league=Number(leagueEl.value);
  const small=league>=2||(league===1&&index===2);
  sprite(small?"s_wheel1":"s_wheel2",p[index].x,p[index].y,0);
  let wheelAngle=n[index].angleFixed||0;if(index===2)wheelAngle=Math.round(wheelAngle/1.75);
  let v=rotate(j1,0,wheelAngle);
  const step=0x141b2;
  for(let i=0;i<5;i++){
   line(p[index],{x:p[index].x+v.x,y:p[index].y+v.y},"#111",1);
   v=rotate(v.x,v.y,step);
  }
 };
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 // Main frame direction is shared by the original engine, fender and rider geometry.
 const dx=p[3].x-p[4].x,dy=p[3].y-p[4].y,d=fpLen(dx,dy)||1;
 const ux=fpDiv(dx,d),uy=fpDiv(dy,d),nx=-uy,ny=ux;
 // Original engine and front-fender attachment offsets.
 const a0=p[0],a3=p[3],a4=p[4];
 const eX=(a0.x>>1)+(a3.x>>1)+nx-fpMul(ux,32768);
 const eY=(a0.y>>1)+(a3.y>>1)+ux-fpMul(uy,32768);
 const fX=(a0.x>>1)+(a4.x>>1)+nx-fpMul(ux,0x1cccc);
 const fY=(a0.y>>1)+(a4.y>>1)+ux-fpMul(uy,0x20000);
 const engineAngle=Math.atan2(a0.y-a3.y,a0.x-a3.x)-Math.PI;
 const fenderAngle=Math.atan2(a0.y-a4.y,a0.x-a4.x)-Math.PI+Math.PI/12;
 if(settingsState.bikeSprite){sprite("s_engine",eX,eY,engineAngle);sprite("s_fender",fX,fY,fenderAngle)}
 // Original renderer paints engine/fender first, then wheels and their rotating spokes.
 wheel(1);wheel(2);
 if(!settingsState.bikeSprite)line(p[3],p[1],"#303030",2);
 // Rider silhouette: the original three-pose fixed-point skeleton interpolated by lean.
 const D=[[0x2e666,0xfffe999a],[0x3e666,0xfffc6667],[0x51999,0xfffe4000],[0x60000,-42598],[0x49999,6553],[0x10000,0xfffecccd],[13107,0xfffecccd],[0x46666,0x14ccc]];
 const C=[[0x2cccc,-39321],[0x40000,0xfffe0000],[0x60000,0xffff0000],[0x70000,-39321],[0x48000,6553],[16384,0xfffdcccd],[13107,0xfffecccd],[0x46666,0x14ccc]];
 const M=[[0x26666,13107],[0x48000,-13107],[0x59999,0x19999],[0x63333,0x2b333],[0x54ccc,0x11999],[39321,0xfffe8000],[13107,-52428],[0x46666,0x14ccc]];
 const U=[[0x2e666,0xfffe4ccd],[0x4b333,0xfffc6667],[0x51999,0xfffe4000],[0x60000,-58982],[0x40000,0x18000],[0x10000,0xfffe199a],[13107,0xfffecccd],[0x46666,0x14000]];
 const K=[[0x2cccc,-52428],[0x40000,0xfffd8000],[0x63333,0xffff0000],[0x6cccc,-39321],[0x39999,39321],[16384,0xfffdcccd],[13107,0xfffecccd],[0x46666,0x14000]];
 const S=[[0x26666,13107],[0x48000,-13107],[0x59999,0x16666],[0x63333,0x2e666],[0x54ccc,0x11999],[39321,0xfffe8000],[13107,-52428],[0x48000,0x14000]];
 const [poseD,poseC,poseM]=settingsState.driverSprite?[U,K,S]:[D,C,M];
 const tilt=clamp(bike.tilt|0,0,65536);
 let first,second,blend=0,pose=0;
 if(tilt<32768){first=poseD;second=poseC;blend=fpMul(tilt,0x20000);pose=0;}
 else if(tilt>32768){first=poseC;second=poseM;blend=fpMul(tilt-32768,0x20000);pose=1;}
 else {first=second=poseC;pose=0;}
 const pts=[];
 for(let i=0;i<8;i++){
  const ox=first===second?first[i][0]:fpMul(first[i][0],65536-blend)+fpMul(second[i][0],blend);
  const oy=first===second?first[i][1]:fpMul(first[i][1],65536-blend)+fpMul(second[i][1],blend);
  pts.push({x:I32(a0.x+fpMul(nx,ox)+fpMul(ux,oy)),y:I32(a0.y+fpMul(ny,ox)+fpMul(uy,oy))});
 }
 if(settingsState.driverSprite){
  const poseFactors=[45875,32768,52428];
  const bodyBlend=fpMul(poseFactors[pose],65536-blend)+fpMul(poseFactors[pose+1],blend);
  const part=(name,A,B,factor=32768)=>{
   const x=fpMul(A.x,65536-factor)+fpMul(B.x,factor),y=fpMul(A.y,65536-factor)+fpMul(B.y,factor);
   sprite(name,x,y,Math.atan2(B.y-A.y,B.x-A.x)-Math.PI);
  };
  part("s_blueleg",pts[5],pts[0]);part("s_blueleg",pts[0],pts[1]);
  part("s_bluebody",pts[1],pts[2],bodyBlend);part("s_bluearm",pts[2],pts[4]);
  const helmetDeg=Math.atan2(dy,dx)*180/Math.PI-100+(tilt>32768?18:0);
  sprite("s_helmet",pts[3].x,pts[3].y,helmetDeg*Math.PI/180);
 }else{
  line(pts[5],pts[0],"#151515",2);line(pts[0],pts[1],"#151515",2);
  line(pts[1],pts[2],"#003d78",2);line(pts[2],pts[4],"#003d78",2);
  line(pts[4],pts[7],"#003d78",2);ring(pts[3].x,pts[3].y,4,"#9c0000");
 }
 sprite("s_steering",pts[7].x,pts[7].y,0);sprite("s_steering",pts[6].x,pts[6].y,0);
 // Original chassis brace and secondary frame triangulation.
 const v=(x,y)=>({x:I32(x),y:I32(y)});
 const q=p[2],front=p[1],rear=p[4],upper=p[3];
 const k2=v(q.x+fpMul(nx,32768),q.y+fpMul(ny,32768));
 const i3=v(q.x-fpMul(nx,32768),q.y-fpMul(ny,32768));
 const k3=v(a0.x+fpMul(ux,32768),a0.y+fpMul(uy,32768));
 const i4=v(k3.x-fpMul(ux,0x20000),k3.y-fpMul(uy,0x20000));
 const k4=v(i4.x+fpMul(nx,0x10000),i4.y+fpMul(ny,0x10000));
 const i5=v(i4.x+fpMul(ux,49152)+fpMul(nx,49152),i4.y+fpMul(uy,49152)+fpMul(ny,49152));
 const k5=v(i4.x+fpMul(nx,32768),i4.y+fpMul(ny,32768));
 const k6=v(rear.x-fpMul(ux,49152),rear.y-fpMul(uy,49152));
 const i7=v(k6.x-fpMul(nx,32768),k6.y-fpMul(ny,32768));
 const k7=v(k6.x-fpMul(ux,0x20000)+fpMul(nx,16384),k6.y-fpMul(uy,0x20000)+fpMul(ny,16384));
 const k8=v(upper.x+fpMul(nx,32768),upper.y+fpMul(ny,32768));
 const i9=v(upper.x+fpMul(nx,0x1c000)-fpMul(ux,32768),upper.y+fpMul(ny,0x1c000)-fpMul(uy,32768));
 if(!settingsState.bikeSprite){
  line(k2,k4,"#444",1);line(i3,i4,"#444",1);line(k3,i4,"#444",2);
  line(k3,upper,"#444",2);line(i5,k8,"#444",1);line(k8,i9,"#444",1);
  line(upper,front,"#444",1);line(i9,front,"#444",1);line(k4,i7,"#444",1);
  line(i5,k6,"#444",1);line(k6,k7,"#444",1);line(i7,k7,"#444",1);
 }
 ctx.restore();

}function draw(){ctx.fillStyle="#dce4e2";ctx.fillRect(0,0,W,H);ctx.fillStyle="#cbd7d4";for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(i*76+20,110+(i%3)*24,34,0,7);ctx.fill()}if(!track)return;const sx=track.points[track.startIndex],ex=track.points[track.finishIndex];const lookAhead=settingsState.lookAhead&&bike?clamp(bike.speed*0.2,-30,80):0;const targetX=Math.max(px(track.points[0][0])-110,Math.min(px(track.points.at(-1)[0])-370,bike?bike.center.x-110+lookAhead:cameraX));cameraX+=(targetX-cameraX)*0.125;const targetY=bike?bike.center.y:cameraY;cameraY+=(targetY-cameraY)*0.125;perspectiveTrack();drawShadow();drawBike();lineTrack();if(sx)flag(px(sx[0]),px(sx[1]),"start","START");if(ex)flag(px(ex[0]),px(ex[1]),"finish","FINISH");const startLine=px(track.points[track.startIndex][0]),finishLine=px(track.points[track.finishIndex][0]);const span=Math.max(1,finishLine-startLine);const progress=clamp((bike.nodes[1].x-startLine)/span,0,1);ctx.fillStyle="#c4c4c4";ctx.fillRect(0,0,W,3);ctx.fillStyle="#29aa27";ctx.fillRect(0,0,W*progress,3)}
function pauseGame(){if(!running)return;running=false;cancelAnimationFrame(raf);last=0;Object.keys(keys).forEach(k=>setKey(k,false));pauseEl.classList.remove("hidden");document.querySelector("#resume")?.focus()}
function resumeGame(){if(running||pauseEl.classList.contains("hidden"))return;pauseEl.classList.add("hidden");running=true;last=0;raf=requestAnimationFrame(loop)}
function reset(){pauseEl.classList.add("hidden");if(restartTimer)clearTimeout(restartTimer);restartTimer=0;nextTarget=null;nextBtn.classList.add("hidden");if(!track)return;const x=I32(track.startX*2),y=I32(track.startY*2);bike=new MotorcyclePhysics(x,y,{league:Number(leagueEl.value)});startGateX=track.points[track.startIndex][0]*2;started=bike.nodes[1].rawX>=startGateX;elapsed=0;acc=0;last=0;running=true;menu.classList.add("hidden");finish.classList.add("hidden");cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function end(msg){
 running=false;statusEl.textContent=msg;finish.querySelector("b").textContent=msg;
 if(msg==="ФИНИШ!"){
  completeTrack();
  if(saveHighScore()&&bestEl)bestEl.textContent="РЕЗУЛЬТАТ В ТАБЛИЦЕ: "+formatCentiseconds(Math.round(elapsed*100));
 }
 pauseEl.classList.add("hidden");finish.classList.remove("hidden");
 if(msg==="АВАРИЯ"){if(settingsState.vibrate&&navigator.vibrate)navigator.vibrate(100);nextTarget=null;nextBtn.classList.add("hidden");
  const delay=bike?.crashed?1000:3000;
  restartTimer=setTimeout(()=>{restartTimer=0;if(!running&&!finish.classList.contains("hidden"))reset()},delay);
 }
}
function step(){const wasStarted=started;bike.stepAdaptive(DT,keys,trackCollision);const frontX=bike.nodes[1].rawX;if(!started&&frontX>=startGateX)started=true;if(wasStarted)elapsed+=DT;if(bike.crashed||bike.broken)end("АВАРИЯ");else if(started&&frontX>=track.points[track.finishIndex][0]*2)end("ФИНИШ!");timerEl.textContent=formatCentiseconds(Math.floor(elapsed*100))}
function loop(ts){if(!running)return;if(!last)last=ts;acc+=Math.min(.1,(ts-last)/1000);last=ts;while(acc>=DT&&running){step();acc-=DT}draw();if(running)raf=requestAnimationFrame(loop)}
function setKey(k,v){keys[k]=v;document.querySelectorAll('[data-key="'+k+'"]').forEach(b=>b.classList.toggle("active",v))}
const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"gas",ArrowDown:"brake",KeyW:"gas",KeyS:"brake",KeyA:"left",KeyD:"right",Space:"gas",w:"gas",s:"brake",a:"left",d:"right"," ":"gas"};
function isTypingTarget(target){return target instanceof HTMLElement&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))}
window.addEventListener("keydown",e=>{
 const key=e.code||e.key;
 // Pause/resume must remain available even when a text field still has focus.
 if(key==="KeyP"||key==="p"||key==="P"||key==="Escape"){
  e.preventDefault();
  if(!e.repeat){if(running)pauseGame();else if(!pauseEl.classList.contains("hidden"))resumeGame()}
  return;
 }
 if(isTypingTarget(e.target))return;
 const action=map[e.code]??map[e.key]??map[e.key?.toLowerCase()];
 if(action){e.preventDefault();setKey(action,true)}
 if((key==="KeyR"||key==="r"||key==="R")&&running){e.preventDefault();reset()}
},true);
window.addEventListener("keyup",e=>{
 const action=map[e.code]??map[e.key]??map[e.key?.toLowerCase()];
 if(action){e.preventDefault();setKey(action,false)}
},true);
document.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setKey(k,true)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,()=>setKey(k,false)))});
document.querySelector("#start").addEventListener("click",reset);
document.querySelector("#resume").addEventListener("click",resumeGame);
document.querySelector("#pause-restart").addEventListener("click",reset);
document.querySelector("#pause-menu").addEventListener("click",()=>{running=false;pauseEl.classList.add("hidden");menu.classList.remove("hidden")});
importBtn.addEventListener("click",()=>packFile.click());
originalBtn.addEventListener("click",()=>{if(!originalArchive)return;archive=originalArchive;packId="original";categoryEl.replaceChildren();["Лёгкие","Средние","Сложные"].forEach((n,i)=>{const o=document.createElement("option");o.value=i;o.textContent=n;categoryEl.append(o)});applyProgress();categoryEl.value=String(savedSelection.group);fillTracks();levelEl.value=String(savedSelection.track);leagueEl.value=String(savedSelection.league);setTrack(selected());document.querySelector("#pack-info").textContent=archive.groups.reduce((n,g)=>n+g.length,0)+" ОРИГИНАЛЬНЫХ ТРАСС ИЗ MRG"});
packFile.addEventListener("change",async()=>{
 const file=packFile.files?.[0];if(!file)return;
 try{
  const buffer=await file.arrayBuffer(),header=parseMrgHeader(buffer);
  archive={byteLength:buffer.byteLength,groups:header.groups.map(group=>group.map(meta=>({...meta,...parseMrgTrack(buffer,meta.pointer)})))};
  packId="custom:"+file.name+":"+file.size+":"+file.lastModified;categoryEl.replaceChildren();
  archive.groups.forEach((group,i)=>{const o=document.createElement("option");o.value=i;o.textContent=["ГРУППА 1","ГРУППА 2","ГРУППА 3"][i];categoryEl.append(o)});
  categoryEl.value="0";applyProgress();levelEl.value="0";setTrack(selected());
  document.querySelector("#pack-info").textContent=file.name+" · "+archive.groups.reduce((n,g)=>n+g.length,0)+" ТРАСС";
 }catch(error){statusEl.textContent="ОШИБКА MRG";console.error(error)}
 packFile.value="";
});nextBtn.addEventListener("click",()=>{if(!nextTarget)return;const target=nextTarget;categoryEl.value=String(target.group);fillTracks();levelEl.value=String(target.track);setTrack(selected());reset()});
document.querySelector("#restart").addEventListener("click",reset);
document.querySelector("#back").addEventListener("click",()=>{if(restartTimer)clearTimeout(restartTimer);restartTimer=0;running=false;menu.classList.remove("hidden");finish.classList.add("hidden")});
categoryEl.addEventListener("change",()=>{fillTracks();setTrack(selected());saveSelection()});levelEl.addEventListener("change",()=>{setTrack(selected());saveSelection()});leagueEl.addEventListener("change",()=>{setTrack(selected());saveSelection()});
(async()=>{try{statusEl.textContent="ЗАГРУЗКА УРОВНЕЙ…";archive=await loadMrg("./assets/levels.mrg");originalArchive=archive;categoryEl.replaceChildren();["Лёгкие","Средние","Сложные"].forEach((n,i)=>{const o=document.createElement("option");o.value=i;o.textContent=n;categoryEl.append(o)});applyProgress();categoryEl.value=String(savedSelection.group);fillTracks();levelEl.value=String(savedSelection.track);leagueEl.value=String(savedSelection.league);setTrack(selected());document.querySelector("#pack-info").textContent=archive.groups.reduce((n,g)=>n+g.length,0)+" ОРИГИНАЛЬНЫХ ТРАСС ИЗ MRG"}catch(e){statusEl.textContent="ОШИБКА";document.querySelector(".overlay p").textContent=e.message;console.error(e)}})();
new ResizeObserver(resize).observe(canvas);resize();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("../service-worker.js").catch(() => {}));
}
