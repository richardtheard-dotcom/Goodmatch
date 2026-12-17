# GoodMatch

*Give where it matters. Start where you are.*

GoodMatch turns "I want to help" into **three real nonprofits and one concrete next step**. A visitor picks the causes they care about, where they live, and how they want to help (money, time, or things). GoodMatch searches public IRS nonprofit records, ranks the results with a transparent score, and lets the visitor send an offer to the organization.

**Live demo:** https://gm-starter-beta.vercel.app

## What it does

1. **Three quick steps** on one page: causes, location (state and city), and ways to give with a budget and hours per month.
2. **Live search** of the [ProPublica Nonprofit Explorer API](https://projects.propublica.org/nonprofits/api) (IRS records). The cause maps to an NTEE category group.
3. **Code ranks, AI only explains.** A deterministic 0-100 score picks the top 3. An optional Claude call writes a two-sentence "why you" for each match. Claude never chooses the organizations and never sees the visitor's name or email.
4. **Honest source badges** on every field: *Verified public record* (IRS data), *Org website* (hand-checked, curated), *Sample opportunity* (placeholder, confirm with the org), and *Cached data* (fallback).
5. **"I'd like to help" form** with a required, not-pre-checked consent box. Offers are stored in an Airtable `Interests` table when Airtable is configured.
6. **Giving Plan card** after an offer is sent, with a Copy button.
7. **Fallback cache:** if ProPublica is unreachable, results come from `data/cache.json` and are labeled as cached.

### How the score works (max 100)

| Factor | Max | Rule |
|---|---|---|
| Cause alignment | 40 | NTEE first letter matches the cause = 40; same group, different letter = 20 |
| Geography | 25 | Same city = 25; same state = 15 |
| Giving-mode fit | 20 | Share of selected modes the org can satisfy. Money counts only with a curated donate link; time and things count only with a curated opportunity |
| Info completeness | 15 | +5 curated website, +5 curated mission, +5 NTEE code on file |

> **Match score is not a quality rating.** It shows how well an organization fits the visitor's preferences, not the organization's quality or impact. The app says this on the results screen.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) with TypeScript
- Tailwind CSS v4 (design tokens in `app/globals.css`)
- Fraunces and Inter via `next/font/google`
- `@anthropic-ai/sdk` for the optional explanations
- Airtable REST API for the optional interest inbox
- Deployed on Vercel

## Project structure

```text
app/
  page.tsx               Single-page UI: hero, 3-step wizard, results, detail panel, interest form
  layout.tsx             Fonts and metadata
  globals.css            Tailwind v4 theme tokens
  api/match/route.ts     POST: validate input, run the match pipeline
  api/interest/route.ts  POST: validate consent, write the offer to Airtable
lib/
  types.ts               Shared types
  propublica.ts          ProPublica search and revenue lookup
  scoring.ts             The 0-100 score
  match.ts               Pipeline: search, score, top 3, revenue, explanations, cache fallback
  explain.ts             Claude explanations with an 8 s timeout and a template fallback
data/
  curated.json           Hand-checked org details, keyed by EIN
  cache.json             Fallback records built from the real API
scripts/
  build-cache.mjs        Rebuilds data/cache.json from ProPublica
  smoke.ts               Quick pipeline check
GoodMatch-90min-Plan.md  The original build spec
```

## Run it locally

**Requirements:** Node.js 20 or newer and npm.

```bash
git clone https://github.com/richardtheard-dotcom/Goodmatch.git
cd Goodmatch
npm install
npm run dev
```

Open http://localhost:3000.

The app works with **no configuration**. Without the optional services below, explanations use template text and offers return success without being stored.

### Optional services

Both are configured with server-side environment variables, for example in a local `.env.local` file (already git-ignored). The exact variable names are in [lib/explain.ts](lib/explain.ts) and [app/api/interest/route.ts](app/api/interest/route.ts).

| Service | What it adds | Without it |
|---|---|---|
| Anthropic API | Claude-written "why you" text | Template explanations |
| Airtable | Stores offers in an `Interests` table | Offer is accepted but not stored |

Never commit keys or put them in client-side code. On Vercel, add them under Settings, then Environment Variables.

**Airtable `Interests` table fields:** Name, Email, EIN, Type, Message, Consent (checkbox), Status (single select: New, Contacted, Done), CreatedAt (created time).

### Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build and type check |
| `npm run start` | Serve the production build |
| `npm run lint` | Lint the code |
| `node scripts/build-cache.mjs NY` | Rebuild the fallback cache for a state |

### Try the API directly

```bash
curl -X POST http://localhost:3000/api/match \
  -H "content-type: application/json" \
  -d '{"causes":["food"],"state":"NY","city":"New York","modes":["time"]}'
```

Returns `{ found, source, matches }`. `source` is `live` or `cache`. A request with no cause, state, or mode returns HTTP 400.

## Curating organizations

To show a website, mission, donate link, or opportunities for an organization, add its EIN (as a **string**) to `data/curated.json` and copy the details by hand from the organization's own website. Set `checkedOn`. Never invent them. Opportunities that are placeholders must keep `isSample: true`.

## Deploy

Import the repo at https://vercel.com/new with the default Next.js settings. Add the optional environment variables only if you want Claude explanations or the Airtable inbox.

## Design principles

- No dark patterns: no timers, no scarcity text, no pre-checked consent.
- Every displayed data field carries its source badge.
- EINs are always handled as strings (ProPublica returns them as numbers).
- Visitor names and emails are never sent to Claude.

## Limitations

- The search returns one page of up to 25 records, and the app shows the real count it received.
- Location matching is by city name and state, not ZIP code.
- Sample opportunities are placeholders, not confirmed openings.
- The cause list is five categories: food, housing, education, animals, environment.
