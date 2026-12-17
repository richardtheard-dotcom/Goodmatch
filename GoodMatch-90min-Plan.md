# GoodMatch: 90-Minute Build Plan (v2)

*Give where it matters. Start where you are.*

> **For Claude Code:** This file is the complete spec. Build exactly what is in **Part 2 (Scope)** and nothing else. Use the code in **Part 6** as-is (it was run against the live ProPublica API). If something is not in P0, do not build it. Work in the order in **Part 4**.

---

## Part 0: Verdict on the original plan

The original plan was a 24-hour plan. It cannot be finished in 1.5 hours, so this version cuts it down. The core journey stays the same:

**Maya picks a cause, a place, and how she wants to help → sees 3 real nonprofits with honest source labels → submits an offer → it shows up in Airtable.**

### What was wrong or risky (found by testing the real API)

| # | Finding | Fix in this version |
|---|---|---|
| 1 | `ein` is returned as a **number** (`853425480`), not a string. The original join to Airtable by EIN would silently fail. | Always use `String(ein)`. Built into the code below. |
| 2 | Search results contain **no revenue**. The detail screen showed "Revenue 2023: $1.2M". | Revenue is fetched with one extra call (`/organizations/{ein}.json`) for the **top 3 only**, and never blocks the page if it fails. |
| 3 | Search returns **25 results per page**. The demo script said "48 orgs found". | The app shows the real number it received (25). Say "25 records checked", never a made-up number. |
| 4 | `tailwind.config.js` snippet is for Tailwind v3. `create-next-app@latest` installs **Tailwind v4**, which has no config file. | Use the `@theme` block in `globals.css` (Part 5.2). |
| 5 | Scoring divided by `req.modes.length`, which is 0 if no mode is picked, giving `NaN`. | Guarded. The API also rejects requests with no mode. |
| 6 | `loadAirtable`, `dedupeByEin`, `toMatch` were referenced but never written. | Written (`lib/match.ts`). |
| 7 | LLM call had no timeout. A slow response would freeze the demo. | 8 s timeout, then template explanations. The app works with **no** Anthropic key. |
| 8 | Airtable for orgs + opportunities + interests was 3 tables to build and seed. | Curated orgs live in `data/curated.json`. Airtable holds **only** the `Interests` table. |
| 9 | Fallback cache was "30 NYC orgs" written by hand. | A script builds it from the real API in 5 seconds (`scripts/build-cache.mjs`). |
| 10 | Model name `claude-sonnet-4-5` hard-coded. | Read from `ANTHROPIC_MODEL`, default `claude-haiku-5-5` (fast). |

### Tested vs not tested

- **Tested:** ProPublica search and organization calls, scoring, ranking, revenue lookup, the full `findMatches` pipeline (live, result: 25 orgs found, 3 ranked, revenue returned).
- **Not tested (no Next.js app or keys here):** the Next.js route wrappers, the Airtable write, the Claude call, the cache fallback path, all UI. These are short and follow standard patterns, and the checklist in Part 7 tells you how to verify each in under a minute.

---

## Part 1: Product in one paragraph

GoodMatch turns "I want to help" into three real nonprofits and one concrete next step. The user picks causes, a state and city, and ways to give (money, time, things). The server searches ProPublica's IRS nonprofit records, **code** ranks the results with a transparent 0–100 score, and **Claude only writes a 2-sentence explanation** for each. Every field carries a source badge: **Verified** (IRS record), **Org website** (hand-checked), or **Sample** (placeholder opportunity). Users can send a volunteer or item offer, which is written to Airtable.

---

## Part 2: Scope for 90 minutes

### Must build (P0). Nothing else.

1. **One page, 3 steps** (state kept in React, no routing): Step 1 causes (chips), Step 2 state + city, Step 3 ways to give + budget/hours.
2. `POST /api/match` → live ProPublica search (cause → NTEE group), scoring, top 3, revenue, Claude explanations (with fallback).
3. **Match cards**: name, city, EIN, score, "why", source badges, expandable score breakdown, the disclaimer *"Match score ≠ quality rating."*
4. **Detail panel** (expands under the card, no new page): ProPublica link, revenue + year, website/donate links **only if curated**, sample opportunities labeled **Sample**.
5. **"I'd like to help" form** (name, email, note, consent checkbox, **not pre-checked**) → `POST /api/interest` → Airtable `Interests`.
6. **Giving Plan card** after submit: text summary + "Copy" button. No image export.
7. **Empty / error states** with friendly copy (Part 5.4).
8. **Cache fallback** (labeled "cached data") if ProPublica fails.

