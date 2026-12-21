import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MotorcyclePhysics, createTrackCollisionQuery } from "./physics.js";

const fixtures=readFileSync(new URL("../reference/fixtures/physics-no-contact-60.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
const noTrack=()=>({type:2,nx:0,ny:0});

for(const fixture of fixtures){
  test("Java Physics reference: league "+fixture.league+" throttle/lean/brake state",()=>{
    const bike=new MotorcyclePhysics(0x200000,0x310000,{league:fixture.league});
    let completed=0;
    for(let i=0;i<fixture.ticks;i++){
      const phase=Math.floor(fixture.ticks/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,noTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,false,"unexpected head collision");
    assert.equal(bike.broken,false,"unexpected broken frame");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const flatFixture=readFileSync(new URL("../reference/fixtures/physics-flat-60.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
const flatPoints=[[0x80000,0x140000],[0x100000,0x140000],[0x180000,0x140000],[0x200000,0x140000],[0x280000,0x140000],[0x300000,0x140000]];
const flatTrack=createTrackCollisionQuery(flatPoints);
for(const fixture of flatFixture){
  test("Java Physics + Loader collision reference: league "+fixture.league+" flat-track response",()=>{
    const bike=new MotorcyclePhysics(0x200000,0x300000,{league:fixture.league});
    let completed=0;
    for(let i=0;i<fixture.ticks;i++){
      const phase=Math.floor(fixture.ticks/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,flatTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,false,"unexpected head collision");
    assert.equal(bike.broken,false,"unexpected broken frame");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const slopeFixture=readFileSync(new URL("../reference/fixtures/physics-slope-60.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
const slopePoints=[[0x80000,0x150000],[0x100000,0x148000],[0x180000,0x140000],[0x200000,0x138000],[0x280000,0x130000],[0x300000,0x128000]];
const slopeTrack=createTrackCollisionQuery(slopePoints);
for(const fixture of slopeFixture){
  test("Java Physics + Loader collision reference: league "+fixture.league+" sloped-track response",()=>{
    const bike=new MotorcyclePhysics(0x200000,0x300000,{league:fixture.league});
    let completed=0;
    for(let i=0;i<fixture.ticks;i++){
      const phase=Math.floor(fixture.ticks/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,slopeTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,false,"unexpected head collision");
    assert.equal(bike.broken,false,"unexpected broken frame");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const curveFixture=readFileSync(new URL("../reference/fixtures/physics-curve-60.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
const curvePoints=[[0x80000,0x150000],[0x100000,0x148000],[0x180000,0x138000],[0x200000,0x130000],[0x280000,0x138000],[0x300000,0x148000]];
const curveTrack=createTrackCollisionQuery(curvePoints);
for(const fixture of curveFixture){
  test("Java Physics + Loader collision reference: league "+fixture.league+" curved-track response",()=>{
    const bike=new MotorcyclePhysics(0x200000,0x300000,{league:fixture.league});
    let completed=0;
    for(let i=0;i<fixture.ticks;i++){
      const phase=Math.floor(fixture.ticks/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,curveTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,false,"unexpected head collision");
    assert.equal(bike.broken,false,"unexpected broken frame");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const originalTrackLines=readFileSync(new URL("../reference/fixtures/original-track-0.csv",import.meta.url),"utf8").trim().split("\n");
const [originalStartX,originalStartY,originalFinishX]=originalTrackLines[0].split(",").map(Number);
const originalPoints=originalTrackLines.slice(1).map(line=>line.split(",").map(Number));
const originalTrack=createTrackCollisionQuery(originalPoints);
const originalFixture=readFileSync(new URL("../reference/fixtures/physics-original-track-0-60.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
for(const fixture of originalFixture){
  test("Java Physics + Loader reference: original MRG track 0, league "+fixture.league,()=>{
    const bike=new MotorcyclePhysics(originalStartX*2,originalStartY*2,{league:fixture.league});
    let completed=0;
    for(let i=0;i<fixture.ticks;i++){
      const phase=Math.floor(fixture.ticks/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,originalTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,false,"unexpected head collision");
    assert.equal(bike.broken,false,"unexpected broken frame");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const originalFixture120=readFileSync(new URL("../reference/fixtures/physics-original-track-0-120.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
for(const fixture of originalFixture120){
  test("Java Physics + Loader reference: original MRG track 0, league "+fixture.league+", 120 ticks",()=>{
    const bike=new MotorcyclePhysics(originalStartX*2,originalStartY*2,{league:fixture.league});
    let completed=0;
    for(let i=0;i<fixture.ticks;i++){
      const phase=Math.floor(fixture.ticks/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,originalTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,false,"unexpected head collision");
    assert.equal(bike.broken,false,"unexpected broken frame");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const originalFixture240=readFileSync(new URL("../reference/fixtures/physics-original-track-0-240.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
for(const fixture of originalFixture240){
  test("Java Physics + Loader reference: original MRG track 0, league "+fixture.league+", long run",()=>{
    const bike=new MotorcyclePhysics(originalStartX*2,originalStartY*2,{league:fixture.league});
    let completed=0;
    for(let i=0;i<240;i++){
      const phase=Math.floor(240/3);
      const input=i<phase?{gas:true}:i<phase*2?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,originalTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,fixture.result===5,"head collision result");
    assert.equal(bike.broken,fixture.result===3,"broken-frame result");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const originalFixtureGas80=readFileSync(new URL("../reference/fixtures/physics-original-track-0-gas80-120.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
for(const fixture of originalFixtureGas80){
  test("Java Physics + Loader reference: original MRG track 0, league "+fixture.league+", long throttle phase",()=>{
    const bike=new MotorcyclePhysics(originalStartX*2,originalStartY*2,{league:fixture.league});
    for(let i=0;i<120;i++){
      const input=i<80?{gas:true}:{right:true};
      bike.stepAdaptive(1/50,input,originalTrack);
    }
    assert.equal(bike.crashed,false);
    assert.equal(bike.broken,false);
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}

const originalFixtureGas80_200=readFileSync(new URL("../reference/fixtures/physics-original-track-0-gas80-200.jsonl",import.meta.url),"utf8")
  .trim().split("\n").map(line=>JSON.parse(line));
for(const fixture of originalFixtureGas80_200){
  test("Java Physics + Loader reference: original MRG track 0, league "+fixture.league+", 200-tick checkpoint",()=>{
    const bike=new MotorcyclePhysics(originalStartX*2,originalStartY*2,{league:fixture.league});
    let completed=0;
    for(let i=0;i<200;i++){
      const input=i<80?{gas:true}:i<160?{right:true}:{brake:true,left:true};
      bike.stepAdaptive(1/50,input,originalTrack);
      completed++;
      if(bike.crashed||bike.broken)break;
    }
    assert.equal(completed,fixture.ticks,"reference tick count");
    assert.equal(bike.crashed,fixture.result===5,"head collision result");
    assert.equal(bike.broken,fixture.result===3,"broken-frame result");
    for(let i=0;i<6;i++){
      const actual=bike.nodes[i],expected=fixture.nodes[i];
      assert.equal(actual.rawX,expected.x,"node "+i+" x");
      assert.equal(actual.rawY,expected.y,"node "+i+" y");
      assert.equal(actual.vx,expected.vx,"node "+i+" vx");
      assert.equal(actual.vy,expected.vy,"node "+i+" vy");
      assert.equal(actual.angleFixed,expected.angle,"node "+i+" angle");
      assert.equal(actual.spin,expected.spin,"node "+i+" spin");
    }
  });
}
