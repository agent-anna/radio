const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("social/index.html", "utf8");
const sw = fs.readFileSync("social/sw.js", "utf8");
const canonical = "https://agent-anna.github.io/home/social/";

assert.ok(html.includes(canonical), "Social Maker route must point to the canonical home application.");
assert.ok(html.includes('http-equiv="refresh"'), "A no-JavaScript redirect must be available.");
assert.ok(html.includes("location.replace(canonical)") || html.includes("location.replace(\"https://agent-anna.github.io/home/social/\")"), "A direct browser redirect must be available.");
assert.ok(html.includes("getRegistrations"), "The redirect must unregister the old duplicate app service worker.");
assert.ok(html.includes("strayd-stage1-shell-"), "The redirect must clear the old duplicate app cache.");
assert.ok(!html.includes("function buildFallbackPressRelease"), "The radio repository must not carry a second Social Maker implementation.");
assert.ok(!html.includes("Approved ownership wording"), "The retired duplicate must not retain obsolete press copy.");
assert.ok(sw.includes("self.registration.unregister()"), "The old service worker must unregister itself.");
assert.ok(sw.includes("caches.delete(key)"), "The old service worker must clear stale Social Maker caches.");
assert.ok(sw.includes("fetch(event.request)"), "The retired worker must not serve cached application pages.");

console.log("PASS: radio/social redirects to the canonical Social Maker and retires its duplicate cache.");
