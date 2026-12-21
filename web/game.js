const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d", { alpha: false });
const menu = document.querySelector("#menu");
const finish = document.querySelector("#finish");
const statusEl = document.querySelector("#status");
const timerEl = document.querySelector("#timer");

const W = 480, H = 640;
const FP = 65536;
const fp = n => Math.round(n * FP);
const num = n => n / FP;

// Fixed-point helpers mirror the original engine's 16.16 representation.
// The actual Physics.java simulation is intentionally not approximated here;
// this first browser shell is a rendering/input harness for the faithful port.
const fixed = {
  mul: (a,b) => Math.trunc((a * b) / FP),
  div: (a,b) => Math.trunc((a * FP) / b),
  sin: a => fp(Math.sin(num(a))),
  cos: a => fp(Math.cos(num(a)))
};

const keys = { left:false, right:false, gas:false, brake:false };
let running = false, crashed = false, elapsed = 0, last = 0, raf = 0;
let bike = { x:90, y:0, vx:0, vy:0, angle:0, spin:0 };
const ground = [
  {x:0,y:505},{x:90,y:505},{x:150,y:480},{x:210,y:515},
  {x:280,y:470},{x:350,y:492},{x:420,y:445},{x:480,y:455}
];

function resize(){
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width*dpr); canvas.height = Math.round(r.height*dpr);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  draw();
}
function terrainY(x){
  const i = Math.max(0, Math.min(ground.length-2, ground.findIndex((p,j)=>j<ground.length-1 && x>=p.x && x<=ground[j+1].x)));
  const a=ground[i], b=ground[i+1], t=Math.max(0,Math.min(1,(x-a.x)/(b.x-a.x)));
  return a.y+(b.y-a.y)*t;
}
function reset(){
  bike={x:90,y:terrainY(90)-34,vx:0,vy:0,angle:0,spin:0};
  elapsed=0;crashed=false;running=true;last=0;
  finish.classList.add("hidden");menu.classList.add("hidden");
  statusEl.textContent="УРОВЕНЬ 1"; cancelAnimationFrame(raf); raf=requestAnimationFrame(loop);
}
function drawBike(){
  ctx.save();ctx.translate(bike.x,bike.y);ctx.rotate(bike.angle);
  const wheel=(x)=>{ctx.beginPath();ctx.arc(x,0,13,0,Math.PI*2);ctx.fillStyle="#202326";ctx.fill();ctx.beginPath();ctx.arc(x,0,8,0,Math.PI*2);ctx.strokeStyle="#aab0ad";ctx.lineWidth=2;ctx.stroke()};
  ctx.strokeStyle="#25282a";ctx.lineWidth=5;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(-27,0);ctx.lineTo(-4,-18);ctx.lineTo(27,0);ctx.lineTo(-27,0);ctx.moveTo(-4,-18);ctx.lineTo(15,-23);ctx.stroke();
  ctx.strokeStyle="#d84c32";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-9,-21);ctx.lineTo(12,-22);ctx.stroke();
  ctx.strokeStyle="#27292b";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(7,-22);ctx.lineTo(17,-34);ctx.moveTo(-8,-21);ctx.lineTo(-18,-34);ctx.stroke();
  wheel(-27);wheel(27);
  ctx.fillStyle="#e8c94b";ctx.beginPath();ctx.arc(2,-40,9,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#222";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,-31);ctx.lineTo(-7,-13);ctx.lineTo(10,-8);ctx.stroke();
  ctx.restore();
}
function draw(){
  ctx.fillStyle="#dce4e2";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="#cbd7d4";for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(i*75+20,120+(i%3)*25,34,0,7);ctx.fill()}
  ctx.fillStyle="#edf0e8";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,terrainY(W));for(let i=ground.length-1;i>=0;i--)ctx.lineTo(ground[i].x,ground[i].y);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(0,ground[0].y);ground.forEach(p=>ctx.lineTo(p.x,p.y));ctx.strokeStyle="#303b39";ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle="#aab8a9";ctx.beginPath();ctx.moveTo(0,ground[0].y+8);ground.forEach(p=>ctx.lineTo(p.x,p.y+8));ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  ctx.strokeStyle="#f7f7ee";ctx.lineWidth=2;ctx.setLineDash([8,9]);ctx.beginPath();ctx.moveTo(0,ground[0].y+22);ctx.lineTo(W,ground.at(-1).y+22);ctx.stroke();ctx.setLineDash([]);
  drawBike();
}
function loop(ts){
  if(!running)return;
  if(!last)last=ts;const dt=Math.min((ts-last)/1000,.032);last=ts;
  if(!crashed){
    elapsed+=dt;
    // Temporary controllable chassis preview. Replace with the original
    // Physics.java state integrator before calling this a fidelity build.
    const throttle=(keys.gas?1:0)-(keys.brake?.65:0);
    bike.vx=Math.max(-110,Math.min(190,bike.vx+throttle*145*dt));
    bike.vx*=Math.pow(.985,dt*60);
    bike.x+=bike.vx*dt;
    bike.angle+=(keys.left?-1:0)+(keys.right?1:0);
    bike.angle*=Math.pow(.92,dt*60);
    bike.x=Math.max(32,Math.min(W-32,bike.x));
    const gy=terrainY(bike.x)-34;
    bike.y+=(gy-bike.y)*Math.min(1,dt*10);
    if(Math.abs(bike.angle)>1.25){crashed=true;statusEl.textContent="АВАРИЯ";finish.classList.remove("hidden")}
    timerEl.textContent=new Date(elapsed*1000).toISOString().slice(14,23);
  }
  draw();raf=requestAnimationFrame(loop);
}
function setKey(k,v){if(k in keys){keys[k]=v;document.querySelectorAll('[data-key="'+k+'"]').forEach(b=>b.classList.toggle("active",v))}}
const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"gas",Space:"gas",ArrowDown:"brake"};
window.addEventListener("keydown",e=>{if(map[e.code]){e.preventDefault();setKey(map[e.code],true)}if(e.code==="KeyR")reset();if(e.code==="Escape"){running=false;menu.classList.remove("hidden");finish.classList.add("hidden")}});
window.addEventListener("keyup",e=>{if(map[e.code]){e.preventDefault();setKey(map[e.code],false)}});
document.querySelectorAll("[data-key]").forEach(b=>{
  const k=b.dataset.key;
  b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setKey(k,true)});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>setKey(k,false));
});
document.querySelector("#start").addEventListener("click",reset);
document.querySelector("#restart").addEventListener("click",reset);
document.querySelector("#back").addEventListener("click",()=>{running=false;finish.classList.add("hidden");menu.classList.remove("hidden");statusEl.textContent="ГОТОВ"});
new ResizeObserver(resize).observe(canvas);resize();