### Cut for this build (say so in the pitch)

Snowfall and animations, tag-flip reveal, free-text "own words" input, "Draft recruitment post" button, share image, Candid, shadcn/ui, separate org detail route, accounts, payments, ZIP-code search (city name only), map, Lighthouse-90 target (aim for it only if time remains).

**Lane 3 (nonprofit inbox)** is just the Airtable `Interests` table with a Grid or Kanban view grouped by `Status`. No extra build.

### Stretch (only after minute 70, in this order)

1. Draft recruitment post (`/api/draft`, one Claude call)
2. Snowflake pattern on the hero (CSS only)
3. Share card

---

## Part 3: Matching logic (unchanged, now exact)

| Factor | Max | Rule |
|---|---|---|
| Cause alignment | 40 | NTEE first letter matches the selected cause = 40. Otherwise (same NTEE group, different letter) = 20 |
| Geography | 25 | Same city (case-insensitive) = 25. Same state = 15 |
| Giving-mode fit | 20 | (modes the org can satisfy ÷ modes selected) × 20. "Money" counts only if a curated `donateUrl` exists. "Time"/"things" count if a curated opportunity of that type exists |
| Info completeness | 15 | +5 curated website, +5 curated mission, +5 NTEE code on file |

Total = 100. Show this in the UI: *"This score shows how well the org matches your preferences. It is not a rating of the nonprofit's quality or impact."*

| Cause | `ntee[id]` | Prefer letter |
|---|---|---|
| Food security | 5 (Human Services) | K |
| Housing | 5 | L |
| Education | 2 | B |
| Animals | 3 (Environment & Animals) | D |
| Environment | 3 | C |

**Data honesty table (keep this in the UI and the pitch)**

| Data | Source | Badge |
|---|---|---|
| Name, city, state, EIN, NTEE, revenue | ProPublica (IRS records) | **Verified public record** |
| Mission, website, donate link | `data/curated.json`, copied by hand from the org's own site | **From the org's website, checked [date]** |
| Volunteer shifts, wish lists | `data/curated.json` with `isSample: true` | **Sample opportunity: confirm with the org** |

Rules: no countdown timers, no "only 2 left", no pre-checked boxes, never send names or emails to Claude, API keys server-side only.

---

## Part 4: 90-minute schedule

Features **freeze at minute 60**. Minutes 60–90 are bug fixes, deploy, and rehearsal.

| Minutes | Task | Done when |
|---|---|---|
| 0–10 | **Setup** (Part 5.1): scaffold, install, paste Part 6 files, run `build-cache.mjs`, `git push`, deploy blank app to Vercel. Create Airtable base with the `Interests` table. | Blank app live on a Vercel URL |
| 10–25 | **UI skeleton**: 3-step form, results list rendered from a hard-coded `Match[]` mock | Form → mock cards on a phone-width screen |
| 25–40 | **Wire to `/api/match`** (already written). Loading state, empty state, error state | Real top 3 appear for NY / food |
| 40–55 | **Cards + detail + badges**: score breakdown, source badges, ProPublica link, sample opportunities | Every field has a badge |
| 55–60 | **Interest form → `/api/interest`** | A test record appears in Airtable |
| **60** | **FEATURE FREEZE** | |
| 60–70 | Giving Plan card + Copy button, friendly microcopy, disclaimer text | Full journey works start to finish |
| 70–80 | Add env vars on Vercel, redeploy, test on a real phone, turn Wi-Fi off to test the cache path | Works on phone, fallback shows "cached" |
| 80–90 | Rehearse the demo twice. Record a 60-second screen backup video. | Backup video saved locally |

### Who does what

| Team size | Split |
|---|---|
| **1 person** | Follow the table in order. Skip anything in Stretch. |
| **2 people** | A: UI (minutes 10–60). B: setup, Airtable, env vars, curated data, deploy, testing, demo script. Backend code is already written, so B reviews it and fills `curated.json`. |
| **3–4 people** | A: form + wizard. B: cards + detail + badges. C: Airtable, interest form, deploy, curated data. D: demo script, phone testing, backup video. Agree on `lib/types.ts` first (it is already written). |

