import { findMatches } from '../lib/match';
(async()=>{const r = await findMatches({ causes: ['food'], state: 'NY', city: 'New York', modes: ['time', 'things', 'money'], budget: 25, hours: 6 });
console.log(JSON.stringify({ found: r.found, source: r.source, matches: r.matches.map(m => ({ n: m.name, s: m.score, b: m.breakdown, rev: m.revenue, yr: m.revenueYear, why: m.why, opp: m.opportunities.length })) }, null, 1));})();
