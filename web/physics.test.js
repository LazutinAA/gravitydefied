import test from "node:test";
import assert from "node:assert/strict";
import { MotorcyclePhysics } from "./physics.js";

const flat = () => ({ y: 0, slope: 0 });

test("six-node bike remains finite while settling onto flat ground", () => {
  const bike = new MotorcyclePhysics(0, 55);
  for (let i = 0; i < 240; i++) bike.step(1 / 60, {}, flat);
  assert.equal(bike.nodes.length, 6);
  for (const p of bike.nodes) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }
  assert.ok(bike.nodes[1].y >= 8);
  assert.ok(bike.nodes[2].y >= 8);
});

test("throttle produces forward motion", () => {
  const bike = new MotorcyclePhysics(0, 55);
  for (let i = 0; i < 120; i++) bike.step(1 / 60, { gas: true }, flat);
  assert.ok(bike.center.x > 0);
  assert.ok(Number.isFinite(bike.angle));
});
