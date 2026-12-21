import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PLAYER_NAME, MAX_TIME_CENTISECONDS, normalizePlayerName, insertHighScore, formatCentiseconds, migrateLegacyRecords } from "./records.js";

test("original three-character player names are normalized",()=>{
  assert.equal(normalizePlayerName("ab"),DEFAULT_PLAYER_NAME);
  assert.equal(normalizePlayerName("abcd"),"ABC");
  assert.equal(normalizePlayerName("xyZ"),"XYZ");
});

test("high scores retain the three fastest times in order",()=>{
  let scores=[];
  scores=insertHighScore(scores,"abc",1200);
  scores=insertHighScore(scores,"def",900);
  scores=insertHighScore(scores,"ghi",1100);
  scores=insertHighScore(scores,"jkl",800);
  assert.deepEqual(scores,[{name:"JKL",time:800},{name:"DEF",time:900},{name:"GHI",time:1100}]);
});

test("equal times keep insertion order and can occupy a later podium place",()=>{
  const old=[{name:"AAA",time:1000},{name:"BBB",time:1200}];
  assert.deepEqual(insertHighScore(old,"CCC",1000),[{name:"AAA",time:1000},{name:"CCC",time:1000},{name:"BBB",time:1200}]);
});

test("times are capped to the original maximum",()=>{
  assert.equal(insertHighScore([],"AAA",MAX_TIME_CENTISECONDS+10)[0].time,MAX_TIME_CENTISECONDS);
});

test("centisecond formatting matches the Android score display",()=>{
  assert.equal(formatCentiseconds(0),"00:00.00");
  assert.equal(formatCentiseconds(12345),"02:03.45");
});

test("legacy best-time records migrate to per-track and per-league AAA entries",()=>{
  assert.deepEqual(migrateLegacyRecords({
    "original:0:2:1": 12.34,
    "custom:my-pack:1:4:3": 25.67,
    invalid: "not-a-time"
  }),{
    "original:0:2":{"1":[{name:"AAA",time:1234}]},
    "custom:my-pack:1:4":{"3":[{name:"AAA",time:2567}]}
  });
});
