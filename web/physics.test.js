import test from "node:test";
import assert from "node:assert/strict";
import { MotorcyclePhysics } from "./physics.js";

const flat = (x,y,r,k,vx,vy) =>
  ((y / 2 - 0x10000) < 0 && vy < 0)
    ? { type: 0, nx: 0, ny: 65536 }
    : { type: 2, nx: 0, ny: 0 };

test("original body topology remains finite on flat ground", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  assert.equal(bike.bodies.length, 6);
  assert.ok(bike.bodies.every(body => body.nodes.length === 6));
  for (let i = 0; i < 240; i++) {
    bike.step(1 / 60, {}, flat);
    const w = Math.hypot(
      bike.nodes[1].x - bike.nodes[2].x,
      bike.nodes[1].y - bike.nodes[2].y
    );
    assert.ok(w < 100, `wheelbase exploded at tick ${i + 1}: ${w}`);
  }
  for (const p of bike.nodes) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }
});

test("throttle produces forward movement", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  const initialX = bike.center.x;
  for (let i = 0; i < 120; i++) bike.step(1 / 60, { gas: true }, flat);
  assert.ok(bike.center.x > initialX, JSON.stringify({initialX,center:bike.center}));
  assert.ok(Number.isFinite(bike.angle));
});
