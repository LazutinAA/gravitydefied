import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MotorcyclePhysics, createTrackCollisionQuery } from "./physics.js";
import { parseMrgHeader, parseMrgTrack } from "./levels.js";

const noTrack = () => ({ type: 2, nx: 0, ny: 0 });

test("original body topology remains finite with fixed-point integration", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  assert.equal(bike.bodies.length, 6);
  assert.ok(bike.bodies.every(body => body.nodes.length === 6));
  for (let i = 0; i < 240; i++) {
    bike.stepAdaptive(1 / 60, {}, noTrack);
    const wheelbase = Math.hypot(
      bike.nodes[1].x - bike.nodes[2].x,
      bike.nodes[1].y - bike.nodes[2].y
    );
    assert.ok(wheelbase < 100, `wheelbase exploded at tick ${i + 1}: ${wheelbase}`);
  }
  for (const p of bike.nodes) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
});

test("throttle drives rear-wheel angular velocity", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  for (let i = 0; i < 120; i++) bike.stepAdaptive(1 / 60, { gas: true }, noTrack);
  assert.notEqual(bike.bodies[2].nodes[5].spin, 0);
  assert.ok(Number.isFinite(bike.angle));
});

test("brake clears motor torque", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  for (let i = 0; i < 20; i++) bike.stepAdaptive(1 / 60, { gas: true }, noTrack);
  bike.stepAdaptive(1 / 60, { brake: true }, noTrack);
  assert.equal(bike.cI, 0);
});

const fp = (a,b) => Number((BigInt(a|0)*BigInt(b|0))>>16n)|0;
function flatGround(x,rawY,radius,kind,vx,vy){
  const y=(rawY>>1)-0x10000;
  const r=[0x1c000,0x10000,0x8000][kind]||0x10000;
  const outer=fp((r+19660)>>1,(r+19660)>>1);
  const inner=fp((r-19660)>>1,(r-19660)>>1);
  const distance=fp(y,y);
  if(distance<inner&&vy<0)return {type:0,nx:0,ny:65536};
  if(distance<outer&&vy<0)return {type:1,nx:0,ny:65536};
  return {type:2,nx:0,ny:0};
}

test("terrain contacts keep the fixed-point state finite", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  for (let i = 0; i < 600 && !bike.crashed && !bike.broken; i++) {
    bike.stepAdaptive(1 / 60, {}, flatGround);
    for (const body of bike.bodies) {
      const n = body.nodes[5];
      assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
      assert.ok(Number.isFinite(n.ex) && Number.isFinite(n.dy));
    }
  }
});

test("all 30 original tracks accept fixed-point collision simulation", () => {
  const raw=readFileSync(new URL("../assets/levels.mrg",import.meta.url));
  const buffer=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
  const {groups}=parseMrgHeader(buffer);
  let count=0;
  for(let g=0;g<groups.length;g++)for(const meta of groups[g]){
    const track=parseMrgTrack(buffer,meta.pointer);
    const bike=new MotorcyclePhysics(track.startX*2|0,track.startY*2|0,{league:g});
    const collision=createTrackCollisionQuery(track.points);
    for(let frame=0;frame<120&&!bike.crashed&&!bike.broken;frame++){
      const input=frame<40?{gas:true}:frame<80?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,collision);
      for(const body of bike.bodies){
        const n=body.nodes[5];
        assert.ok(Number.isFinite(n.x)&&Number.isFinite(n.y),meta.name);
      }
    }
    count++;
  }
  assert.equal(count,30);
});

test("rear-wheel torque transfers into forward motion on flat ground", () => {
  const bike=new MotorcyclePhysics(0,0x300000);
  const initial=bike.center.x;
  for(let i=0;i<180&&!bike.crashed&&!bike.broken;i++)bike.stepAdaptive(1/60,{gas:true},flatGround);
  assert.ok(bike.center.x>initial,JSON.stringify({initial,current:bike.center,crashed:bike.crashed}));
});

test("all four original physics leagues initialize independently", () => {
  for (let league = 0; league < 4; league++) {
    const bike = new MotorcyclePhysics(0, 0x300000, { league });
    assert.equal(bike.league, league);
    for (let i = 0; i < 60 && !bike.crashed && !bike.broken; i++) {
      bike.stepAdaptive(1 / 50, { gas: i < 20, right: i >= 20 && i < 40, brake: i >= 40 }, noTrack);
    }
    for (const body of bike.bodies) {
      const n = body.nodes[5];
      assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
    }
  }
});

