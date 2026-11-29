// BagyoReady demo video: serves the app, drives a scripted 6-scene
// walkthrough in Chromium with video recording. Scene lengths match the
// narration segments in demo/segN.mp3 plus a small buffer (~81s total).
// Run: node tools/record-demo.mjs  (prints the recorded video path)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { chromium } from "playwright";

const appDir = "/home/hatch/workspace/launchpad-hacks";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0].split("#")[0] || "/";
  const file = join(appDir, path === "/" ? "index.html" : decodeURIComponent(path));
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: "/home/hatch/workspace/launchpad-hacks/demo", size: { width: 1280, height: 720 } },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });

// Scene 1 — intro + sample + build (15s)
await sleep(1500);
await page.click("#sampleBtn");
await sleep(1500);
await page.click("#buildBtn");
await sleep(2000);
await page.evaluate(() => window.scrollTo(0, 0));
await sleep(10000);

// Scene 2 — AI understanding: summary + notes (15s)
await page.evaluate(() => document.querySelector("#summaryCard")?.scrollIntoView({ block: "start" }));
await sleep(15000);

// Scene 3 — quantities (11s)
await page.evaluate(() => document.querySelector("#quantOut")?.scrollIntoView({ block: "center" }));
await sleep(11000);

// Scene 4 — checklist: check items, readiness climbs (16s)
await page.evaluate(() => document.querySelector("#checklistOut")?.scrollIntoView({ block: "start" }));
await sleep(1500);
await page.locator(".check-item input").nth(0).check();
await sleep(1200);
await page.locator(".check-item input").nth(1).check();
await sleep(1200);
await page.locator(".check-item input").nth(2).check();
await sleep(1500);
await page.evaluate(() => document.querySelector("#summaryCard")?.scrollIntoView({ block: "start" }));
await sleep(4000);
await page.evaluate(() => document.querySelector("#checklistOut")?.scrollIntoView({ block: "start" }));
await sleep(6600);

// Scene 5 — timeline + emergency card (11s)
await page.evaluate(() => document.querySelector("#timelineOut")?.scrollIntoView({ block: "start" }));
await sleep(4000);
await page.evaluate(() => document.querySelector("#emergencyCard")?.scrollIntoView({ block: "start" }));
await sleep(7000);

// Scene 6 — close on the hero (13s)
await page.evaluate(() => window.scrollTo(0, 0));
await sleep(13000);

const videoPath = await page.video().path();
await ctx.close();
await browser.close();
server.close();
console.log("VIDEO:", videoPath);
console.log("errors:", errors.length ? errors.join(" | ") : "none");
