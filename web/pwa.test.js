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

test("browser module imports are all present in the offline precache",()=>{
  const game=readFileSync(new URL("./game.js",import.meta.url),"utf8");
  const match=worker.match(/const CORE = \[([\s\S]*?)\];/);
  const entries=JSON.parse("["+match[1]+"]");
  const imports=[...game.matchAll(/from "\.\/([^"]+)"/g)].map(m=>"./web/"+m[1]);
  assert.match(game,/import \{\s*normalizeSettings\s*\} from "\.\/settings\.js"/);\n  assert.match(game,/import \{\s*normalizeSelection\s*\} from "\.\/selection\.js"/);
  for(const path of imports)assert.ok(entries.includes(path),`missing imported module from precache: ${path}`);
  assert.equal(new Set(entries).size,entries.length,"precache entries must be unique");
});

test("every game DOM selector has a matching element in the browser page",()=>{
  const game=readFileSync(new URL("./game.js",import.meta.url),"utf8");
  const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
  const ids=new Set([...html.matchAll(/\\bid="([^"]+)"/g)].map(m=>m[1]));
  const selectors=[...game.matchAll(/querySelector\\("#([^"]+)"\\)/g)].map(m=>m[1]);
  for(const id of selectors)assert.ok(ids.has(id),`missing game DOM element: #${id}`);
});