**If you are behind schedule, cut in this order:** (1) Giving Plan card → plain "Thanks, your offer was sent" message, (2) score breakdown expand, (3) revenue display, (4) cache fallback badge. **Never cut:** source badges, the match-score disclaimer, the consent checkbox.

---

## Part 5: Setup, styling, copy

### 5.1 Setup commands (minute 0–10)

```bash
npx create-next-app@latest goodmatch --ts --tailwind --app --no-src-dir --import-alias "@/*" --use-npm --eslint
cd goodmatch
npm i @anthropic-ai/sdk
mkdir -p lib data scripts app/api/match app/api/interest
# paste the files from Part 6 into the matching paths, then:
node scripts/build-cache.mjs NY      # writes data/cache.json from the real API
npm run dev
```

Create `.env.local` (and add the same three variables in Vercel → Settings → Environment Variables):

```bash
ANTHROPIC_API_KEY=...        # optional: without it, template explanations are used
ANTHROPIC_MODEL=claude-haiku-5-5   # optional
AIRTABLE_TOKEN=...           # personal access token, scoped to this one base, scope: data.records:write
AIRTABLE_BASE=app...         # base ID
```

**Airtable `Interests` table** (the only table). Create these fields with exactly these names:

| Field | Type |
|---|---|
| Name | Single line text |
| Email | Email |
| EIN | Single line text |
| Type | Single line text (`volunteer` or `items`) |
| Message | Long text |
| Consent | Checkbox |
| Status | Single select: New, Contacted, Done |
| CreatedAt | Created time |

Make a Kanban view grouped by `Status`. That is the nonprofit inbox for the demo.

### 5.2 Design tokens (Tailwind v4: put in `app/globals.css`)

```css
@import "tailwindcss";

@theme {
  --color-pine: #1F4D3A;       /* buttons, headings (white text 9.6:1) */
  --color-pine-dark: #143326;  /* hover */
  --color-cream: #FBF6EC;      /* page background */
  --color-ember: #D9622B;      /* accents: dark text or large text only */
  --color-cranberry: #A3243B;  /* small festive accents */
  --color-gold: #E8B04B;       /* "Top match" star */
  --color-ink: #1E2420;        /* body text (15:1 on cream) */
  --color-verified: #2E7D4F;   /* Verified badge */
  --color-sample: #7A5BA8;     /* Sample badge */
  --font-display: "Fraunces", serif;
  --font-sans: "Inter", sans-serif;
  --radius-tag: 1.25rem;
}
body { background: var(--color-cream); color: var(--color-ink); }
```

Load fonts with `next/font/google` (`Fraunces`, `Inter`) in `app/layout.tsx`. Body 16px minimum, line-height 1.6, buttons 48px tall, mobile-first at 360px. Cards: white, `rounded-tag`, small notch/circle at the top-left as the "gift tag" hole (CSS only).

**Badge styles:** Verified = `bg-verified text-white`, Org website = `bg-pine text-white`, Sample = `bg-sample text-white`, Cached data = `bg-ember text-ink`. Always include the text label, never color alone.

### 5.3 Screens (single page, mobile)

```text
STEP 1                         STEP 2                      STEP 3
What causes matter?            Where are you?              How would you like to help?
[Food ✓][Housing]              State [NY ▾]                [Money][Time][Things]
[Education][Animals]           City  [Brooklyn]            Budget $[25]  Hours/month [6]
[Environment]                  [← Back] [Next →]           [← Back] [Show my matches]
[Next →]

LOADING
Searching real nonprofit records in New York…

RESULTS (gift-tag cards)
Your 3 matches                              [Edit answers]
┌─────────────────────────────────┐
│ ★ TOP MATCH               92/100 │
│ Gotham Food Pantry               │
│ New York, NY · EIN 85-3425480    │
│ [Verified public record]         │
│ Why you: (2 sentences)           │
│ ▸ Score breakdown                │  Cause 40 · Geo 25 · Mode 13 · Info 5
│ [See ways to help →]             │  expands detail panel in place
└─────────────────────────────────┘
ⓘ Match score ≠ quality rating.

DETAIL PANEL (expands under the card)
Revenue 2024: $11.0M · NTEE K31   [Verified]
[View IRS filings ↗] (propublicaUrl)
Website ↗ / Donate ↗   only if curated   [Org website, checked 12/1]
Saturday sorting shift   [Sample opportunity: confirm with the org]   [I'm interested]
Canned goods drive       [Sample]                                     [Pledge items]

FORM (modal or inline)
Name / Email / Note
☐ OK to share my contact with this org   (NOT pre-checked, required)
[Send my offer]

GIVING PLAN (after submit)
"My Giving Plan: $25 → Gotham Food Pantry · 6 hrs/month → Saturday shifts"
[Copy] [Start over]
```

