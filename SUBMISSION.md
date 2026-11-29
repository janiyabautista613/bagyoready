# LaunchPad Hacks 2026 — Devpost submission copy for BagyoReady

## Project title
BagyoReady — Type your household. Get your typhoon plan.

## Tagline / short pitch
Describe your family in plain words and get a complete typhoon plan in two
minutes: a personal go-bag checklist with exact quantities, a risk level, a
72-hour timeline and a printable emergency card. 100% on-device.

## Inspiration
The Philippines gets about 20 typhoons a year, and most families start
preparing the night before — guessing what to buy, forgetting medicines,
and not knowing how much water a family of five actually needs for three
days. I wanted a tool that turns "we are 2 adults, 2 kids, lola with
diabetes, 1 dog, wooden house, floods when it rains" into a real plan,
for any Filipino family, even with no internet and no money to spend.

## What it does
- You describe your household in plain words — English or Filipino.
  The on-device AI parses it: household size, ages, medical needs, house
  type, flood risk.
- It builds a personalized go-bag checklist (30+ items for a typical
  family), adjusted for your situation: insulin cooler for diabetes,
  sandbags for flood-prone streets, roof tie-downs for wooden houses,
  diapers for babies, pet food for pets.
- It computes exact quantities: water (3 L/person/day), rice, canned
  goods, cash on hand.
- It scores your risk (Low → Severe) from the typhoon signal, house type
  and flood exposure, and tracks readiness as you check items off.
- It gives a 72-hour action timeline (72h / 24h / 6h / during / after)
  and a printable emergency card with the real hotlines (911, Red Cross
  143, NDRRMC, PAGASA).

## How I built it
Vanilla JavaScript, HTML and CSS — a single-page app with zero external
assets, so it loads instantly and works fully offline. The AI is a small
local language engine I wrote (`src/engine.js`): a deterministic NLP
pipeline that tokenizes the description, recognizes numbers (digits,
English and Filipino number words, linker forms like "tatlo kaming
adults"), matches medical conditions and house types, then reasons over
a risk model and a quantity model to generate the plan. No API keys, no
server, no data leaves the device. Tested with 63 engine unit tests and
33 Playwright browser tests (zero console errors).

## Challenges I ran into
- Filipino number words have linker forms ("dalawang aso", "tatlo kaming
  adults") that a naive English parser misses — I had to teach the parser
  Tagalog grammar, not just vocabulary.
- Making the plan honest: quantities had to be defensible (3 L of water
  per person per day), and the hotlines had to be real — I verified them
  against the Official Gazette and agency pages.
- The checklist had to adapt without becoming a wall of text: items
  appear only when they apply to your household.

## Accomplishments I'm proud of
- A real, working AI pipeline — not a chatbot wrapper — that understands
  mixed English/Filipino descriptions of a family.
- 96 automated tests, all green, including a real bug the video review
  caught (quantity cards rendering label and explanation on one line).
- A demo video that shows the whole flow in 89 seconds.

## What I learned
- The hardest part of "AI for good" is not the model — it's making the
  output trustworthy enough that a family would act on it.
- Designing for the worst day (no power, no internet) forces the simplest
  architecture: everything local, everything printable.

## What's next
- Barangay-level evacuation-center lookup (with LGU data).
- A "signal raised" alert mode that rebuilds the plan for the new signal.
- More languages (Cebuano, Ilocano).

## Built with
JavaScript, HTML, CSS, Playwright (testing), ffmpeg (demo video).

## AI / third-party credit
The local NLP engine was designed and built with assistance from Muse.
Demo narration is AI-generated text-to-speech. No third-party datasets or
assets; all content is original. Emergency hotlines verified from the
Official Gazette and agency pages.

---

## Submission checklist (for the parent)

- [ ] `git init` + commit in `~/workspace/launchpad-hacks/` (identity jan / janiyabautista613@gmail.com) and push to a new public repo `janiyabautista613/bagyoready`
- [ ] Enable GitHub Pages on the repo (live demo link) — `index.html` at repo root
- [ ] Upload `demo/demo.mp4` to YouTube (unlisted is fine) and get the link
- [ ] Create a Devpost account (none exists yet) and submit at https://launchpad-hacks.devpost.com/ with the copy above, before **Dec 5, 2026 06:00 Manila** (Dec 4, 5:00 PM ET)
- [ ] Devpost fields: title, tagline, description (above), demo video link (YouTube), demo link (GitHub Pages), source link (GitHub repo), screenshots (`screenshots/1-hero.jpg`, `2-plan.jpg`, `3-checklist.jpg`, `4-emergency-card.jpg`), cover thumbnail (`screenshots/cover-1200x400.jpg`)
- [ ] Eligibility: jan is a student, 20, Philippines — eligible (students above age of majority; solo OK)
- [ ] Prize: 1st place $300 cash, winner-takes-all; judging Dec 5–9; winners announced on Devpost