test("suspension and chassis coefficients match original Physics.setLeague", () => {
  const expected = [
    { PI:0x110000, QI:0x3200000, charI:0x320000, abI:327, WI:0, AI:32768, longI:0x50000, qI:0x12c0000, aeI:19660, damping:6553 },
    { PI:0x110000, QI:0x3e80000, charI:0x320000, abI:6553, WI:26214, AI:26214, longI:0x50000, qI:0x12c0000, aeI:32768, damping:6553 },
    { PI:0x140000, QI:0x47e0000, charI:0x350000, abI:6553, WI:26214, AI:39321, longI:0x50000, qI:0x14a0000, aeI:32768, damping:6553 },
    { PI:0x160000, QI:0x4b00000, charI:0x360000, abI:6553, WI:26214, AI:0x10000, longI:0x140000, qI:0x14a0000, aeI:32768, damping:6553 }
  ];
  for (let league=0; league<4; league++) {
    const bike=new MotorcyclePhysics(0,0x300000,{league});
    for (const [key,value] of Object.entries(expected[league])) assert.equal(bike[key],value,league+":"+key);
    const q=expected[league].qI;
    const lengths=[q,q,q,q,q,fp(q,6553),fp(q,6553),fp(q,0x11999),fp(q,0x11999),fp(q,0x11999)];
    const damping=[0x40000,0x40000,0x40000,0x40000,0x40000,fp(0x40000,45875),0x40000,0x40000,0x40000,0x40000];
    const rest=[0x38000,0x38000,0x39b05,0x39b05,0x40000,0x35aa6,0x35aa6,0x2d413,0x2d413,0x50000];
    for(let i=0;i<10;i++){
      assert.equal(bike.anchors[i][0],lengths[i],league+":anchor length "+i);
      assert.equal(bike.anchors[i][1],rest[i],league+":anchor rest "+i);
      assert.equal(bike.anchors[i][2],damping[i],league+":anchor damping "+i);
    }
  }
});

test("adaptive solver remains finite in flight and on flat terrain", () => {
  for (const collision of [noTrack, flatGround]) {
    const bike=new MotorcyclePhysics(0,0x300000);
    for(let i=0;i<240&&!bike.crashed&&!bike.broken;i++){
      bike.stepAdaptive(1/50,{gas:i<80,right:i>=80&&i<140,brake:i>=180},collision);
      for(const body of bike.bodies){
        const n=body.nodes[5];
        assert.ok(Number.isFinite(n.x)&&Number.isFinite(n.y));
      }
    }
  }
});

test("adaptive collision solver advances the exact 1310 fixed-point tick", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  const initial = bike.time;
  bike.stepAdaptive(1/50, {}, noTrack);
  assert.equal(bike.time, initial + 1/50);
  assert.ok(Number.isFinite(bike.center.x) && Number.isFinite(bike.center.y));
});

test("collision projection handles zero-length source segments like Loader",()=>{
  const query=createTrackCollisionQuery([[0,0],[0,0],[0x10000,0]]);
  const result=query(0x20000,0x20000,0x1c000,0,0,-0x10000);
  assert.equal(result.type,0);
  assert.equal(result.ny,66642);
});

test("six original body elements initialize at Java Physics coordinates and masses",()=>{
  const sx=0x200000,sy=0x310000,bike=new MotorcyclePhysics(sx,sy,{league:1});
  const offsets=[[0,0],[0x38000,0],[-0x38000,0],[0x20000,0x30000],[-0x20000,0x30000],[0,0x50000]];
  const diameters=[0x58000,0x18000,0x58000,0x38000,0x38000,0x48000];
  const radii=[0x10000,0x1c000,0x1c000,0x10000,0x10000,0x8000];
  for(let i=0;i<6;i++){
    const n=bike.bodies[i].nodes[0];
    assert.equal(n.x,sx+offsets[i][0],"body "+i+" x");
    assert.equal(n.y,sy+offsets[i][1],"body "+i+" y");
    assert.equal(bike.bodies[i].radius,radii[i],"body "+i+" radius");
    const base=Math.floor((0x1000000000000/diameters[i])/65536)|0;
    assert.equal(bike.bodies[i].invMass,fp(base,0x140000),"body "+i+" inverse mass");
    assert.equal(bike.bodies[i].nodes[5].x,n.x);
    assert.equal(bike.bodies[i].nodes[5].y,n.y);
  }
});

test("Loader collision query distinguishes hard, near and clear terrain contacts",()=>{
  const query=createTrackCollisionQuery([[0,0],[0x100000,0]]);
  const hard=query(0x100000,0x20000,0x1c000,0,0,-0x10000);
  const near=query(0x100000,0x3c000,0x1c000,0,0,-0x10000);
  const clear=query(0x100000,0x60000,0x1c000,0,0,-0x10000);
  assert.equal(hard.type,0);
  assert.equal(near.type,1);
  assert.equal(clear.type,2);
  assert.ok(hard.ny>0&&near.ny>0);
});

test("collision query scans all nearby segments instead of only four neighbors",()=>{
  const points=Array.from({length:257},(_,i)=>[i*0x1000,0x50000]);
  points[240]=[240*0x1000,0];points[241]=[241*0x1000,0];
  const query=createTrackCollisionQuery(points);
  const result=query(0x200000,0x20000,0x1c000,0,0,-0x10000);
  assert.notEqual(result.type,2);
});

test("near-contact collision normals are summed exactly like Loader",()=>{
  const query=createTrackCollisionQuery([[0,0],[0x100000,0],[0x200000,0]]);
  const result=query(0x200000,0x3c000,0x1c000,0,0,-0x10000);
  assert.equal(result.type,1);
  assert.equal(result.ny,133284);
});
