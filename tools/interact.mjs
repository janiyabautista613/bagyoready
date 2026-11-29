// BagyoReady browser E2E test: serves the app, drives it in Chromium,
// asserts real behavior end to end. Run: node tools/interact.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { chromium } from "playwright";

const appDir = "/home/hatch/workspace/launchpad-hacks";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
const check = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${extra}`); }
};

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
check("app loads, __shotReady set", true);
check("results hidden before build", await page.isHidden("#results"));

// --- Sample household flow ---
await page.click("#sampleBtn");
await sleep(600);
check("sample fills textarea", (await page.inputValue("#householdText")).includes("lola"));
check("sample fills controls: adults=2", (await page.inputValue("#adults")) === "2");
check("sample fills controls: children=2", (await page.inputValue("#children")) === "2");
check("sample fills controls: seniors=1", (await page.inputValue("#seniors")) === "1");
check("sample fills controls: house=wood", (await page.inputValue("#houseType")) === "wood");
check("sample fills controls: flood checked", await page.isChecked("#flood"));
check("results visible after sample", await page.isVisible("#results"));
check("summary lists 5-person household", (await page.textContent("#householdSummary")).includes("2 adults"));
check("risk badge Severe for wood+flood+cat3", (await page.textContent("#riskBadge")).includes("Severe"));
check("notes mention diabetes", (await page.textContent("#notesOut")).includes("diabetes"));
check("readiness starts at 0%", (await page.textContent("#readinessPct")).trim() === "0%");
check("water quantity 45 L (5 people x 3L x 3d)", (await page.textContent("#quantOut")).includes("45 L"));
check("checklist has 30+ items", (await page.locator(".check-item").count()) >= 30);
check("timeline has 5 phases", (await page.locator(".phase").count()) === 5);
check("hotlines include 911", (await page.textContent("#hotlinesOut")).includes("911"));
check("hotlines include 143", (await page.textContent("#hotlinesOut")).includes("143"));
check("emergency card rendered", (await page.textContent("#cardOut")).includes("Meeting point"));

// --- Checking items updates readiness for real ---
await page.locator(".check-item input").first().check();
await sleep(300);
const pct1 = await page.textContent("#readinessPct");
check("checking 1 item raises readiness above 0%", pct1.trim() !== "0%", pct1);
await page.click("#checkAllBtn");
await sleep(300);
check("check-all reaches 100%", (await page.textContent("#readinessPct")).trim() === "100%");
check("label becomes Storm-ready", (await page.textContent("#readinessLabel")).includes("Storm-ready"));
await page.click("#resetBtn");
await sleep(300);
check("reset returns to 0%", (await page.textContent("#readinessPct")).trim() === "0%");

// --- localStorage persistence ---
await page.locator(".check-item input").nth(2).check();
await sleep(200);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
await page.click("#sampleBtn");
await sleep(500);
check("checked item persists across reload", (await page.textContent("#readinessPct")).trim() !== "0%");
await page.click("#resetBtn");

// --- Custom free-text flow ---
await page.fill("#householdText", "Me and my wife, 1 baby, apartment in Manila.");
await page.click("#buildBtn");
await sleep(500);
check("custom text: adults=2", (await page.inputValue("#adults")) === "2");
check("custom text: babies=1", (await page.inputValue("#babies")) === "1");
check("custom text: house=apartment", (await page.inputValue("#houseType")) === "apartment");
check("custom text: diapers appear for baby", (await page.textContent("#checklistOut")).includes("Diapers"));
check("custom text: no Seniors section without seniors", !(await page.textContent("#checklistOut")).includes("Senior medicines"));

// --- Tagalog input ---
await page.fill("#householdText", "Tatlo kaming adults, isang bata at dalawang aso. Bahay namin ay concrete.");
await page.click("#buildBtn");
await sleep(500);
check("tagalog: adults=3", (await page.inputValue("#adults")) === "3");
check("tagalog: pets=2", (await page.inputValue("#pets")) === "2");

// --- Days change recomputes quantities ---
await page.selectOption("#days", "7");
await sleep(400);
check("7-day plan: water 84 L (4 people x 3L x 7d)", (await page.textContent("#quantOut")).includes("84 L"));

check("zero console/page errors", errors.length === 0, errors.join(" | "));

await browser.close();
server.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
