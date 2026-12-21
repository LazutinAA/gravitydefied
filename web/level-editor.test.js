import test from "node:test";
import assert from "node:assert/strict";
import { normalizeLevel, screenToWorld } from "./level-editor.js";

test("editor maps screen pixels into the original 8192-unit track coordinate space",()=>{
  assert.deepEqual(screenToWorld(80,360),[655360,1310720]);
  assert.deepEqual(screenToWorld(920,350),[7536640,1392640]);
});

test("editor start and finish markers match original Loader index semantics",()=>{
  const level=normalizeLevel({
    name:"Холмы",
    points:[[0,8192],[8192,16384],[16384,8192],[24576,0]],
    startIndex:2,
    finishIndex:3
  });
  assert.equal(level.schemaVersion,2);
  assert.equal(level.startX,0);
  assert.equal(level.startY,147456);
  assert.equal(level.finishX,16384);
  assert.equal(level.finishY,0);
  assert.equal(level.points[level.startIndex][0],16384);
  assert.equal(level.points[level.finishIndex][0],24576);
});

test("editor defaults to a valid start gate and finish gate",()=>{
  const level=normalizeLevel({points:[[100,200],[300,400],[500,600]]});
  assert.equal(level.startIndex,1);
  assert.equal(level.finishIndex,2);
  assert.equal(level.startX,99);
  assert.equal(level.startY,131272);
  assert.equal(level.finishX,300);
  assert.equal(level.finishY,600);
});

test("editor requires at least three ordered int32 points",()=>{
  assert.throws(()=>normalizeLevel({points:[[0,0],[10,1]]}),/минимум три точки/);
  assert.throws(()=>normalizeLevel({points:[[0,0],[10,1],[9,2]]}),/слева направо/);
  assert.throws(()=>normalizeLevel({points:[[0,0],[10,1],[0x80000000,2]]}),/диапазона/);
});
