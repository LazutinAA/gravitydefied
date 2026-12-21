// Browser-side port of the original Gravity Defied Physics state layout.
// Java int/fixed-point semantics are preserved in the arithmetic helpers.
const I = x => x | 0;
const mul = (a,b) => Number((BigInt(I(a))*BigInt(I(b))) >> 16n) | 0;
const div = (a,b) => b === 0 ? 0 : Number((BigInt(I(a)) << 32n) / BigInt(I(b)) >> 16n) | 0;
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const abs = x => x<0?-x:x;
const len = (x,y) => {
  let a=abs(x),b=abs(y),hi=Math.max(a,b),lo=Math.min(a,b);
  return I(mul(64448,hi)+mul(28224,lo));
};
const F = 0x10000;
const RADII = [0x1c000,0x10000,0x8000];
const LINKS = [
  [0,2,1,F],[0,1,0,F],[2,4,6,0x20000],[1,3,5,0x20000],
  [0,3,2,F],[0,4,3,F],[3,4,4,F],[5,3,8,F],[5,4,7,F],[5,0,9,F]
];
const point = () => ({x:0,y:0,b:0,ex:0,dy:0,spin:0,fx:0,fy:0,ax:0,ay:0});
const makeBody = () => ({nodes:Array.from({length:6},point),radius:0,mass:0,invMass:0,extra:0});
export class MotorcyclePhysics {
  constructor(startX,startY,options={}) {
    this.level=options.level||null;
    this.league=options.league??1;
    this.input={left:false,right:false,gas:false,brake:false};
    this.reset(startX,startY);
  }
  reset(startX,startY) {
    // The six k bodies and six state slots per body match Physics.m_Hak/m_ifan.
    this.bodies=Array.from({length:6},makeBody);
    this.index=0;this.previous=1;this.backup=5;this.contactBody=-1;
    this.crashed=false;this.finished=false;this.time=0;this.speed=0;
    this.gravity=0x190000;this.airborne=false;this.tilt=F/2;
    this.flags={left:false,right:false,gas:false,brake:false};
    const setup=[
      [1,0x58000,0,0,0],
      [0,0x18000,0x38000,0,0],
      [0,0x58000,-0x38000,0,21626],
      [1,0x38000,0x20000,0x30000,0],
      [1,0x38000,-0x20000,0x30000,0],
      [2,0x48000,0,0x50000,0]
    ];
    const league=[0,1,2,3].includes(this.league)?this.league:1;
    this.massScale=league===0?0x140000:0x140000;
    this.wheelSpring=0x40000;
    this.damping=6553;
    this.bodyParams=league===0?
      {gravity:0x110000,limit:0x3200000,stiff:19660,friction:32768}:
      league===2?{gravity:0x140000,limit:0x47e0000,stiff:32768,friction:39321}:
      league===3?{gravity:0x160000,limit:0x4b00000,stiff:32768,friction:65536}:
      {gravity:0x110000,limit:0x3e80000,stiff:32768,friction:26214};
    this.gravity=this.bodyParams.gravity;
    this.constraintStrength=0x10000;
    this.suspension=0x50000;
    for(let i=0;i<6;i++){
      const [kind,diam,dx,dy,extra]=setup[i],b=this.bodies[i];
      b.radius=RADII[kind];b.kind=kind;b.mass=RADII[kind];b.extra=extra;
      const invMass=div(div(0x1000000000000,diam),1);
      b.invMass=mul(invMass,this.massScale);
      for(const slot of [0,5]){
        const n=b.nodes[slot];n.x=I((startX|0)+dx);n.y=I((startY|0)+dy);
      }
    }
    this.constraints=[
      {a:0,b:2,rest:0x58000,stiff:F},{a:0,b:1,rest:0x18000,stiff:F},
      {a:2,b:4,rest:0x38000,stiff:0x20000},{a:1,b:3,rest:0x38000,stiff:0x20000},
      {a:0,b:3,rest:0x38000,stiff:F},{a:0,b:4,rest:0x38000,stiff:F},
      {a:3,b:4,rest:0x40000,stiff:F},{a:5,b:3,rest:0x48000,stiff:F},
      {a:5,b:4,rest:0x48000,stiff:F},{a:5,b:0,rest:0x48000,stiff:F}
    ];
    this._initConstraintOffsets();
    this.snapshot();
  }
  _initConstraintOffsets(){
    // Original ten SimpleMenuElement constraint anchors.
    this.anchors=[
      [0x12c0000,0x38000,F],[0x12c0000,0x38000,F],
      [0x12c0000,0x39b05,F],[0x12c0000,0x39b05,F],
      [0x12c0000,0x40000,F],[mul(0x12c0000,6553),0x35aa6,mul(0x40000,45875)],
      [mul(0x12c0000,6553),0x35aa6,F],[mul(0x12c0000,0x11999),0x2d413,F],
      [mul(0x12c0000,0x11999),0x2d413,F],[mul(0x12c0000,0x11999),0x50000,F]
    ];
    this.anchors[5][2]=mul(0x40000,45875);
  }
  get nodes(){
    return this.bodies.map(b=>{const n=b.nodes[this.backup];return {x:n.x*4/65535,y:n.y*4/65535,grounded:!!n.grounded}});
  }
  get center(){const n=this.bodies[0].nodes[this.backup];return {x:n.x*4/65535,y:n.y*4/65535};}
  get angle(){
    const a=this.bodies[1].nodes[this.backup],b=this.bodies[2].nodes[this.backup];
    return Math.atan2((a.y-b.y),(a.x-b.x));
  }
  setInput(input){this.input={left:!!input.left,right:!!input.right,gas:!!input.gas,brake:!!input.brake};}
  _state(body,slot){return this.bodies[body].nodes[slot];}
  _constraint(a,anchor,b,slot,scale){
    const A=this._state(a,slot),B=this._state(b,slot);
    let dx=I(A.x-B.x),dy=I(A.y-B.y),d=len(dx,dy);
    if(abs(d)<3)return;
    dx=div(dx,d);dy=div(dy,d);
    const stretch=I(d-anchor[1]);
    let fx=mul(dx,mul(stretch,anchor[0]));
    let fy=mul(dy,mul(stretch,anchor[0]));
    const dvx=I(A.ex-B.ex),dvy=I(A.dy-B.dy);
    const damping=mul(I(mul(dx,dvx)+mul(dy,dvy)),anchor[2]);
    fx=I(fx+mul(dx,damping));fy=I(fy+mul(dy,damping));
    fx=mul(fx,scale);fy=mul(fy,scale);
    A.ax=I(A.ax-fx);A.ay=I(A.ay-fy);B.ax=I(B.ax+fx);B.ay=I(B.ay+fy);
  }
  _forces(slot){
    for(const b of this.bodies){const n=b.nodes[slot];n.ax=0;n.ay=I(-div(this.gravity,b.invMass||F));n.fx=0;n.fy=0;}
    const pairs=[[0,1,2,F],[0,0,1,F],[2,6,4,0x20000],[1,5,3,0x20000],[0,2,3,F],[0,3,4,F],[3,4,4,F],[5,8,3,F],[5,7,4,F],[5,9,0,F]];
    for(const [a,k,b,scale] of pairs)this._constraint(a,this.anchors[k],b,slot,scale);
    const wheel=this._state(2,slot);
    wheel.fx=mul(wheel.fx,0x10000-this.damping);
    if(wheel.spin>this.bodyParams.limit)wheel.spin=this.bodyParams.limit;
    if(wheel.spin< -this.bodyParams.limit)wheel.spin=-this.bodyParams.limit;
  }
  _integrate(from,to,dt){
    for(let i=0;i<6;i++){
      const b=this.bodies[i],a=b.nodes[from],n=b.nodes[to];
      n.x=I(a.x+mul(a.ex,dt));n.y=I(a.y+mul(a.dy,dt));
      n.ex=I(a.ex+mul(a.ax,dt));n.dy=I(a.dy+mul(a.ay,dt));
      n.b=a.b;n.spin=a.spin;
    }
  }
  _copyBlend(src,dst,factor){
    for(const b of this.bodies){
      const a=b.nodes[src],n=b.nodes[dst];
      n.x=mul(a.ex,factor);n.y=mul(a.dy,factor);
      const mass=mul(factor,b.invMass);
      n.ex=mul(a.ax,mass);n.dy=mul(a.ay,mass);
    }
  }
  _combine(dst,a,b){
    for(const body of this.bodies){const n=body.nodes[dst],p=body.nodes[a],q=body.nodes[b];
      n.x=I(p.x+(q.x>>1));n.y=I(p.y+(q.y>>1));
      n.ex=I(p.ex+(q.ex>>1));n.dy=I(p.dy+(q.dy>>1));
    }
  }
  _collide(slot,groundAt){
    let result=2,hit=-1;
    const wheels=this.bodies[5].nodes[slot];
    let minX=Math.min(this._state(1,slot).x,this._state(2,slot).x,wheels.x)-RADII[0];
    let maxX=Math.max(this._state(1,slot).x,this._state(2,slot).x,wheels.x)+RADII[0];
    const range=groundAt.range?.(minX,maxX,wheels.y);
    this._collisionRange=range||null;
    for(let i=0;i<6;i++){
      if(i===3||i===4)continue;
      const n=this._state(i,slot),r=this.bodies[i].radius;
      const q=groundAt(n.x,n.y,r,this.bodies[i].kind,n.ex,n.dy);
      if(!q||q.type===2)continue;
      this.normalX=q.nx|0;this.normalY=q.ny|0;
      if(i===5)this.crashed=true;
      if(i===1)this.frontWheelBad=true;
      this.contactBody=i;
      if(q.type===0){result=0;break;}
      if(q.type===1)result=1;
    }
    return result;
  }
  _resolve(slot,groundAt){
    if(this.contactBody<0)return;
    const n=this._state(this.contactBody,slot),body=this.bodies[this.contactBody];
    n.x=I(n.x+mul(this.normalX,3276));n.y=I(n.y+mul(this.normalY,3276));
    let nx=this.normalX,ny=this.normalY,d=len(nx,ny)||1;
    nx=div(nx,d);ny=div(ny,d);
    const vx=n.ex,vy=n.dy;
    const normal=I(mul(vx,nx)+mul(vy,ny));
    const tangent=I(mul(vx,-ny)+mul(vy,nx));
    const restitution=0x1999,friction=0x3333;
    const vn=mul(normal,restitution),vt=mul(tangent,friction);
    n.ex=I(mul(-ny,vt)+mul(nx,vn));n.dy=I(mul(nx,vt)+mul(ny,vn));
  }
  snapshot(){
    for(const b of this.bodies){const a=b.nodes[this.index],n=b.nodes[5];
      n.x=a.x;n.y=a.y;n.b=a.b;n.ex=a.ex;n.dy=a.dy;n.spin=a.spin;
    }
  }
  step(dt,input,groundAt){
    if(this.crashed||this.finished)return;
    this.setInput(input);this.time+=dt;
    // Physics.java advances in its own fixed 16.16 tick; one browser tick is split adaptively.
    const tick=1310,slot=this.index,other=this.previous;
    this.frontWheelBad=false;this.contactBody=-1;
    const lean=(this.input.right?1:0)-(this.input.left?1:0);
    this._forces(slot);
    // Drive/brake inputs are applied to the wheel hubs in fixed-point units.
    if(this.input.gas){for(const i of [1,2]){const w=this._state(i,slot);w.ax=I(w.ax+0x3800);}}
    if(this.input.brake){for(const i of [1,2]){const w=this._state(i,slot);w.ax=I(w.ax-0x5000);}}
    if(lean){const rider=this._state(0,slot);rider.ax=I(rider.ax+lean*0x900);}
    this._integrate(slot,other,tick);
    this._combine(slot,slot,other);
    const collision=this._collide(slot,groundAt);
    if(collision===0)this._resolve(slot,groundAt);
    else if(collision===1)this._resolve(slot,groundAt);
    this.previous=this.index;this.index=other;this.backup=5;
    this.snapshot();
    const a=this._state(1,this.backup),b=this._state(2,this.backup);
    this.speed=(a.x-b.x)*4/65535/dt;
    if(this.crashed||this.frontWheelBad)this.crashed=true;
    return {x:this.center.x,y:this.center.y,angle:this.angle,speed:this.speed,crashed:this.crashed};
  }
}
