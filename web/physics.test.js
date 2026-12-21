import test from "node:test";
import assert from "node:assert/strict";
import { MotorcyclePhysics } from "./physics.js";

const noTrack = () => ({ type: 2, nx: 0, ny: 0 });

test("original body topology remains finite with fixed-point integration", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  assert.equal(bike.bodies.length, 6);
  assert.ok(bike.bodies.every(body => body.nodes.length === 6));
  for (let i = 0; i < 240; i++) {
    bike.step(1 / 60, {}, noTrack);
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
  for (let i = 0; i < 120; i++) bike.step(1 / 60, { gas: true }, noTrack);
  assert.notEqual(bike.bodies[2].nodes[5].spin, 0);
  assert.ok(Number.isFinite(bike.angle));
});

test("brake clears motor torque", () => {
  const bike = new MotorcyclePhysics(0, 0x300000);
  for (let i = 0; i < 20; i++) bike.step(1 / 60, { gas: true }, noTrack);
  bike.step(1 / 60, { brake: true }, noTrack);
  assert.equal(bike.cI, 0);
});
