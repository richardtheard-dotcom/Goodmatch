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
