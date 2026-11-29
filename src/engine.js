// BagyoReady engine — 100% local, deterministic, no network.
// Parses a household described in plain words (English + common Filipino
// terms), then generates a personalized typhoon-readiness plan:
// quantities, a go-bag checklist, a risk level and an action timeline.

export const HOTLINES = [
  { name: "National Emergency Hotline", number: "911", note: "Police, fire, medical, rescue — free, 24/7" },
  { name: "Philippine Red Cross", number: "143", note: "Ambulance, disaster response, blood" },
  { name: "NDRRMC", number: "(02) 8911-5061 to 65", note: "Disaster response and coordination" },
  { name: "PAGASA", number: "(02) 8284-0800", note: "Typhoon and flood bulletins" },
];

export const TYPHOON_CATEGORIES = {
  1: { label: "Signal No. 1 — Tropical Depression / Storm", winds: "30–60 kph", advice: "Monitor PAGASA bulletins. Prepare early." },
  2: { label: "Signal No. 2 — Tropical Storm", winds: "61–120 kph", advice: "Secure light structures. Expect power interruptions." },
  3: { label: "Signal No. 3 — Severe Tropical Storm", winds: "121–170 kph", advice: "Stay indoors. Heavy rain and flooding likely." },
  4: { label: "Signal No. 4 — Typhoon", winds: "171–220 kph", advice: "Evacuate flood-prone and coastal areas. Roofs may be damaged." },
  5: { label: "Signal No. 5 — Super Typhoon", winds: "220+ kph", advice: "Evacuate early. Widespread damage expected. Follow LGU orders." },
};

const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  isa: 1, isang: 1, dalawa: 2, dalawang: 2, tatlo: 3, tatlong: 3, apat: 4, lima: 5,
  anim: 6, pito: 7, walo: 8, siyam: 9, sampu: 10,
};
const NUM_ALT = Object.keys(NUMBER_WORDS).join("|");

const CONDITIONS = [
  { key: "diabetes", match: ["diabetes", "diabetic", "insulin"] },
  { key: "asthma", match: ["asthma", "hika"] },
  { key: "hypertension", match: ["hypertension", "high blood", "highblood"] },
  { key: "heart disease", match: ["heart", "cardiac"] },
  { key: "dialysis", match: ["dialysis"] },
  { key: "wheelchair", match: ["wheelchair", "cannot walk", "can't walk", "bedridden"] },
  { key: "oxygen", match: ["oxygen", "nebulizer"] },
  { key: "allergy", match: ["allergy", "allergies", "allergic"] },
  { key: "epilepsy", match: ["epilepsy", "seizure"] },
  { key: "kidney disease", match: ["kidney"] },
];

function countPeople(text, patterns) {
  let total = 0;
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const noun = (m[2] || "").toLowerCase();
      if (/^couples?$/.test(noun)) { total += 2; continue; }
      const raw = m[1] ? m[1].toLowerCase() : null;
      const n = raw ? (/^\d+$/.test(raw) ? parseInt(raw, 10) : (NUMBER_WORDS[raw] || 1)) : 1;
      total += n;
    }
  }
  return total;
}

const COUNT_RE = (words) =>
  new RegExp(`(?:(${NUM_ALT}|\\d+)\\s+)?(${words})`, "i");

