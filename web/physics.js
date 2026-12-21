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
export function createTrackCollisionQuery(points){
  const trackPoints=points||[];
  return function groundAt(rawX,rawY,radius,kind,vx,vy){
    if(trackPoints.length<2)return {type:2,nx:0,ny:0};
    const x=I(rawX)>>1,y=(I(rawY)>>1)-0x10000;
    const r=RADII[kind]||0x10000;
    const outer=mul((r+19660)>>1,(r+19660)>>1);
    const inner=mul((r-19660)>>1,(r-19660)>>1);
    let lo=0,hi=trackPoints.length-1;
    while(lo<hi){const m=(lo+hi)>>1;if(trackPoints[m][0]<x)lo=m+1;else hi=m;}
    let near=0,sumX=0,sumY=0;
    for(let i=Math.max(0,lo-2);i<=Math.min(trackPoints.length-2,lo+1);i++){
      const a=trackPoints[i],b=trackPoints[i+1],dx=I(a[0]-b[0]),dy=I(a[1]-b[1]);
      const d=I(mul(dx,dx)+mul(dy,dy));if(abs(d)<3)continue;
      let u=div(I(mul(x-a[0],-dx)+mul(y-a[1],-dy)),d);
      u=clamp(u,0,F);
      const cx=I(a[0]+mul(u,-dx)),cy=I(a[1]+mul(u,-dy));
      const ex=I(x-cx),ey=I(y-cy),distance=I(mul(ex,ex)+mul(ey,ey));
      const normalLength=len(dy,-dx)||1;
      const nx=div(dy,normalLength),ny=div(-dx,normalLength);
      const approach=I(mul(nx,vx)+mul(ny,vy));
      if(distance<inner&&approach<0)return {type:0,nx,ny};
      if(distance<outer&&approach<0){near++;sumX+=nx;sumY+=ny;}
    }
    if(near)return {type:1,nx:I(sumX/near),ny:I(sumY/near)};
    return {type:2,nx:0,ny:0};
  };
}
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
    this.crashed=false;this.broken=false;this.finished=false;this.time=0;this.speed=0;
    this.gravity=0x190000;this.airborne=false;this.tilt=F/2;this.cI=0;this.kI=0;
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
    this.xI=0x40000;
    this.damping=6553;
    this.bodyParams=league===0?
      {gravity:0x110000,limit:0x3200000,stiff:19660,friction:32768}:
      league===2?{gravity:0x140000,limit:0x47e0000,stiff:32768,friction:39321}:
      league===3?{gravity:0x160000,limit:0x4b00000,stiff:32768,friction:65536}:
      {gravity:0x110000,limit:0x3e80000,stiff:32768,friction:26214};
    this.gravity=0x190000;
    this.PI=league===3?0x160000:league===2?0x140000:0x110000;
    this.QI=league===3?0x4b00000:league===2?0x47e0000:league===0?0x3200000:0x3e80000;
    this.charI=league===3?0x360000:league===2?0x350000:0x320000;
    this.AI=league===3?0x10000:league===2?39321:league===0?32768:26214;
    this.longI=league===3?0x140000:0x50000;
    this.abI=league===0?327:6553;
    this.qI=league>=2?0x14a0000:0x12c0000;
    this.aeI=league===0?19660:32768;this.adI=league===0?19660:32768;this.WI=league===0?0:26214;
    this.constraintStrength=0x10000;
    this.suspension=0x50000;
    for(let i=0;i<6;i++){
      const [kind,diam,dx,dy,extra]=setup[i],b=this.bodies[i];
      b.radius=RADII[kind];b.kind=kind;b.mass=RADII[kind];b.extra=extra;
      const invMass=I(Math.floor((0x1000000000000/diam)/65536));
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
      [this.xI,0x38000,this.xI],[this.xI,0x38000,this.xI],
      [this.xI,0x39b05,this.xI],[this.xI,0x39b05,this.xI],
      [this.xI,0x40000,this.xI],[this.xI,0x35aa6,mul(this.xI,45875)],
      [this.xI,0x35aa6,this.xI],[this.xI,0x2d413,this.xI],
      [this.xI,0x2d413,this.xI],[this.xI,0x50000,this.xI]
    ];
  }
  get nodes(){
    return this.bodies.map(b=>{const n=b.nodes[this.backup];return {x:n.x*4/65535,y:n.y*4/65535,rawX:n.x,rawY:n.y,rotation:n.b/65536,angleFixed:n.b,angularVelocity:n.spin/65536,grounded:!!n.grounded}});
  }
  get center(){const a=this.bodies[1].nodes[this.backup],b=this.bodies[2].nodes[this.backup];return {x:(a.x+b.x)*2/65535,y:(a.y+b.y)*2/65535};}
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
  _qvV(){
    if(this.broken)return;
    if(this.input.gas&&this.cI>=-this.QI)this.cI=I(this.cI-this.charI);
    if(this.input.brake){
      this.cI=0;
      for(const i of [1,2]){
        const wheel=this._state(i,this.index);
        wheel.spin=mul(wheel.spin,0x10000-this.abI);
        if(wheel.spin<6553)wheel.spin=0;
      }
    }
    const mass=[11915,43690,11915,18724,18724,14563].map(v=>mul(v,0x140000));
    if(this.input.left){
      mass[0]=mul(18724,0x140000);mass[4]=mul(14563,0x140000);
      mass[3]=mul(18724,0x140000);mass[1]=mul(43690,0x140000);
      mass[2]=mul(10082,0x140000);
    }else if(this.input.right){
      mass[0]=mul(18724,0x140000);mass[4]=mul(18724,0x140000);
      mass[3]=mul(14563,0x140000);mass[1]=mul(26214,0x140000);
      mass[2]=mul(11915,0x140000);
    }
    for(let i=0;i<6;i++)this.bodies[i].invMass=mass[i];
    if(this.input.left||this.input.right){
      const a=this._state(1,this.index),b=this._state(2,this.index);
      const dx=I(a.x-b.x),dy=I(a.y-b.y),d=len(dx,dy)||1;
      const ux=div(dx,d),uy=div(dy,d),kx=-uy,ky=ux;
      if(this.input.left&&this.kI>-this.longI){
        let f=F;if(this.kI<0)f=div(this.longI-abs(this.kI),this.longI);
        const scale=mul(this.AI,f),vx=mul(kx,scale),vy=mul(ky,scale);
        const wx=mul(ux,scale),wy=mul(uy,scale);
        if(this.tilt>F/2)this.tilt=Math.max(0,this.tilt-1638);else this.tilt=Math.max(0,this.tilt-3276);
        const rear=this._state(4,this.index),front=this._state(3,this.index),head=this._state(5,this.index);
        rear.ex=I(rear.ex-vx);rear.dy=I(rear.dy-vy);
        front.ex=I(front.ex+vx);front.dy=I(front.dy+vy);
        head.ex=I(head.ex-wx);head.dy=I(head.dy-wy);
      }else if(this.input.right&&this.kI<this.longI){
        let f=F;if(this.kI>0)f=div(this.longI-this.kI,this.longI);
        const scale=mul(this.AI,f),vx=mul(kx,scale),vy=mul(ky,scale);
        const wx=mul(ux,scale),wy=mul(uy,scale);
        if(this.tilt>F/2)this.tilt=Math.min(F,this.tilt+1638);else this.tilt=Math.min(F,this.tilt+3276);
        const rear=this._state(4,this.index),front=this._state(3,this.index),head=this._state(5,this.index);
        rear.ex=I(rear.ex+vx);rear.dy=I(rear.dy+vy);
        front.ex=I(front.ex-vx);front.dy=I(front.dy-vy);
        head.ex=I(head.ex+wx);head.dy=I(head.dy+wy);
      }
    }else if(this.tilt<26214)this.tilt+=3276;
    else if(this.tilt>39321)this.tilt-=3276;
    else this.tilt=32768;
  }
  _forces(slot){
    for(const body of this.bodies){
      const n=body.nodes[slot];n.ax=0;n.ay=I(-div(this.gravity,body.invMass||F));n.fx=0;
    }
    const pairs=[[0,1,2,F],[0,0,1,F],[2,6,4,0x20000],[1,5,3,0x20000],[0,2,3,F],[0,3,4,F],[3,4,4,F],[5,8,3,F],[5,7,4,F],[5,9,0,F]];
    for(let i=0;i<pairs.length;i++){if(this.broken&&i<4)continue;const [a,k,b,scale]=pairs[i];this._constraint(a,this.anchors[k],b,slot,scale);}
    const wheel=this._state(2,slot);
    this.cI=mul(this.cI,0x10000-this.damping);
    wheel.fx=this.cI;
    wheel.spin=clamp(wheel.spin,-this.PI,this.PI);
    let sx=0,sy=0;
    for(const body of this.bodies){sx=I(sx+body.nodes[slot].ex);sy=I(sy+body.nodes[slot].dy);}
    const avgX=div(sx,0x60000),avgY=div(sy,0x60000);
    let max=0;
    for(const body of this.bodies){
      const n=body.nodes[slot],vx=I(n.ex-avgX),vy=I(n.dy-avgY),speed=len(vx,vy);
      if(speed>0x1e0000){n.ex=I(n.ex-div(vx,speed));n.dy=I(n.dy-div(vy,speed));}
      max=speed;
    }
    const vertical=(this._state(2,slot).y-this._state(0,slot).y)<0?-1:1;
    const velocity=(this._state(2,slot).ex-this._state(0,slot).ex)<0?-1:1;
    this.kI=vertical*velocity>0?max:-max;
    this.angularVelocitySign=this.kI;
  }
  _integrateVelocity(from,to,dt){
    for(const body of this.bodies){
      const a=body.nodes[from],n=body.nodes[to],scaled=mul(dt,body.invMass);
      n.x=mul(a.ex,dt);n.y=mul(a.dy,dt);
      n.ex=mul(a.ax,scaled);n.dy=mul(a.ay,scaled);
    }
  }
  _combine(dst,a,b){
    for(const body of this.bodies){
      const n=body.nodes[dst],p=body.nodes[a],q=body.nodes[b];
      n.x=I(p.x+(q.x>>1));n.y=I(p.y+(q.y>>1));
      n.ex=I(p.ex+(q.ex>>1));n.dy=I(p.dy+(q.dy>>1));
    }
  }
  _advance(dt){
    const va=this.index,wa=this.previous;
    this._forces(va);
    this._integrateVelocity(va,2,dt);
    this._combine(4,va,2);
    this._forces(4);
    this._integrateVelocity(4,3,dt>>1);
    this._combine(4,va,3);
    this._combine(wa,va,2);
    this._combine(wa,wa,3);
    for(let i=1;i<=2;i++){
      const n=this._state(i,va),out=this._state(i,wa);
      out.b=I(n.b+mul(dt,n.spin));
      out.spin=I(n.spin+mul(dt,mul(this.bodies[i].extra,n.fx)));
    }
  }
  _collide(slot,groundAt){
    let result=2;
    const front=this._state(1,slot),rear=this._state(2,slot);
    const dx=I(front.x-rear.x),dy=I(front.y-rear.y),d=len(dx,dy)||1;
    const offsetX=-div(dy,d),offsetY=div(dx,d);
    for(let i=0;i<6;i++){
      if(i===3||i===4)continue;
      const n=this._state(i,slot);
      if(i===0){n.x=I(n.x+offsetX);n.y=I(n.y+offsetY);}
      const q=groundAt(n.x,n.y,this.bodies[i].radius,this.bodies[i].kind,n.ex,n.dy);
      if(i===0){n.x=I(n.x-offsetX);n.y=I(n.y-offsetY);}
      if(!q||q.type===2)continue;
      this.normalX=q.nx|0;this.normalY=q.ny|0;this.contactBody=i;
      if(i===5)this.crashed=true;
      if(i===1)this.frontWheelBad=true;
      if(q.type===1){result=1;continue;}
      result=0;break;
    }
    return result;
  }
  _resolve(slot){
    if(this.contactBody<0)return;
    const body=this.bodies[this.contactBody],n=this._state(this.contactBody,slot);
    n.x=I(n.x+mul(this.normalX,3276));n.y=I(n.y+mul(this.normalY,3276));
    let i1,j1,l1,i2,j2;
    if(this.input.brake&&(this.contactBody===2||this.contactBody===1)&&n.spin<6553){
      i1=45875-this.WI;j1=13107;l1=39321;i2=26214-this.WI;j2=26214-this.WI;
    }else{
      i1=45875;j1=13107;l1=39321;i2=this.aeI;j2=this.adI;
    }
    const normalLength=len(this.normalX,this.normalY)||1;
    const nx=div(this.normalX,normalLength),ny=div(this.normalY,normalLength);
    const vx=n.ex,vy=n.dy;
    const j3=-I(mul(vx,nx)+mul(vy,ny));
    const k3=-I(mul(vx,-ny)+mul(vy,nx));
    const l3=I(mul(i1,n.spin)-mul(j1,div(k3,body.radius)));
    const i4=I(mul(i2,k3)-mul(l1,mul(n.spin,body.radius)));
    const j4=-mul(j2,j3);
    const k4=mul(-i4,-ny),l4=mul(-i4,nx);
    const i5=mul(-j4,nx),j5=mul(-j4,ny);
    n.spin=l3;n.ex=I(k4+i5);n.dy=I(l4+j5);
  }
  snapshot(){
    for(const b of this.bodies){const a=b.nodes[this.index],n=b.nodes[5];
      n.x=a.x;n.y=a.y;n.b=a.b;n.ex=a.ex;n.dy=a.dy;n.spin=a.spin;
    }
  }
  step(dt,input,groundAt){
    if(this.crashed||this.broken||this.finished)return;
    this.setInput(input);this.time+=dt;this._qvV();
    this.frontWheelBad=false;
    const subTick=655;
    for(let sub=0;sub<2;sub++){
      this.contactBody=-1;
      this._advance(subTick);
      let collision=this._collide(this.previous,groundAt),passes=0;
      while((collision===0||collision===1)&&passes++<4&&!this.crashed){
        this._resolve(this.previous);
        collision=this._collide(this.previous,groundAt);
      }
      this.index=this.previous;this.previous=this.index===0?1:0;
    }
    this.snapshot();
    const left=this._state(1,this.backup),right=this._state(2,this.backup);
    const wheelDx=I(left.x-right.x),wheelDy=I(left.y-right.y);
    const wheelDistance=I(mul(wheelDx,wheelDx)+mul(wheelDy,wheelDy));
    if(wheelDistance<0xf0000||wheelDistance>0x460000)this.broken=true;
    this.speed=(left.ex+right.ex)*4/65535;
    return {x:this.center.x,y:this.center.y,angle:this.angle,speed:this.speed,crashed:this.crashed,broken:this.broken};
  }
  stepAdaptive(dt,input,groundAt){
    if(this.crashed||this.broken||this.finished)return;
    this.setInput(input);this.time+=dt;this._qvV();this.frontWheelBad=false;
    let start=0,end=1310,iterations=0;
    while(start<1310&&iterations++<20&&!this.crashed){
      this.contactBody=-1;
      this._advance(end-start);
      let collision=this._collide(this.previous,groundAt);
      if(this.crashed)break;
      if(collision===0){
        end=(start+end)>>1;
        if(end-start<65){this.crashed=true;break;}
        continue;
      }
      if(collision===1){
        let passes=0;
        while(collision===1&&passes++<8&&!this.crashed){
          this._resolve(this.previous);
          collision=this._collide(this.previous,groundAt);
        }
        if(collision===0||collision===1){this.crashed=true;break;}
      }
      start=end;end=1310;
      this.index=this.previous;this.previous=this.index===0?1:0;
    }
    if(start<1310&&!this.crashed)this.crashed=true;
    this.snapshot();
    const left=this._state(1,this.backup),right=this._state(2,this.backup);
    const wheelDx=I(left.x-right.x),wheelDy=I(left.y-right.y);
    const wheelDistance=I(mul(wheelDx,wheelDx)+mul(wheelDy,wheelDy));
    if(wheelDistance<0xf0000||wheelDistance>0x460000)this.broken=true;
    this.speed=(left.ex+right.ex)*4/65535;
    return {x:this.center.x,y:this.center.y,angle:this.angle,speed:this.speed,crashed:this.crashed,broken:this.broken};
  }

}
