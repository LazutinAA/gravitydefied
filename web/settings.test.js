import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings.js";

test("original graphics defaults are enabled",()=>{
  assert.deepEqual(normalizeSettings(),DEFAULT_SETTINGS);
});
test("saved settings override only explicitly disabled options",()=>{
  assert.deepEqual(normalizeSettings({perspective:false,driverSprite:false}),{
    perspective:false,shadows:true,driverSprite:false,bikeSprite:true,lookAhead:true,vibrate:true
  });
});