/** Parse a free-text household description into a structured profile. */
export function parseHousehold(text = "") {
  // Normalize: collapse Tagalog linker constructions ("tatlo kaming adults" -> "tatlo adults").
  let raw = String(text).toLowerCase().replace(/[.,;:()]/g, " ");
  raw = raw.replace(new RegExp(`(${NUM_ALT}|\\d+)\\s+kaming\\s+`, "g"), "$1 ");
  const t = ` ${raw} `;
  const h = {
    adults: 0, children: 0, babies: 0, seniors: 0, pets: 0,
    pregnant: false, conditions: [], houseType: "unknown", floodProne: false,
    notes: [],
  };

  h.adults = countPeople(t, [
    COUNT_RE("adults?|grown.?ups?|magulang|parents?|nanay|tatay|asawa|kuya|ate"),
    COUNT_RE("couples?|mag.asawa"),
  ]);
  // "me and my wife / husband" or "my wife / husband" implies 2 adults
  if (/\b(me and my (wife|husband|partner)|my wife and i|my husband and i|my (wife|husband|partner|asawa))\b/.test(t)) h.adults = Math.max(h.adults, 2);
  // "just me" / "i live alone" implies 1 adult
  if (/\b(just me|i live alone|alone)\b/.test(t)) h.adults = Math.max(h.adults, 1);

  h.children = countPeople(t, [COUNT_RE("kids?|children|child|bata|anak|sons?|daughters?")]);
  h.babies = countPeople(t, [COUNT_RE("bab(?:y|ies)|infants?|sanggol|newborns?")]);
  h.seniors = countPeople(t, [COUNT_RE("seniors?|elderly|lola|lolo|grandparents?|grandma|grandpa|matanda|senior citizens?")]);
  h.pets = countPeople(t, [COUNT_RE("dogs?|aso|cats?|pusa|pets?|birds?|ibon|hamsters?")]);

  // A bare mention with no number counts as one ("we have a dog", "my lola")
  const bare = (re) => re.test(t);
  if (h.children === 0 && bare(/\b(my )?(kid|child|son|daughter|bata|anak)\b/)) h.children = 1;
  if (h.babies === 0 && bare(/\b(baby|sanggol|newborn)\b/)) h.babies = 1;
  if (h.seniors === 0 && bare(/\b(lola|lolo|grandma|grandpa|grandparent)\b/)) h.seniors = 1;
  if (h.pets === 0 && bare(/\b(dog|aso|cat|pusa|pet)\b/)) h.pets = 1;

  h.pregnant = /\b(pregnant|buntis|expecting)\b/.test(t);
  for (const c of CONDITIONS) {
    if (c.match.some((w) => t.includes(w))) h.conditions.push(c.key);
  }
  if (/\b(diabetes|insulin)\b/.test(t) && !h.conditions.includes("diabetes")) h.conditions.push("diabetes");

  if (/\b(concrete|kongkreto|semento)\b/.test(t)) h.houseType = "concrete";
  else if (/\b(nipa|bamboo|kawayan|bahay kubo)\b/.test(t)) h.houseType = "nipa";
  else if (/\b(wood|kahoy|wooden)\b/.test(t)) h.houseType = "wood";
  else if (/\b(apartment|condo|condominium)\b/.test(t)) h.houseType = "apartment";
  else if (/\b(bungalow|single.?storey|one.?storey)\b/.test(t)) h.houseType = "bungalow";
  else if (/\b(two.?storey|2.?storey|two.?story|2.?story)\b/.test(t)) h.houseType = "two-storey";

  h.floodProne =
    /\b(floods?|baha|flood.?prone|floods? easily|near (the )?river|tabing.?ilog|low.?lying|binabaha)\b/.test(t);

  // If nothing was counted at all, assume a single adult so the plan is never empty.
  if (h.adults + h.children + h.babies + h.seniors === 0) {
    h.adults = 1;
    h.notes.push("No household size detected — assumed 1 adult. Edit the numbers below.");
  } else {
    const parts = [];
    if (h.adults) parts.push(`${h.adults} adult${h.adults > 1 ? "s" : ""}`);
    if (h.children) parts.push(`${h.children} child${h.children > 1 ? "ren" : ""}`);
    if (h.babies) parts.push(`${h.babies} bab${h.babies > 1 ? "ies" : "y"}`);
    if (h.seniors) parts.push(`${h.seniors} senior${h.seniors > 1 ? "s" : ""}`);
    if (h.pets) parts.push(`${h.pets} pet${h.pets > 1 ? "s" : ""}`);
    h.notes.push(`Understood: ${parts.join(", ")}.`);
  }
  if (h.conditions.length) h.notes.push(`Medical needs noted: ${h.conditions.join(", ")}.`);
  if (h.houseType !== "unknown") h.notes.push(`House type: ${h.houseType}.`);
  if (h.floodProne) h.notes.push("Flood-prone area noted — evacuation items added.");
  if (h.pregnant) h.notes.push("Pregnancy noted — extra care items added.");

  h.people = h.adults + h.children + h.babies + h.seniors;
  return h;
}

