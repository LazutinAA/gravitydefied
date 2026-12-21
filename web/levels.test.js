import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parseMrgHeader, parseMrgTrack } from "./levels.js";
import { fpMul, fpDiv, fpSin, fpLength, FP_ONE } from "./fpmath.js";

function makeArchive() {
  const bytes = [];
  const i32 = n => { const b = Buffer.alloc(4); b.writeInt32BE(n); bytes.push(...b); };
  const i16 = n => { const b = Buffer.alloc(2); b.writeInt16BE(n); bytes.push(...b); };
  const u8 = n => bytes.push(n & 255);
  // Three level groups, one track in the first group.
  i32(1); i32(0); for (const c of Buffer.from("First_track\0")) u8(c);
  i32(0); i32(0);
  const pointer = bytes.length;
  // Patch the pointer field in the header.
  const p = Buffer.alloc(4); p.writeInt32BE(pointer); for (let j = 0; j < 4; j++) bytes[4 + j] = p[j];
  u8(0); i32(10); i32(20); i32(100); i32(20); i16(3);
  i32(0); i32(0); u8(5); u8(2); u8(0xff); i32(30); i32(40);
  return Uint8Array.from(bytes).buffer;
}

test("parses all three MRG header groups and names", () => {
  const header = parseMrgHeader(makeArchive());
  assert.equal(header.groups.length, 3);
  assert.equal(header.groups[0][0].name, "First track");
  assert.equal(header.groups[0][0].pointer, header.dataOffset);
});
test("parses delta and escape-coded track points", () => {
  const buffer = makeArchive();
  const { groups } = parseMrgHeader(buffer);
  const track = parseMrgTrack(buffer, groups[0][0].pointer);
  assert.deepEqual(track.points.map(p => p.map(v => v >> 13)), [[0,0],[5,2],[30,40]]);
  assert.equal(track.startX, 10);
  assert.equal(track.startIndex, 2);
  assert.equal(track.finishIndex, 1);
});
test("reads every original level from assets/levels.mrg", () => {
  const raw = readFileSync(new URL("../assets/levels.mrg", import.meta.url));
  const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const header = parseMrgHeader(buffer);
  assert.deepEqual(header.groups.map(g => g.length), [10, 10, 10]);
  for (const group of header.groups) for (const meta of group) {
    const track = parseMrgTrack(buffer, meta.pointer);
    assert.ok(track.points.length >= 2, meta.name);
    assert.ok(track.points.every(point => point.length === 2), meta.name);
    assert.ok(track.points.every((point, i, all) => i === 0 || all[i - 1][0] < point[0]), meta.name);
  }
});
test("fixed point arithmetic retains 16.16 scale", () => {
  assert.equal(fpMul(FP_ONE * 2, FP_ONE * 3), FP_ONE * 6);
  assert.equal(fpDiv(FP_ONE * 3, FP_ONE * 2), Math.round(FP_ONE * 1.5));
  assert.equal(fpSin(0), 0);
  assert.equal(fpLength(FP_ONE, FP_ONE), 92672);
  assert.equal(fpLength(-0x80000000, 0), -924844032);
});
