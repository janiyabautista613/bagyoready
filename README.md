# BagyoReady — Type your household. Get your typhoon plan.

**LaunchPad Hacks 2026 entry** · by Janiya Bautista · MIT licensed

The Philippines gets about 20 typhoons a year, and most families start
preparing the night before. BagyoReady turns a plain-words description of
your household into a complete typhoon plan in two minutes: a personalized
go-bag checklist with exact quantities, a risk level, a 72-hour action
timeline, and a printable emergency card with the real hotlines.

## How it works

Describe your family however you'd say it — in English or Filipino:

> "We are 2 adults and 2 kids, plus lola who is 72 and has diabetes.
> We have 1 dog. Our house is wood and our street floods when it rains hard."

BagyoReady's **on-device AI** (a small local language engine — no API key,
no account, no uploads) reads it and:

1. **Understands your household** — counts adults, children, babies,
   seniors and pets (including Tagalog: *tatlo kaming adults, isang bata,
   dalawang aso*), spots medical needs (diabetes, asthma, hypertension,
   wheelchair…), house type and flood risk.
2. **Reasons about risk** — combines the typhoon signal with house type and
   flood exposure into a risk level, and adjusts the plan (sandbags for
   flood zones, roof tie-downs for wooden houses, insulin coolers).
3. **Computes exact quantities** — water (3 L/person/day), rice, canned
   goods, diapers, pet food and cash, scaled to household size and days.

Everything runs in the browser. It works offline, and checklist progress
is saved on the device (localStorage).

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Test it

```sh
node test.mjs              # engine tests (63 checks)
node tools/interact.mjs    # browser end-to-end tests (33 checks, Playwright)
node tools/shoot.mjs       # screenshots into screenshots/
node tools/record-demo.mjs # records the demo walkthrough video
```

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | The app |
| `src/engine.js` | The local AI engine (pure, tested, no DOM) |
| `src/app.js` | UI wiring |
| `test.mjs` | Engine test suite |
| `tools/` | Playwright E2E tests, screenshots, demo-video recorder |
| `screenshots/` | Real renders + Devpost cover image |
| `demo/demo.mp4` | Narrated demo video (1:29) |
| `SUBMISSION.md` | Full Devpost submission copy + checklist |

## Hotlines (verified Nov 2026)

911 — National Emergency Hotline · 143 — Philippine Red Cross ·
(02) 8911-5061 to 65 — NDRRMC · (02) 8284-0800 — PAGASA.

## Disclaimer

BagyoReady is an advisory tool. Always follow PAGASA bulletins and your
LGU / barangay evacuation orders — they override anything here.

## Credits

Built for LaunchPad Hacks 2026 (Hack4TodayOrg). The local AI engine was
designed and built with assistance from Muse. Demo narration is
AI-generated text-to-speech. Emergency numbers verified from the Official
Gazette and agency pages.
