import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const manifestUrl = new URL("./manifest.webmanifest", import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, "utf8"));
const worker = readFileSync(new URL("../service-worker.js", import.meta.url), "utf8");

test("PWA manifest declares a standalone installable app", () => {
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "portrait");
  assert.ok(manifest.icons.length > 0);
  assert.ok(existsSync(new URL(manifest.icons[0].src, manifestUrl)));
});

test("every service-worker precache entry exists in the repository", () => {
  const match = worker.match(/const CORE = \[([\s\S]*?)\];/);
  assert.ok(match, "service worker CORE cache list exists");
  const entries = JSON.parse("[" + match[1] + "]");
  for (const path of entries) {
    assert.ok(existsSync(new URL(path, new URL("../service-worker.js", import.meta.url))), `missing precache asset: ${path}`);
  }
});