### 5.4 Microcopy

| Instead of… | Write… |
|---|---|
| "Donate now!" | "See ways to help" |
| "No results" | "Nothing close by yet. Want to try a broader cause or a nearby state?" |
| "Submit" | "Send my offer" |
| Error 502 | "Our elves dropped that one. Please try again in a moment." |
| Cached data | Badge: "Cached data (live records unavailable)" |

Tone: warm, never guilt. "Make a little kindness go a long way."

---

## Part 6: Code (paste as-is)

Types, search, scoring, explanations, the match pipeline, both API routes, the cache builder, curated data. This was run against the live API: for NY / food / New York / time+things+money it returned *Gotham Food Pantry* at 83/100 with revenue $11,037,565 (2024).

**`lib/types.ts`**

```ts
export type Cause = 'food' | 'housing' | 'education' | 'animals' | 'environment';
export type Mode = 'money' | 'time' | 'things';

export interface MatchRequest {
  causes: Cause[]; state: string; city?: string;
  modes: Mode[]; budget?: number; hours?: number;
}

/** One row of ProPublica search.json -> organizations[] (verified against the live API). */
export interface RawOrg {
  ein: number;            // NUMBER, not string. Always use String(ein) for joins.
  strein: string;         // "85-3425480"
  name: string;
  city: string;
  state: string;
  ntee_code: string | null; // e.g. "K31"; can be null
}

/** Hand-curated data, keyed by EIN string. Mission/website/donateUrl: copy from the org's own site. */
export interface Curated {
  website?: string; donateUrl?: string; mission?: string; checkedOn?: string;
  opportunities: { type: Mode; title: string; details: string; isSample: boolean }[];
}

export interface Match {
  ein: string; name: string; city: string; state: string; ntee?: string;
  revenue?: number; revenueYear?: number; propublicaUrl: string;
  website?: string; donateUrl?: string; mission?: string; checkedOn?: string;
  opportunities: Curated['opportunities'];
  score: number;
  breakdown: { cause: number; geo: number; mode: number; info: number };
  why: string;
  source: 'live' | 'cache';
}
```

**`lib/propublica.ts`**

```ts
import type { RawOrg } from './types';
import cache from '../data/cache.json';

const BASE = 'https://projects.propublica.org/nonprofits/api/v2';

// ntee[id]: 2 = Education, 3 = Environment & Animals, 5 = Human Services
const NTEE_GROUP: Record<string, number> = { food: 5, housing: 5, education: 2, animals: 3, environment: 3 };
const KEYWORD: Record<string, string> = { food: 'food', housing: 'housing', education: 'education', animals: 'animal', environment: 'environment' };

export async function searchOrgs(cause: string, state: string): Promise<{ orgs: RawOrg[]; source: 'live' | 'cache' }> {
  const url = new URL(`${BASE}/search.json`);
  url.searchParams.set('q', KEYWORD[cause]);
  url.searchParams.set('state[id]', state);
  url.searchParams.set('ntee[id]', String(NTEE_GROUP[cause]));
  try {
    const res = await fetch(url, { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) } as RequestInit);
    if (!res.ok) throw new Error(`ProPublica ${res.status}`);
    const data = await res.json();
    return { orgs: (data.organizations ?? []) as RawOrg[], source: 'live' };
  } catch {
    const all = ((cache as any)[cause] ?? []) as RawOrg[];
    return { orgs: all.filter(o => o.state === state), source: 'cache' };
  }
}

/** Revenue is NOT in search results. Fetch it only for the final top 3. Never throws. */
export async function getRevenue(ein: string): Promise<{ revenue?: number; year?: number }> {
  try {
    const res = await fetch(`${BASE}/organizations/${ein}.json`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) } as RequestInit);
    if (!res.ok) return {};
    const f = (await res.json()).filings_with_data?.[0];
    return f ? { revenue: f.totrevenue, year: f.tax_prd_yr } : {};
  } catch { return {}; }
}
```