/** Quantities for a go-bag, computed from household size and days. */
export function computeQuantities(h, days = 3) {
  const p = h.people;
  const d = days;
  return [
    { label: "Drinking water", qty: `${3 * p * d} L`, why: "3 L per person per day" },
    { label: "Rice", qty: `${(0.35 * p * d).toFixed(1)} kg`, why: "0.35 kg per person per day" },
    { label: "Canned goods", qty: `${2 * p * d} cans`, why: "2 cans per person per day" },
    { label: "Instant noodles / biscuits", qty: `${p * d} packs`, why: "1 pack per person per day" },
    { label: "Cash on hand", qty: `₱${(500 * p).toLocaleString("en-PH")}`, why: "ATMs and e-wallets may be down" },
    { label: "Flashlights", qty: `${Math.max(1, Math.ceil(p / 3))}`, why: "1 per 3 people, minimum 1" },
    { label: "AA batteries", qty: "8", why: "For flashlights and radio" },
    ...(h.babies > 0
      ? [{ label: "Diapers", qty: `${8 * h.babies * d}`, why: "8 per baby per day" },
         { label: "Baby formula / milk", qty: `${h.babies * d} day supply`, why: "Plus clean bottles and boiled water" }]
      : []),
    ...(h.pets > 0
      ? [{ label: "Pet food", qty: `${(0.3 * h.pets * d).toFixed(1)} kg`, why: "0.3 kg per pet per day" }]
      : []),
  ];
}

