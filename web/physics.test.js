import test from "node:test";
import assert from "node:assert/strict";
import { MotorcyclePhysics } from "./physics.js";

const flat = (x,y,r,k,vx,vy) => ((y/2-0x10000)<0 && vy<0) ? { type: 0, nx: 0, ny: 65536 } : { type: 2, nx: 0, ny: 0 };

test("six-node bike remains finite while settling onto flat ground", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  for (let i = 0; i < 240; i++) {\n    bike.step(1 / 60, {}, flat);\n    const w = Math.hypot(bike.nodes[1].x-bike.nodes[2].x,bike.nodes[1].y-bike.nodes[2].y);\n    assert.ok(w < 100, `wheelbase exploded at tick ${i+1}: ${w}`);\n  }
  assert.equal(bike.nodes.length, 6);
  for (const p of bike.nodes) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }
  const wheelbase = Math.hypot(bike.nodes[1].x-bike.nodes[2].x,bike.nodes[1].y-bike.nodes[2].y);
  assert.ok(wheelbase > 20 && wheelbase < 100, JSON.stringify({wheelbase,center:bike.center,wheels:bike.nodes.slice(1,3),crashed:bike.crashed}));
});

test("throttle produces forward motion", () => {
  const bike = new MotorcyclePhysics(0, 55);
  for (let i = 0; i < 120; i++) bike.step(1 / 60, { gas: true }, flat);
  assert.ok(bike.center.x > 0, JSON.stringify({center:bike.center,wheels:bike.nodes.slice(1,3)}));
  assert.ok(Number.isFinite(bike.angle));
});
