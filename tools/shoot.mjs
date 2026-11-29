// BagyoReady screenshots: serves the app, drives it through four states,
// saves JPEG shots into screenshots/. Run: node tools/shoot.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { chromium } from "playwright";

const appDir = "/home/hatch/workspace/launchpad-hacks";
const outDir = "/home/hatch/workspace/launchpad-hacks/screenshots";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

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
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });

// 1. Hero + input (sample filled)
await page.click("#sampleBtn");
await page.waitForTimeout(400);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: join(outDir, "1-hero.jpg"), type: "jpeg", quality: 85 });
console.log("1-hero.jpg");

// 2. Plan summary + quantities
await page.evaluate(() => document.querySelector("#summaryCard")?.scrollIntoView({ block: "start" }));
await page.waitForTimeout(400);
await page.screenshot({ path: join(outDir, "2-plan.jpg"), type: "jpeg", quality: 85 });
console.log("2-plan.jpg");

// 3. Checklist (some items checked to show progress)
await page.locator(".check-item input").nth(0).check();
await page.locator(".check-item input").nth(1).check();
await page.locator(".check-item input").nth(2).check();
await page.evaluate(() => document.querySelector("#checklistOut")?.scrollIntoView({ block: "start" }));
await page.waitForTimeout(400);
await page.screenshot({ path: join(outDir, "3-checklist.jpg"), type: "jpeg", quality: 85 });
console.log("3-checklist.jpg");

// 4. Timeline + emergency card
await page.evaluate(() => document.querySelector("#emergencyCard")?.scrollIntoView({ block: "start" }));
await page.waitForTimeout(400);
await page.screenshot({ path: join(outDir, "4-emergency-card.jpg"), type: "jpeg", quality: 85 });
console.log("4-emergency-card.jpg");

// 5. Cover image for Devpost (1200x400 hero crop)
await page.setViewportSize({ width: 1200, height: 400 });
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await page.screenshot({ path: join(outDir, "cover-1200x400.jpg"), type: "jpeg", quality: 85 });
console.log("cover-1200x400.jpg");

console.log("errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();
server.close();
console.log("done");