**`lib/scoring.ts`**

```ts
import type { Curated, MatchRequest, RawOrg } from './types';

const PREFERRED: Record<string, string> = { food: 'K', housing: 'L', education: 'B', animals: 'D', environment: 'C' };

export function score(org: RawOrg, req: MatchRequest, curated?: Curated) {
  const letter = (org.ntee_code ?? '')[0];
  // The search filter already restricts to the right NTEE major group, so a non-preferred letter is "related" = half.
  const cause = req.causes.some(c => PREFERRED[c] === letter) ? 40 : 20;

  const sameCity = !!req.city && org.city?.toLowerCase() === req.city.trim().toLowerCase();
  const geo = sameCity ? 25 : org.state === req.state ? 15 : 0;

  const opps = curated?.opportunities ?? [];
  const matched = req.modes.filter(m => (m === 'money' ? !!curated?.donateUrl : opps.some(o => o.type === m)));
  const mode = req.modes.length ? Math.round((matched.length / req.modes.length) * 20) : 0;

  const info = (curated?.website ? 5 : 0) + (curated?.mission ? 5 : 0) + (org.ntee_code ? 5 : 0);
  return { total: cause + geo + mode + info, breakdown: { cause, geo, mode, info } };
}
```

**`lib/explain.ts`**

```ts
import Anthropic from '@anthropic-ai/sdk';
import type { MatchRequest } from './types';

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5'; // fast; override in .env.local

const SYSTEM = `You write short, warm explanations of why a nonprofit matches a donor's preferences.
Rules:
- Use ONLY facts in the provided JSON. Never invent programs, statistics, or impact claims.
- If a fact is missing, don't mention it.
- 2 sentences max per org. Encouraging, never guilt-inducing.
- Return ONLY JSON: {"explanations":[{"ein":"...","why":"..."}]}`;

type Item = { ein: string; name: string; city: string; state: string; ntee?: string; opportunities: { type: string; title: string }[]; breakdown: object };

const template = (o: Item) => ({ ein: o.ein, why: `Matches your cause and is based in ${o.city}, ${o.state}.` });

export async function explain(items: Item[], prefs: MatchRequest): Promise<Record<string, string>> {
  const fallback = Object.fromEntries(items.map(o => [o.ein, template(o).why]));
  if (!process.env.ANTHROPIC_API_KEY) return fallback;
  try {
    const client = new Anthropic();
    const msg = await client.messages.create(
      { model: MODEL, max_tokens: 500, system: SYSTEM,
        // Privacy: prefs contain no name/email. Never add them here.
        messages: [{ role: 'user', content: JSON.stringify({ prefs: { causes: prefs.causes, city: prefs.city, state: prefs.state, modes: prefs.modes, budget: prefs.budget, hours: prefs.hours }, orgs: items }) }] },
      { timeout: 8000, maxRetries: 0 });
    const text = msg.content[0]?.type === 'text' ? msg.content[0].text : '{}';
    const list: { ein: string; why: string }[] = JSON.parse(text.replace(/```json|```/g, '').trim()).explanations ?? [];
    return { ...fallback, ...Object.fromEntries(list.filter(x => x?.ein && x?.why).map(x => [String(x.ein), x.why])) };
  } catch { return fallback; }
}
```

**`lib/match.ts`**

