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
