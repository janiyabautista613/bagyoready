// BagyoReady UI — wires the local engine to the page. No network, no keys.
import {
  parseHousehold, computeQuantities, buildChecklist, riskLevel,
  readiness, readinessLabel, buildTimeline, HOTLINES, TYPHOON_CATEGORIES,
  sampleHousehold,
} from "./engine.js";

const $ = (id) => document.getElementById(id);
const LS_KEY = "bagyoready-checked-v1";
const CIRC = 326.7; // 2 * pi * 52

let household = null;
let checklist = [];
let checked = new Set(JSON.parse(localStorage.getItem(LS_KEY) || "[]"));
let cat = 3;
let days = 3;

function num(id) {
  const v = parseInt($(id).value, 10);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

function readControls() {
  return {
    adults: num("adults"), children: num("children"), babies: num("babies"),
    seniors: num("seniors"), pets: num("pets"),
    houseType: $("houseType").value,
    floodProne: $("flood").checked,
    people: num("adults") + num("children") + num("babies") + num("seniors"),
    conditions: household ? household.conditions : [],
    pregnant: household ? household.pregnant : false,
    notes: [],
  };
}

function fillControls(h) {
  $("adults").value = h.adults;
  $("children").value = h.children;
  $("babies").value = h.babies;
  $("seniors").value = h.seniors;
  $("pets").value = h.pets;
  $("houseType").value = h.houseType;
  $("flood").checked = h.floodProne;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function totalItems() {
  return checklist.reduce((n, c) => n + c.items.length, 0);
}

function updateReadiness() {
  const total = totalItems();
  const done = checklist.reduce((n, c) => n + c.items.filter((i) => checked.has(i.id)).length, 0);
  const pct = readiness(done, total);
  $("readinessPct").textContent = `${pct}%`;
  $("readinessLabel").textContent = readinessLabel(pct);
  $("ringArc").style.strokeDashoffset = String(CIRC * (1 - pct / 100));
  $("ringArc").style.stroke = pct >= 70 ? "#2f9e44" : pct >= 40 ? "#e8590c" : "#c2255c";
  $("progressBar").style.width = `${pct}%`;
  $("checkProgress").textContent = `— ${done} of ${total} packed`;
  document.querySelectorAll(".check-item").forEach((el) => {
    const id = el.dataset.id;
    const on = checked.has(id);
    el.classList.toggle("done", on);
    el.querySelector("input").checked = on;
  });
}

function render() {
  const h = readControls();
  cat = parseInt($("signal").value, 10);
  days = parseInt($("days").value, 10);
  checklist = buildChecklist(h, cat, days);
  const risk = riskLevel(h, cat);

  const parts = [];
  if (h.adults) parts.push(`${h.adults} adult${h.adults > 1 ? "s" : ""}`);
  if (h.children) parts.push(`${h.children} child${h.children > 1 ? "ren" : ""}`);
  if (h.babies) parts.push(`${h.babies} bab${h.babies > 1 ? "ies" : "y"}`);
  if (h.seniors) parts.push(`${h.seniors} senior${h.seniors > 1 ? "s" : ""}`);
  if (h.pets) parts.push(`${h.pets} pet${h.pets > 1 ? "s" : ""}`);
  $("householdSummary").textContent = `Household: ${parts.join(" · ") || "1 adult"} — ${days}-day plan`;

  const badge = $("riskBadge");
  badge.textContent = `Risk: ${risk.level}`;
  badge.style.background = risk.color;
  $("signalInfo").textContent = `${TYPHOON_CATEGORIES[cat].label} (${TYPHOON_CATEGORIES[cat].winds}). ${TYPHOON_CATEGORIES[cat].advice} ${risk.advice}`;

  const notes = household && household.notes ? [...household.notes] : [];
  $("notesOut").innerHTML = notes.map((n) => `<li>${esc(n)}</li>`).join("");

  $("quantOut").innerHTML = computeQuantities(h, days)
    .map((q) => `<div class="quant"><b>${esc(q.qty)}</b><span class="qlabel">${esc(q.label)}</span><span class="qwhy">${esc(q.why)}</span></div>`)
    .join("");

  $("checklistOut").innerHTML = checklist.map((c) => `
    <div class="check-cat"><h3>${esc(c.category)}</h3>
      ${c.items.map((i) => `
        <label class="check-item" data-id="${esc(i.id)}">
          <input type="checkbox" data-id="${esc(i.id)}">
          <span><span class="lbl">${esc(i.label)}</span> <span class="qty">${esc(i.qty)}</span>
          <span class="why">${esc(i.why)}</span></span>
        </label>`).join("")}
    </div>`).join("");

  $("checklistOut").querySelectorAll("input[type=checkbox]").forEach((box) => {
    box.addEventListener("change", () => {
      if (box.checked) checked.add(box.dataset.id);
      else checked.delete(box.dataset.id);
      localStorage.setItem(LS_KEY, JSON.stringify([...checked]));
      updateReadiness();
    });
  });

  $("timelineOut").innerHTML = buildTimeline(h, cat).map((p) => `
    <div class="phase"><div class="when">${esc(p.when)}</div><h3>${esc(p.title)}</h3>
    <ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("");

  $("cardOut").innerHTML = `
    <div class="card-print">
      <p><strong>Household:</strong> ${esc(parts.join(", ") || "1 adult")}</p>
      <p><strong>House:</strong> ${esc(h.houseType)}${h.floodProne ? " · flood-prone area" : ""}</p>
      <p><strong>Medical needs:</strong> ${h.conditions.length ? esc(h.conditions.join(", ")) : "none noted"}</p>
      <p><strong>Meeting point:</strong> ______________________ &nbsp; <strong>Evacuation center:</strong> ______________________</p>
      <p><strong>Emergency contacts:</strong> ______________________</p>
      <p><strong>Call 911</strong> for any life-threatening emergency. Red Cross: <strong>143</strong>.</p>
    </div>`;

  $("hotlinesOut").innerHTML = HOTLINES.map((x) => `
    <li><b>${esc(x.number)}</b><span class="hname">${esc(x.name)}</span><span class="hnote">${esc(x.note)}</span></li>`).join("");

  $("results").hidden = false;
  updateReadiness();
  document.getElementById("summaryCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("buildBtn").addEventListener("click", () => {
  const text = $("householdText").value.trim();
  if (text) {
    household = parseHousehold(text);
    fillControls(household);
  } else {
    household = null;
  }
  render();
});

$("sampleBtn").addEventListener("click", () => {
  $("householdText").value = sampleHousehold();
  household = parseHousehold(sampleHousehold());
  fillControls(household);
  render();
});

$("checkAllBtn").addEventListener("click", () => {
  checklist.forEach((c) => c.items.forEach((i) => checked.add(i.id)));
  localStorage.setItem(LS_KEY, JSON.stringify([...checked]));
  updateReadiness();
});

$("resetBtn").addEventListener("click", () => {
  checked = new Set();
  localStorage.setItem(LS_KEY, "[]");
  updateReadiness();
});

$("printBtn").addEventListener("click", () => window.print());

// Re-render the plan when a control changes after a plan exists.
["adults", "children", "babies", "seniors", "pets", "houseType", "signal", "days", "flood"].forEach((id) => {
  $(id).addEventListener("change", () => {
    if (!$("results").hidden) render();
  });
});

// Expose state for the automated browser tests.
window.__bagyoready = {
  get household() { return household; },
  get checklist() { return checklist; },
  get checked() { return [...checked]; },
};
window.__shotReady = true;