```ts
import { getRevenue, searchOrgs } from './propublica';
import { score } from './scoring';
import { explain } from './explain';
import curatedData from '../data/curated.json';
import type { Curated, Match, MatchRequest, RawOrg } from './types';

const curated = curatedData as Record<string, Curated>;

export async function findMatches(prefs: MatchRequest) {
  const results = await Promise.all(prefs.causes.map(c => searchOrgs(c, prefs.state)));
  const source = results.some(r => r.source === 'cache') ? 'cache' : 'live';
  const byEin = new Map<string, RawOrg>();
  results.flatMap(r => r.orgs).forEach(o => byEin.set(String(o.ein), o));
  const orgs = [...byEin.values()];

  const ranked = orgs
    .map(o => ({ o, ein: String(o.ein), ...score(o, prefs, curated[String(o.ein)]) }))
    .sort((a, b) => b.total - a.total || a.o.name.localeCompare(b.o.name))
    .slice(0, 3);

  const [revs, whys] = await Promise.all([
    Promise.all(ranked.map(r => getRevenue(r.ein))),
    explain(ranked.map(r => ({ ein: r.ein, name: r.o.name, city: r.o.city, state: r.o.state, ntee: r.o.ntee_code ?? undefined,
      opportunities: (curated[r.ein]?.opportunities ?? []).map(x => ({ type: x.type, title: x.title })), breakdown: r.breakdown })), prefs),
  ]);

  const matches: Match[] = ranked.map((r, i) => {
    const c = curated[r.ein];
    return { ein: r.ein, name: r.o.name, city: r.o.city, state: r.o.state, ntee: r.o.ntee_code ?? undefined,
      revenue: revs[i].revenue, revenueYear: revs[i].year,
      propublicaUrl: `https://projects.propublica.org/nonprofits/organizations/${r.ein}`,
      website: c?.website, donateUrl: c?.donateUrl, mission: c?.mission, checkedOn: c?.checkedOn,
      opportunities: c?.opportunities ?? [], score: r.total, breakdown: r.breakdown, why: whys[r.ein], source };
  });
  return { found: orgs.length, source, matches };
}
```

**`app/api/match/route.ts`**

```ts
export const maxDuration = 30; // Vercel: allow ProPublica + Claude time

import { findMatches } from '@/lib/match';
import type { MatchRequest } from '@/lib/types';

export async function POST(req: Request) {
  const prefs: MatchRequest = await req.json().catch(() => ({} as MatchRequest));
  if (!prefs.causes?.length || !prefs.state || !prefs.modes?.length)
    return Response.json({ error: 'Pick a cause, a state, and a way to help' }, { status: 400 });
  prefs.state = prefs.state.toUpperCase();
  return Response.json(await findMatches(prefs));
}
```

**`app/api/interest/route.ts`**

```ts
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (!b.consent || !b.email || !b.ein)
    return Response.json({ error: 'Missing fields or consent' }, { status: 400 });

  const { AIRTABLE_BASE, AIRTABLE_TOKEN } = process.env;
  if (!AIRTABLE_BASE || !AIRTABLE_TOKEN) { console.log('[interest] Airtable not configured', b.ein); return Response.json({ ok: true, stored: false }); }

  const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE}/Interests`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${AIRTABLE_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ typecast: true, // auto-creates select options like "volunteer"
      fields: { Name: b.name ?? '', Email: b.email, EIN: String(b.ein), Type: b.type ?? 'volunteer', Message: b.message ?? '', Consent: true, Status: 'New' } }),
  });
  return Response.json({ ok: res.ok, stored: res.ok }, { status: res.ok ? 200 : 502 });
}
```

**`scripts/build-cache.mjs`**

```js
// Run in hour 0:  node scripts/build-cache.mjs NY   -> writes data/cache.json (real API responses, same shape as live)
import { writeFileSync } from 'node:fs';
const state = process.argv[2] ?? 'NY';
const Q = { food: ['food', 5], housing: ['housing', 5], education: ['education', 2], animals: ['animal', 3], environment: ['environment', 3] };
const out = {};
for (const [cause, [q, ntee]] of Object.entries(Q)) {
  const u = new URL('https://projects.propublica.org/nonprofits/api/v2/search.json');
  u.searchParams.set('q', q); u.searchParams.set('state[id]', state); u.searchParams.set('ntee[id]', String(ntee));
  const d = await (await fetch(u)).json();
  out[cause] = (d.organizations ?? []).map(({ ein, strein, name, city, state, ntee_code }) => ({ ein, strein, name, city, state, ntee_code }));
  console.log(cause, out[cause].length);
}
writeFileSync(new URL('../data/cache.json', import.meta.url), JSON.stringify(out, null, 1));
```

**`data/curated.json`**

```json
{
  "_README": "Key = EIN as a string. Fill website/donateUrl/mission BY HAND from the org's own site, and set checkedOn. Leave a field out if unknown. All opportunities here are SAMPLES (isSample: true).",
  "853425480": {
    "website": "", "donateUrl": "", "mission": "", "checkedOn": "",
    "opportunities": [
      { "type": "time", "title": "Saturday sorting shift", "details": "Sample opportunity: confirm with the org", "isSample": true },
      { "type": "things", "title": "Canned goods drive", "details": "Sample opportunity: confirm with the org", "isSample": true }
    ]
  }
}
```