/** Full go-bag checklist, conditional on the household profile. */
export function buildChecklist(h, cat = 3, days = 3) {
  const C = [];
  const add = (category, items) => C.push({ category, items: items.map(([label, qty, why]) => ({ id: `${category}:${label}`, label, qty, why })) });
  const q = computeQuantities(h, days);
  const find = (label) => q.find((x) => x.label === label);

  add("Water & Food", [
    ["Drinking water", find("Drinking water").qty, "3 L per person per day"],
    ["Rice", find("Rice").qty, "Sealed in a dry bag"],
    ["Canned goods", find("Canned goods").qty, "Plus a manual can opener"],
    ["Instant noodles & biscuits", find("Instant noodles / biscuits").qty, "No-cook food for the first day"],
    ["Portable stove + fuel", "1 set", "In case gas and power are out"],
    ["Salt, sugar & coffee", "Small packs", "Morale matters in a shelter"],
    ...(h.babies > 0 ? [["Baby formula & bottles", find("Baby formula / milk").qty, "Plus boiled water in a flask"]] : []),
    ...(h.pets > 0 ? [["Pet food & water bowl", find("Pet food").qty, "Don't forget the animals"]] : []),
  ]);

  add("Documents & Money", [
    ["IDs in a waterproof bag", "All members", "Government ID, school ID, senior/PWD ID"],
    ["Cash on hand", find("Cash on hand").qty, "Small bills — ATMs may be down"],
    ["Birth certificates & land title", "Copies", "Sealed in plastic"],
    ["Insurance & medical records", "Copies", "Especially maintenance prescriptions"],
    ["Emergency contact list", "Printed", "Relatives, barangay, LGU hotlines"],
  ]);

  const health = [
    ["First-aid kit", "1 kit", "Bandages, antiseptic, paracetamol, alcohol"],
    ["Maintenance medicines", "7-day supply", "Pack before the storm, not during"],
    ["Face masks & alcohol", "1 pack each", "Crowded evacuation centers"],
    ["Sanitary pads", "1 pack", "Per menstruating member"],
  ];
  if (h.conditions.includes("diabetes")) health.push(["Insulin + cooler bag", "Full supply", "Keep cool — bring ice packs"]);
  if (h.conditions.includes("asthma")) health.push(["Inhaler / nebulizer", "Full supply", "Plus extra batteries for the nebulizer"]);
  if (h.conditions.includes("hypertension") || h.conditions.includes("heart disease")) health.push(["BP & heart medicines", "7-day supply", "Plus a BP monitor if you own one"]);
  if (h.conditions.includes("dialysis")) health.push(["Dialysis schedule card", "Printed", "Nearest open dialysis center + doctor's number"]);
  if (h.conditions.includes("wheelchair")) health.push(["Wheelchair charger / spare parts", "1 set", "Plus a manual backup plan"]);
  if (h.conditions.includes("oxygen")) health.push(["Oxygen tank / concentrator", "Full", "Check the backup power source"]);
  add("Health & Meds", health);

  add("Light & Power", [
    ["Flashlights", String(find("Flashlights").qty), "One per 3 people"],
    ["AA batteries", find("AA batteries").qty, "Fresh, not from the drawer"],
    ["Powerbank, fully charged", "1 per 2 people", "Charge it now, not later"],
    ["Battery radio", "1", "PAGASA bulletins when the internet is down"],
    ["Candles & matches", "1 pack", "Keep away from curtains and kids"],
  ]);

  const shelter = [
    ["Clothes for 3 days", `${h.people} sets`, "Dry, warm, easy to move in"],
    ["Raincoats / ponchos", `${h.people}`, "One per person"],
    ["Blankets & sleeping mats", `${h.people}`, "Evacuation centers are crowded"],
    ["Rope & duct tape", "1 roll each", "Quick repairs and tie-downs"],
    ["Plastic sheeting / tarps", "1–2 pcs", "Cover windows and leaks"],
  ];
  if (h.houseType === "wood" || h.houseType === "nipa") shelter.push(["Roof tie-downs & extra nails", "1 set", "Light roofs lift first in strong wind"]);
  if (h.floodProne) shelter.push(["Sandbags / flood barriers", "As many as you can", "Place at doorways before water rises"]);
  add("Shelter & Clothing", shelter);

  if (h.children > 0 || h.babies > 0) {
    const kids = [["Comfort toy / book", "1 per child", "Keeps kids calm in a shelter"]];
    if (h.babies > 0) kids.push(["Diapers", String(find("Diapers").qty), "8 per baby per day"], ["Baby wipes & rash cream", "2 packs", "Hygiene when water is scarce"]);
    if (h.children > 0) kids.push(["School ID copies", "1 per child", "For evacuation-center registration"]);
    add("Kids & Babies", kids);
  }
  if (h.seniors > 0) {
    add("Seniors", [
      ["Senior medicines, packed separately", "7-day supply", "In a labeled, easy-to-reach pouch"],
      ["Extra blanket & warm clothes", "1 set per senior", "Older adults get cold faster"],
      ["Mobility aid", "Cane / walker", "Keep it beside the go-bag"],
      ["Hearing-aid / glasses spares", "1 set", "Plus spare batteries"],
    ]);
  }
  if (h.pets > 0) {
    add("Pets", [
      ["Pet food & water", find("Pet food").qty, "3 days' worth"],
      ["Leash / carrier", "1 per pet", "Pets panic in storms — keep them close"],
      ["Vet records", "Copies", "In case the evacuation center asks"],
    ]);
  }
  if (h.pregnant) {
    add("Pregnancy", [
      ["Maternity records & OB number", "Printed", "Nearest hospital with a maternity ward"],
      ["Extra water & snacks", "1 day extra", "Stay hydrated and fed"],
      ["Go-bag by the door", "Ready", "Leave early — do not wait for Signal No. 4"],
    ]);
  }

  add("Communication & Safety", [
    ["Whistle", "1 per person", "To call for help if trapped"],
    ["Phone charger + cable", "1 set", "Plus a car charger if you have one"],
    ["Printed emergency card", "1 per bag", "Names, blood types, allergies, contacts"],
    ["Evacuation plan agreed", "With the family", "Meeting point if you get separated"],
    ...(h.floodProne ? [["Evacuate early — don't wait", "Before Signal No. 3", "Floodwater rises faster than the forecast"]] : []),
    ...(cat >= 4 ? [["Follow LGU evacuation orders", "Immediately", "Signal No. 4–5 means forced evacuation in risk areas"]] : []),
  ]);

  return C;
}

