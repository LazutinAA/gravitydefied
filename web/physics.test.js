import test from "node:test";
import assert from "node:assert/strict";
import { MotorcyclePhysics } from "./physics.js";

const flat = () => ({ type: 2, nx: 0, ny: 0 });

test("six-node bike remains finite while settling onto flat ground", () => {
  const bike = new MotorcyclePhysics(0, 55);
  for (let i = 0; i < 240; i++) bike.step(1 / 60, {}, flat);
  assert.equal(bike.nodes.length, 6);
  for (const p of bike.nodes) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }
  const wheelbase = Math.hypot(bike.nodes[1].x-bike.nodes[2].x,bike.nodes[1].y-bike.nodes[2].y);
  assert.ok(wheelbase > 20 && wheelbase < 100);
});

test("throttle produces forward motion", () => {
  const bike = new MotorcyclePhysics(0, 55);
  for (let i = 0; i < 120; i++) bike.step(1 / 60, { gas: true }, flat);
  assert.ok(bike.center.x > 0, JSON.stringify({center:bike.center,wheels:bike.nodes.slice(1,3)}));
  assert.ok(Number.isFinite(bike.angle));
});
