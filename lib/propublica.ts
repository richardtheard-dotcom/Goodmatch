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
