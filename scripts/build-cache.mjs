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
