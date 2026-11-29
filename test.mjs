// BagyoReady engine tests. Run: node test.mjs
import {
  parseHousehold, computeQuantities, buildChecklist, riskLevel,
  readiness, readinessLabel, buildTimeline, HOTLINES, TYPHOON_CATEGORIES,
  sampleHousehold,
} from "./src/engine.js";

let pass = 0, fail = 0;
const check = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${extra}`); }
};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// --- parseHousehold: sample household ---
const s = parseHousehold(sampleHousehold());
check("sample: adults=2", s.adults === 2, JSON.stringify(s));
check("sample: children=2", s.children === 2);
check("sample: seniors=1", s.seniors === 1);
check("sample: pets=1", s.pets === 1);
check("sample: diabetes detected", s.conditions.includes("diabetes"));
check("sample: house=wood", s.houseType === "wood");
check("sample: floodProne", s.floodProne === true);
check("sample: people=5", s.people === 5);

// --- parseHousehold: number words + Tagalog ---
const t = parseHousehold("Tatlo kaming adults, isang bata at dalawang aso. May asthma ang anak ko. Bahay namin ay concrete.");
check("tagalog: adults=3", t.adults === 3, JSON.stringify(t));
check("tagalog: children=1", t.children === 1);
check("tagalog: pets=2", t.pets === 2);
check("tagalog: asthma detected", t.conditions.includes("asthma"));
check("tagalog: house=concrete", t.houseType === "concrete");

// --- parseHousehold: babies, pregnancy, conditions ---
const b = parseHousehold("Just me, my wife and our baby. I am pregnant. My husband has hypertension and uses a wheelchair.");
check("family: adults=2 (me + wife)", b.adults === 2, JSON.stringify(b));
check("family: babies=1", b.babies === 1);
check("family: pregnant", b.pregnant === true);
check("family: hypertension", b.conditions.includes("hypertension"));
check("family: wheelchair", b.conditions.includes("wheelchair"));

// --- parseHousehold: empty / fallback ---
const e = parseHousehold("");
check("empty: defaults to 1 adult", e.adults === 1 && e.people === 1);
check("empty: note explains fallback", e.notes.some((n) => n.includes("assumed 1 adult")));

// --- parseHousehold: "me and my wife" ---
const m = parseHousehold("Me and my wife live in an apartment.");
check("couple: adults=2", m.adults === 2);
check("couple: house=apartment", m.houseType === "apartment");

// --- computeQuantities ---
const q = computeQuantities({ people: 4, babies: 1, pets: 1 }, 3);
const water = q.find((x) => x.label === "Drinking water");
check("quantities: water 36 L for 4 people x 3 days", water.qty === "36 L", water.qty);
const rice = q.find((x) => x.label === "Rice");
check("quantities: rice 4.2 kg", rice.qty === "4.2 kg", rice.qty);
const diapers = q.find((x) => x.label === "Diapers");
check("quantities: diapers 24 for 1 baby x 3 days", diapers.qty === "24", diapers.qty);
const petFood = q.find((x) => x.label === "Pet food");
check("quantities: pet food 0.9 kg", petFood.qty === "0.9 kg", petFood.qty);
const q0 = computeQuantities({ people: 2, babies: 0, pets: 0 }, 3);
check("quantities: no diapers without babies", !q0.some((x) => x.label === "Diapers"));
check("quantities: no pet food without pets", !q0.some((x) => x.label === "Pet food"));

// --- buildChecklist ---
const h = parseHousehold(sampleHousehold());
const list = buildChecklist(h, 3, 3);
const cats = list.map((c) => c.category);
check("checklist: has Water & Food", cats.includes("Water & Food"));
check("checklist: has Kids & Babies (babies/kids present)", cats.includes("Kids & Babies"));
check("checklist: has Seniors (senior present)", cats.includes("Seniors"));
check("checklist: has Pets (pet present)", cats.includes("Pets"));
check("checklist: diabetes item present", JSON.stringify(list).includes("Insulin"));
check("checklist: flood item present", JSON.stringify(list).includes("Sandbags"));
check("checklist: wood-house roof item present", JSON.stringify(list).includes("Roof tie-downs"));
const totalItems = list.reduce((n, c) => n + c.items.length, 0);
check("checklist: 30+ items for sample household", totalItems >= 30, `got ${totalItems}`);
const solo = buildChecklist(parseHousehold("Just me."), 1, 3);
const soloCats = solo.map((c) => c.category);
check("checklist: solo adult has no Kids/Seniors/Pets sections", !soloCats.includes("Kids & Babies") && !soloCats.includes("Seniors") && !soloCats.includes("Pets"));
check("checklist: every item has id/label/qty/why", list.every((c) => c.items.every((i) => i.id && i.label && i.qty && i.why)));
const ids = list.flatMap((c) => c.items.map((i) => i.id));
check("checklist: item ids unique", new Set(ids).size === ids.length);

// --- riskLevel ---
check("risk: cat1 concrete = Low", riskLevel({ houseType: "concrete", floodProne: false, seniors: 0, babies: 0 }, 1).level === "Low");
check("risk: cat3 wood + flood = Severe", riskLevel({ houseType: "wood", floodProne: true, seniors: 0, babies: 0 }, 3).level === "Severe");
check("risk: cat3 wood, no flood = High", riskLevel({ houseType: "wood", floodProne: false, seniors: 0, babies: 0 }, 3).level === "High");
check("risk: cat5 nipa + flood = Severe", riskLevel({ houseType: "nipa", floodProne: true, seniors: 0, babies: 0 }, 5).level === "Severe");
check("risk: apartment reduces risk", riskLevel({ houseType: "apartment", floodProne: false, seniors: 0, babies: 0 }, 2).level === "Low");

// --- readiness ---
check("readiness: 0/10 = 0", readiness(0, 10) === 0);
check("readiness: 7/10 = 70", readiness(7, 10) === 70);
check("readiness: 10/10 = 100", readiness(10, 10) === 100);
check("readiness: empty = 0", readiness(0, 0) === 0);
check("readinessLabel: 95 Storm-ready", readinessLabel(95) === "Storm-ready");
check("readinessLabel: 50 Getting ready", readinessLabel(50) === "Getting ready");
check("readinessLabel: 10 Not ready yet", readinessLabel(10) === "Not ready yet");

// --- timeline ---
const tl = buildTimeline(h, 4);
check("timeline: 5 phases", tl.length === 5);
check("timeline: cat4 adds evacuation order", JSON.stringify(tl).includes("evacuation, go immediately"));
check("timeline: flood household gets early-evacuation line", JSON.stringify(buildTimeline(h, 2)).includes("Leave for the evacuation center now"));
check("timeline: every phase has items", tl.every((p) => p.items.length > 0 && p.when && p.title));

// --- constants ---
check("hotlines: 911 present", HOTLINES.some((x) => x.number === "911"));
check("hotlines: 143 present", HOTLINES.some((x) => x.number === "143"));
check("hotlines: NDRRMC present", HOTLINES.some((x) => x.name === "NDRRMC"));
check("hotlines: PAGASA present", HOTLINES.some((x) => x.name === "PAGASA"));
check("categories: 5 typhoon signals", Object.keys(TYPHOON_CATEGORIES).length === 5);
check("categories: signal 5 mentions Super Typhoon", TYPHOON_CATEGORIES[5].label.includes("Super Typhoon"));

// --- determinism ---
const again = parseHousehold(sampleHousehold());
check("determinism: same input, same output", eq(s, again));
check("determinism: checklist stable", eq(buildChecklist(h, 3, 3), buildChecklist(h, 3, 3)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