/** Risk level from typhoon category, house type and flood exposure. */
export function riskLevel(h, cat) {
  let score = cat; // 1..5
  if (h.houseType === "wood" || h.houseType === "nipa") score += 1;
  if (h.houseType === "apartment") score -= 1;
  if (h.floodProne) score += 1;
  if (h.seniors > 0 || h.babies > 0) score += 0; // vulnerability noted in advice, not risk
  const s = Math.max(1, Math.min(6, score));
  if (s <= 2) return { level: "Low", color: "#2f9e44", advice: "Prepare normally. Monitor PAGASA bulletins." };
  if (s === 3) return { level: "Moderate", color: "#e8590c", advice: "Prepare today. Secure light items and charge everything." };
  if (s === 4) return { level: "High", color: "#d6336c", advice: "Pack go-bags now. Plan your evacuation route." };
  return { level: "Severe", color: "#c2255c", advice: "Evacuate early if you are in a flood-prone or coastal area. Follow LGU orders." };
}

/** Readiness % from checklist completion. */
export function readiness(checked, total) {
  if (!total) return 0;
  return Math.round((100 * checked) / total);
}

export function readinessLabel(pct) {
  if (pct >= 90) return "Storm-ready";
  if (pct >= 70) return "Well prepared";
  if (pct >= 40) return "Getting ready";
  return "Not ready yet";
}

/** Action timeline, conditional on the situation. */
export function buildTimeline(h, cat) {
  const phases = [
    {
      when: "72 hours before",
      title: "Watch & stock up",
      items: [
        "Follow PAGASA bulletins and your LGU page.",
        "Buy water, food, batteries and medicine — before the rush.",
        "Withdraw cash and charge all phones and powerbanks.",
        "Trim trees near the house and clear drains.",
      ],
    },
    {
      when: "24 hours before",
      title: "Secure the house",
      items: [
        "Tie down the roof and secure windows with boards or tape.",
        "Move valuables and documents to high, dry places.",
        "Fill water containers and cook rice in advance.",
        "Pack every go-bag and place it by the door.",
        ...(h.floodProne ? ["Move cars, appliances and furniture to higher ground."] : []),
        ...(h.houseType === "wood" || h.houseType === "nipa" ? ["Reinforce the roof with rope and extra nails."] : []),
      ],
    },
    {
      when: "6 hours before",
      title: "Final checks",
      items: [
        "Stay indoors. Keep the radio on for bulletins.",
        "Do a headcount. Know where every family member is.",
        "Turn off the main power if water enters the house.",
        ...(h.floodProne ? ["Leave for the evacuation center now — do not wait for the water."] : ["Know your nearest evacuation center and the route to it."]),
        ...(h.babies > 0 || h.seniors > 0 ? ["Prepare medicines and baby needs in one easy-to-grab pouch."] : []),
      ],
    },
    {
      when: "During the storm",
      title: "Stay safe inside",
      items: [
        "Stay away from windows and glass doors.",
        "Do not cross floodwater — 15 cm can knock you down, 60 cm can float a car.",
        "If the roof starts to lift, take cover under a sturdy table.",
        "Call 911 only for life-threatening emergencies.",
      ],
    },
    {
      when: "After the storm",
      title: "Recover carefully",
      items: [
        "Wait for the official all-clear before going out.",
        "Watch for downed power lines and damaged structures.",
        "Boil drinking water until authorities say it is safe.",
        "Document damage with photos for insurance or LGU aid.",
      ],
    },
  ];
  if (cat >= 4) {
    phases[1].items.push("If the LGU orders evacuation, go immediately — bring the go-bags.");
  }
  return phases;
}

export function sampleHousehold() {
  return "We are 2 adults and 2 kids, plus lola who is 72 and has diabetes. We have 1 dog. Our house is wood and our street floods when it rains hard.";
}