**Curated data rule:** to make a match show a website, mission, or donate link, add its EIN (as a string) to `data/curated.json` and copy those fields by hand from the nonprofit's own website, then set `checkedOn`. Never invent them. To pick demo orgs, run the app once, note the EINs of the top results, and curate 3–5 of them (5 minutes, assign to one person).

**Client call example** (use in the UI):

```ts
const res = await fetch('/api/match', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ causes: ['food'], state: 'NY', city: 'Brooklyn', modes: ['money', 'time'], budget: 25, hours: 6 }),
});
const { found, source, matches } = await res.json(); // source: 'live' | 'cache'
```

---

## Part 7: Verify as you go (each check takes under a minute)

| After… | Check |
|---|---|
| Setup | `curl "https://projects.propublica.org/nonprofits/api/v2/search.json?q=food&state%5Bid%5D=NY&ntee%5Bid%5D=5"` returns organizations. Blank app loads on Vercel. |
| `/api/match` | `curl -X POST localhost:3000/api/match -H 'content-type: application/json' -d '{"causes":["food"],"state":"NY","city":"New York","modes":["time"]}'` returns 3 matches with `score`, `breakdown`, `why`. |
| Bad input | Same call with `"modes":[]` returns HTTP 400. |
| Cache | Temporarily change the ProPublica base URL to a bad one. The response has `"source":"cache"` and the UI shows the cached badge. Revert. |
| `/api/interest` | POST `{"consent":true,"email":"a@b.co","ein":"853425480","name":"Test","type":"volunteer"}` creates an Airtable row with Status New. Without `consent` returns 400. |
| Claude | With `ANTHROPIC_API_KEY` set, `why` text differs from "Matches your cause and is based in…". Remove the key: the template text appears and nothing crashes. |
| Phone | Open the Vercel URL on a real phone at 360px width. No horizontal scroll. Buttons are tappable. |

**Definition of done:** a stranger can go from the landing page to an Airtable row in under 60 seconds on a phone, every field has a badge, and the disclaimer is visible on the results screen.

---

## Part 8: Pitch (90 seconds, honest)

| Time | Say or show |
|---|---|
| 0:00 | "People don't lack generosity. They lack a next step." |
| 0:10 | "Meet Maya: Brooklyn, $25, two Saturdays a month, cares about hunger." Run the wizard. |
| 0:30 | Loading screen: "That's a live call to IRS nonprofit records." Results: "Our code does the ranking. The AI only explains it, and every field shows where it came from." Open the breakdown. |
| 0:55 | Submit the volunteer form. Switch to the Airtable Kanban: "Rosa's pantry just got Maya's offer." |
| 1:15 | "Sample opportunities are labeled sample. Next: nonprofits post their own needs." |
| 1:25 | Show the Giving Plan: "Give where it matters. Start where you are." |

**Likely questions:** *How do you stop the AI making things up?* "It never chooses the orgs. It only gets the fields we pass it, and it's told to use only those." *Where do openings come from?* "Labeled samples today; nonprofits post their own next." *Why not Charity Navigator?* "That rates orgs. We turn your intent into a next step." *Money?* "Free for donors; paid CSR dashboards later; nonprofits always free."

**Never say:** "verified volunteer openings", "48 orgs" (say the real count shown on screen), or anything implying the score rates quality.

**Demo-day checklist**

- [ ] Persona on a sticky note: NY, Brooklyn, food, $25, 6 hrs
- [ ] Airtable Kanban open in a second tab, old test rows deleted
- [ ] Vercel env vars set and redeployed
- [ ] Cache fallback tested with Wi-Fi off
- [ ] Backup video saved locally
- [ ] Browser zoom 125%, notifications off, phone hotspot ready

---

## Part 9: Rules for Claude Code

1. Build only Part 2 "Must build". Do not add features, libraries, or pages.
2. Do not edit the logic in `lib/` unless a check in Part 7 fails.
3. Always `String(ein)` when comparing or keying by EIN.
4. Never send a name or email to Claude. Never expose API keys to the browser.
5. Every displayed data field must show its source badge text.
6. No dark patterns: no timers, no scarcity text, no pre-checked consent.
7. After each build step, run the matching check from Part 7 before moving on.
