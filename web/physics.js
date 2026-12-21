// Six-node motorcycle dynamics for the browser port.
// Coordinates are world pixels; constraints mirror the original Physics body topology.
const LINKS = [
  [0,1,28,0.92],[0,2,28,0.92],[1,2,56,0.78],
  [0,3,30,0.72],[0,4,30,0.72],[3,4,32,0.82],
  [5,3,24,0.76],[5,4,24,0.76],[5,0,40,0.58],
  [1,3,22,0.48],[2,4,22,0.48]
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class MotorcyclePhysics {
  constructor(x,y) { this.reset(x,y); }
  reset(x,y) {
    const offsets=[[0,0],[28,0],[-28,0],[16,24],[-16,24],[0,40]];
    this.nodes=offsets.map(([dx,dy])=>({x:x+dx,y:y+dy,px:x+dx,py:y+dy,grounded:false}));
    this.crashed=false; this.finished=false; this.speed=0; this.time=0;
    this.angle=0; this.angularVelocity=0;
  }
  get center() { const n=this.nodes[0]; return {x:n.x,y:n.y}; }
  get angleNow() {
    const a=this.nodes[1],b=this.nodes[2];
    return Math.atan2(a.y-b.y,a.x-b.x);
  }
  step(dt,input,groundAt) {
    if(this.crashed||this.finished)return;
    dt=clamp(dt,1/240,1/30); this.time+=dt;
    const n=this.nodes, sub=2, h=dt/sub;
    const lean=(input.right?1:0)-(input.left?1:0);
    for(let s=0;s<sub;s++) {
      for(let i=0;i<n.length;i++) {
        const p=n[i],vx=(p.x-p.px)*0.992,vy=(p.y-p.py)*0.992;
        p.px=p.x;p.py=p.y;
        let ax=0,ay=-480;
        if(input.gas && (i===1||i===2||i===0)) ax+=i===1?235:105;
        if(input.brake && (i===1||i===2||i===0)) ax-=i===1?300:135;
        if(i===0) ax+=lean*38;
        if(i===3||i===4) ax-=lean*22;
        p.x+=vx+ax*h*h;p.y+=vy+ay*h*h;
      }
      for(let pass=0;pass<7;pass++) {
        for(const [a,b,len,stiff] of LINKS) {
          const A=n[a],B=n[b],dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||0.0001;
          const error=(d-len)/d*stiff,ox=dx*error*0.5,oy=dy*error*0.5;
          A.x+=ox;A.y+=oy;B.x-=ox;B.y-=oy;
        }
        for(let i=0;i<n.length;i++) {
          const p=n[i],g=groundAt(p.x);
          if(!g)continue;
          const radius=(i===1||i===2)?11:(i===0?4:3);
          if(p.y+radius>g.y) {
            const penetration=p.y+radius-g.y;
            p.y-=penetration;
            const vx=p.x-p.px,vy=p.y-p.py;
            p.px=p.x-vx*0.84;
            p.py=p.y-Math.max(0,vy)*0.12;
            p.grounded=true;
          } else p.grounded=false;
        }
      }
    }
    const c=this.center;
    this.speed=(n[1].x-n[1].px+n[2].x-n[2].px)/(2*dt);
    this.angle=this.angleNow;
    this.angularVelocity=lean*0.65+(this.angle-this.angle)*0;
    const wheelContact=n[1].grounded||n[2].grounded;
    const upsideDown=Math.abs(this.angle)>2.05;
    const headImpact=n[0].grounded&&Math.abs(this.angle)>0.9;
    const folded=Math.hypot(n[1].x-n[2].x,n[1].y-n[2].y)<38;
    if(upsideDown||headImpact||folded||(!wheelContact&&Math.abs(this.angle)>2.55))this.crashed=true;
    return {x:c.x,y:c.y,angle:this.angle,speed:this.speed,crashed:this.crashed};
  }
}
