import { getRevenue, searchOrgs } from './propublica';
import { score } from './scoring';
import { explain } from './explain';
import curatedData from '../data/curated.json';
import type { Curated, Match, MatchRequest, RawOrg } from './types';

const curated = curatedData as unknown as Record<string, Curated>;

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

