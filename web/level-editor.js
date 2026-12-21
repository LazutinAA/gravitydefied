const STORAGE_KEY="gravity-defied-custom-levels-v2";
const SCALE=8192;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function normalizeLevel(raw){
 if(!raw||!Array.isArray(raw.points)||raw.points.length<3)throw new Error("В уровне должно быть минимум три точки");
 const points=raw.points.map(p=>{if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw new Error("Некорректная точка");const x=Math.round(p[0]),y=Math.round(p[1]);if(x< -0x7fffffff||x>0x7fffffff||y< -0x80000000||y>0x7fffffff)throw new Error("Координаты вне диапазона");return [x,y]});
 for(let i=1;i<points.length;i++)if(points[i][0]<=points[i-1][0])throw new Error("Точки трассы должны идти слева направо с возрастающим X");
 const startIndex=clamp(Math.round(raw.startIndex??1),1,points.length-2),finishIndex=clamp(Math.round(raw.finishIndex??points.length-1),startIndex+1,points.length-1);
 const startX=startIndex===1?points[0][0]-1:points[startIndex-2][0];
 const startY=Math.min(0x7fffffff,points[startIndex-1][1]+0x20000);
 const finishX=points[finishIndex-1][0];
 return {schemaVersion:2,name:String(raw.name||"МОЯ ТРАССА").slice(0,32),points,startIndex,finishIndex,startX,startY,finishX,finishY:points[finishIndex][1]};
}
function loadSaved(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(x)?x.map(normalizeLevel):[]}catch{return []}}
export function createLevelEditor({onPlay}){
 const root=document.createElement("section");root.id="level-editor";root.className="level-editor hidden";
 root.innerHTML=`<div class="editor-head"><b>РЕДАКТОР ТРАСС</b><button data-action="close">✕</button></div>
 <div class="editor-toolbar"><input data-name maxlength="32" value="МОЯ ТРАССА" aria-label="Название уровня"><button data-action="select">ВЫБРАТЬ</button><button data-action="start">СТАРТ</button><button data-action="finish">ФИНИШ</button><button data-action="delete">УДАЛИТЬ</button></div>
 <canvas width="1000" height="520" aria-label="Поле редактирования трассы"></canvas>
 <p class="editor-help">Нажми на поле, чтобы добавить точку. Перетаскивай точки для изменения трассы. X всегда возрастает слева направо.</p>
 <div class="editor-actions"><button data-action="new">НОВАЯ</button><button data-action="save">СОХРАНИТЬ</button><button data-action="play">ИГРАТЬ</button><button data-action="export">ЭКСПОРТ JSON</button><button data-action="import">ИМПОРТ JSON</button><input data-file type="file" accept=".json,application/json" hidden></div><small data-status></small><div class="editor-saved"><label>СОХРАНЁННЫЕ УРОВНИ <select data-level><option value="">— выбрать —</option></select></label></div>`;
 document.querySelector(".screen").append(root);
 const canvas=root.querySelector("canvas"),ctx=canvas.getContext("2d"),name=root.querySelector("[data-name]"),status=root.querySelector("[data-status]"),levelSelect=root.querySelector("[data-level]"),file=root.querySelector("[data-file]");
 let points=[],startIndex=0,finishIndex=1,selected=-1,mode="select",drag=-1,levels=loadSaved();
 const say=t=>status.textContent=t;
 export function screenToWorld(x,y){return [Math.round(x*SCALE),Math.round((520-y)*SCALE)]}
 const world=screenToWorld;
 function fresh(){points=[world(80,360),world(280,320),world(500,390),world(720,300),world(920,350)];startIndex=1;finishIndex=points.length-1;selected=-1;name.value="МОЯ ТРАССА";render()}
 function screenPoint(p){return [p[0]/SCALE,520-p[1]/SCALE]}
 function render(){
  ctx.fillStyle="#dce4e2";ctx.fillRect(0,0,1000,520);ctx.strokeStyle="#c1ceca";ctx.lineWidth=1;
  for(let x=0;x<1000;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,520);ctx.stroke()}
  for(let y=0;y<520;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1000,y);ctx.stroke()}
  if(points.length){ctx.beginPath();points.forEach((p,i)=>{const [x,y]=screenPoint(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle="#078b18";ctx.lineWidth=5;ctx.lineJoin="round";ctx.stroke()}
  points.forEach((p,i)=>{const [x,y]=screenPoint(p);ctx.beginPath();ctx.arc(x,y,i===selected?11:7,0,Math.PI*2);ctx.fillStyle=i===startIndex?"#159b35":i===finishIndex?"#d34a32":i===selected?"#e7c72c":"#252525";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke()});
  ctx.fillStyle="#159b35";ctx.font="bold 18px Arial";ctx.fillText("СТАРТ",10,25);ctx.fillStyle="#d34a32";ctx.fillText("ФИНИШ",900,25);
 }
 function pointAt(e){const r=canvas.getBoundingClientRect();return [clamp((e.clientX-r.left)*1000/r.width,0,999),clamp((e.clientY-r.top)*520/r.height,0,519)]}
 function nearest(x,y){let best=-1,dist=22**2;points.forEach((p,i)=>{const [px,py]=screenPoint(p),d=(px-x)**2+(py-y)**2;if(d<dist){dist=d;best=i}});return best}
 canvas.addEventListener("pointerdown",e=>{const [x,y]=pointAt(e),hit=nearest(x,y);if(mode==="start"||mode==="finish"){if(hit>=0){if(mode==="start"&&hit>=1&&hit<finishIndex)startIndex=hit;if(mode==="finish"&&hit>startIndex)finishIndex=hit;selected=hit;render()}return}
  if(hit>=0){selected=hit;drag=hit;canvas.setPointerCapture(e.pointerId);render();return}
  const w=world(x,y),idx=points.findIndex(p=>p[0]>w[0]);if(idx<0)points.push(w);else points.splice(idx,0,w);
  selected=points.findIndex(p=>p===w);if(points.length===2){startIndex=0;finishIndex=1}else{if(selected<=startIndex)startIndex++;if(selected<=finishIndex)finishIndex++}render();
 });
 canvas.addEventListener("pointermove",e=>{if(drag<0)return;const [x,y]=pointAt(e),w=world(x,y),lo=drag?points[drag-1][0]+2:0,hi=drag<points.length-1?points[drag+1][0]-2:200000;points[drag]=[clamp(w[0],lo,hi),w[1]];render()});
 const stop=()=>{drag=-1};canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);
 function snapshot(){return normalizeLevel({name:name.value,points,startIndex,finishIndex})}
 function refreshSaved(){levelSelect.replaceChildren(new Option("— выбрать —",""));levels.forEach((l,i)=>levelSelect.add(new Option(l.name+" ("+l.points.length+")",String(i))))}
 function download(data,filename){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url)}
 root.addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;const action=b.dataset.action;
  try{
   if(action==="close"){root.classList.add("hidden");return}
   if(action==="new"){fresh();say("Новая трасса");return}
   if(action==="select")mode="select";if(action==="start"||action==="finish")mode=action;
   if(action==="delete"&&selected>=0){if(points.length<=3)throw new Error("Нужно оставить минимум три точки");points.splice(selected,1);if(selected<=startIndex)startIndex=Math.max(0,startIndex-1);if(selected<=finishIndex)finishIndex=Math.max(startIndex+1,finishIndex-1);selected=-1;render()}
   if(action==="save"){const l=snapshot(),i=levels.findIndex(x=>x.name===l.name);if(i>=0)levels[i]=l;else levels.push(l);localStorage.setItem(STORAGE_KEY,JSON.stringify(levels));refreshSaved();levelSelect.value=String(i>=0?i:levels.length-1);say("Сохранено в этом браузере")}
   if(action==="play"){const l=snapshot();root.classList.add("hidden");onPlay(l)}
   if(action==="export"){download(snapshot(),(name.value||"level").replace(/[^\w-]+/g,"_")+".json");say("JSON экспортирован")}
   if(action==="import")file.click();
   render();
  }catch(err){say(err.message)}
 });
 levelSelect.addEventListener("change",()=>{if(levelSelect.value==="")return;const l=levels[+levelSelect.value];points=l.points.map(p=>[...p]);startIndex=l.startIndex;finishIndex=l.finishIndex;name.value=l.name;selected=-1;render();say("Уровень загружен")});
 file.addEventListener("change",async()=>{try{const l=normalizeLevel(JSON.parse(await file.files[0].text()));points=l.points;startIndex=l.startIndex;finishIndex=l.finishIndex;name.value=l.name;selected=-1;render();say("JSON импортирован")}catch(e){say("Ошибка импорта: "+e.message)}file.value=""});
 refreshSaved();fresh();
 return {open(){root.classList.remove("hidden");render()},getSaved(){return levels.slice()}};
}
