'use client';
import { useState } from 'react';
import type { Cause, Mode, Match } from '@/lib/types';

const CAUSES: [Cause, string][] = [['food', 'Food'], ['housing', 'Housing'], ['education', 'Education'], ['animals', 'Animals'], ['environment', 'Environment']];
const MODES: [Mode, string][] = [['money', 'Money'], ['time', 'Time'], ['things', 'Things']];
const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');

const Badge = ({ kind, children }: { kind: 'verified' | 'site' | 'sample' | 'cache'; children: React.ReactNode }) => {
  const c = { verified: 'bg-verified text-white', site: 'bg-pine text-white', sample: 'bg-sample text-white', cache: 'bg-ember text-ink' }[kind];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${c}`}>{children}</span>;
};
const btn = 'h-12 rounded-full px-6 font-semibold bg-pine text-white hover:bg-pine-dark disabled:opacity-40';
const ghost = 'h-12 rounded-full px-6 font-semibold border-2 border-pine text-pine';
const input = 'h-12 w-full rounded-xl border border-ink/30 bg-white px-3';
const money = (n: number) => n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${Math.round(n).toLocaleString()}`;

export default function Home() {
  const [step, setStep] = useState(1);
  const [causes, setCauses] = useState<Cause[]>([]);
  const [state, setState] = useState('NY');
  const [city, setCity] = useState('');
  const [modes, setModes] = useState<Mode[]>([]);
  const [budget, setBudget] = useState(25);
  const [hours, setHours] = useState(6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [res, setRes] = useState<{ found: number; source: string; matches: Match[] } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<{ m: Match; type: 'volunteer' | 'items'; title: string } | null>(null);
  const [plan, setPlan] = useState('');
  const [copied, setCopied] = useState(false);

  const toggle = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter(x => x !== v) : [...a, v]);

  async function go() {
    setLoading(true); setError(''); setRes(null);
    try {
      const r = await fetch('/api/match', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ causes, state, city, modes, budget, hours }) });
      if (!r.ok) throw new Error();
      setRes(await r.json()); setStep(4);
    } catch { setError('Our elves dropped that one. Please try again in a moment.'); }
    setLoading(false);
  }

  function reset() { setStep(1); setRes(null); setPlan(''); setForm(null); setOpen(null); }

  return (
    <>
    <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
      <span className="font-display text-2xl font-bold text-pine">Good<span className="text-ember">Match</span></span>
      <span className="hidden text-sm text-ink/70 sm:block">Free for donors · Always free for nonprofits</span>
    </header>
    {step < 4 && <section className="relative overflow-hidden bg-pine px-5 pb-20 pt-12 text-center text-white">
      <div aria-hidden className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
      <div aria-hidden className="absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-ember/20" />
      <div className="relative mx-auto max-w-2xl">
        <p className="mb-3 inline-block rounded-full bg-white/10 px-4 py-1 text-sm">Real IRS nonprofit records · No accounts</p>
        <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">Give where it matters.<br />Start where you are.</h1>
        <p className="mx-auto mt-4 max-w-lg text-lg text-white/85">Tell us what you care about. We&apos;ll find three real nonprofits near you and one clear next step.</p>
      </div>
    </section>}
    <main className="mx-auto max-w-xl px-4 pb-12 pt-6">
    {step < 4 && <div className="-mt-20 relative mb-2">
      <div className="mb-3 flex items-center justify-center gap-2 text-xs font-semibold text-white" aria-label={`Step ${step} of 3`}>
        {[1, 2, 3].map(n => <span key={n} className={`h-2 w-14 rounded-full ${n <= step ? 'bg-gold' : 'bg-white/30'}`} />)}
        <span className="ml-2">Step {step} of 3</span>
      </div>
    </div>}
    <div className={step < 4 ? 'relative -mt-4 rounded-tag bg-white p-6 shadow-xl ring-1 ring-black/5 sm:p-8' : ''}>

      {step === 1 && <section>
        <h2 className="font-display mb-3 text-2xl">What causes matter?</h2>
        <div className="mb-6 flex flex-wrap gap-2">
          {CAUSES.map(([k, l]) => <button key={k} aria-pressed={causes.includes(k)} onClick={() => setCauses(toggle(causes, k))}
            className={`h-12 rounded-full border-2 border-pine px-5 font-semibold ${causes.includes(k) ? 'bg-pine text-white' : 'text-pine'}`}>{causes.includes(k) ? '✓ ' : ''}{l}</button>)}
        </div>
        <button className={btn} disabled={!causes.length} onClick={() => setStep(2)}>Next →</button>
      </section>}

      {step === 2 && <section>
        <h2 className="font-display mb-3 text-2xl">Where are you?</h2>
        <label className="mb-1 block font-semibold" htmlFor="st">State</label>
        <select id="st" className={`${input} mb-3`} value={state} onChange={e => setState(e.target.value)}>{STATES.map(s => <option key={s}>{s}</option>)}</select>
        <label className="mb-1 block font-semibold" htmlFor="ct">City</label>
        <input id="ct" className={`${input} mb-6`} value={city} onChange={e => setCity(e.target.value)} placeholder="Brooklyn" />
        <div className="flex gap-3"><button className={ghost} onClick={() => setStep(1)}>← Back</button><button className={btn} onClick={() => setStep(3)}>Next →</button></div>
      </section>}

      {step === 3 && <section>
        <h2 className="font-display mb-3 text-2xl">How would you like to help?</h2>
        <div className="mb-4 flex flex-wrap gap-2">
          {MODES.map(([k, l]) => <button key={k} aria-pressed={modes.includes(k)} onClick={() => setModes(toggle(modes, k))}
            className={`h-12 rounded-full border-2 border-pine px-5 font-semibold ${modes.includes(k) ? 'bg-pine text-white' : 'text-pine'}`}>{modes.includes(k) ? '✓ ' : ''}{l}</button>)}
        </div>
        <div className="mb-6 grid grid-cols-2 gap-3">
          <label>Budget $<input type="number" min={0} className={input} value={budget} onChange={e => setBudget(+e.target.value)} /></label>
          <label>Hours/month<input type="number" min={0} className={input} value={hours} onChange={e => setHours(+e.target.value)} /></label>
        </div>
        {error && <p role="alert" className="mb-3 text-cranberry">{error}</p>}
        <div className="flex gap-3"><button className={ghost} onClick={() => setStep(2)}>← Back</button><button className="h-12 rounded-full bg-ember px-6 font-bold text-ink hover:brightness-95 disabled:opacity-40" disabled={!modes.length || loading} onClick={go}>Show my matches</button></div>
        {loading && <p className="mt-4">Searching real nonprofit records in {state}…</p>}
      </section>}

    </div>

      {step === 4 && res && !plan && <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl">{res.matches.length ? `Your ${res.matches.length} matches` : 'No matches yet'}</h2>
          <button className="font-semibold text-pine underline" onClick={() => setStep(1)}>Edit answers</button>
        </div>
        <p className="mb-4 text-sm">{res.found} records checked. {res.source === 'cache' && <Badge kind="cache">Cached data (live records unavailable)</Badge>}</p>
        {!res.matches.length && <p>Nothing close by yet. Want to try a broader cause or a nearby state?</p>}
        <div className="space-y-4">
          {res.matches.map((m, i) => {
            const isOpen = open === m.ein;
            return <article key={m.ein} className="overflow-hidden rounded-tag bg-white shadow-md ring-1 ring-black/5"><div className="flex items-center justify-between bg-pine px-5 py-2 pl-10 text-sm font-bold text-white"><span>{i === 0 ? <span className="text-gold">★ TOP MATCH</span> : `Match ${i + 1}`}</span><span>{m.score}/100</span></div><div className="p-5">
              
              <h3 className="font-display text-xl">{m.name}</h3>
              <p className="text-sm">{m.city}, {m.state} · EIN {m.ein.replace(/^(\d{2})(\d+)$/, '$1-$2')}</p>
              <div className="my-2 flex flex-wrap gap-1"><Badge kind="verified">Verified public record</Badge>{m.source === 'cache' && <Badge kind="cache">Cached data</Badge>}</div>
              <div className="mb-3 flex flex-wrap gap-1.5 text-xs font-semibold"><span className="rounded-full bg-cream px-2.5 py-1">{m.city}, {m.state}</span>{m.ntee && <span className="rounded-full bg-cream px-2.5 py-1">NTEE {m.ntee}</span>}{m.opportunities.length > 0 && <span className="rounded-full bg-cream px-2.5 py-1">{m.opportunities.length} ways to help</span>}</div><p className="mb-2 border-l-4 border-ember pl-3"><b>Why you:</b> {m.why}</p>
              <details className="mb-3"><summary className="cursor-pointer font-semibold">Score breakdown</summary>
                <p className="text-sm">Cause {m.breakdown.cause} · Geo {m.breakdown.geo} · Mode {m.breakdown.mode} · Info {m.breakdown.info}</p></details>
              <button className={ghost} onClick={() => setOpen(isOpen ? null : m.ein)}>{isOpen ? 'Hide' : 'See ways to help →'}</button>
              {isOpen && <div className="mt-4 space-y-2 border-t pt-3 text-sm">
                {m.revenue != null && <p>Revenue {m.revenueYear}: {money(m.revenue)}{m.ntee && ` · NTEE ${m.ntee}`} <Badge kind="verified">Verified</Badge></p>}
                <p><a className="underline" target="_blank" rel="noreferrer" href={m.propublicaUrl}>View IRS filings ↗</a></p>
                {m.website && <p><a className="underline" target="_blank" rel="noreferrer" href={m.website}>Website ↗</a> <Badge kind="site">Org website{m.checkedOn ? `, checked ${m.checkedOn}` : ''}</Badge></p>}
                {m.donateUrl && <p><a className="underline" target="_blank" rel="noreferrer" href={m.donateUrl}>Donate ↗</a> <Badge kind="site">Org website</Badge></p>}
                {m.mission && <p>{m.mission} <Badge kind="site">Org website</Badge></p>}
                {m.opportunities.map(o => <div key={o.title} className="flex items-center justify-between gap-2 rounded-xl bg-cream p-2">
                  <div><b>{o.title}</b> {o.isSample && <Badge kind="sample">Sample opportunity: confirm with the org</Badge>}<br />{o.details}</div>
                  <button className={`${ghost} !h-10 !px-3 shrink-0`} onClick={() => setForm({ m, type: o.type === 'things' ? 'items' : 'volunteer', title: o.title })}>{o.type === 'things' ? 'Pledge items' : "I'm interested"}</button>
                </div>)}
                <button className={btn} onClick={() => setForm({ m, type: 'volunteer', title: 'General offer' })}>I&apos;d like to help</button>
              </div>}
            </div></article>;
          })}
        </div>
        <p className="mt-4 text-sm">ⓘ Match score ≠ quality rating. It shows how well an org matches your preferences, not its quality or impact.</p>
      </section>}

      {form && <InterestForm {...form} onClose={() => setForm(null)} onDone={() => {
        setPlan(`My Giving Plan: ${modes.includes('money') ? `$${budget} → ${form.m.name}` : form.m.name}${modes.includes('time') ? ` · ${hours} hrs/month → ${form.title}` : ''}`); setForm(null);
      }} />}

      {plan && <section className="tag-card rounded-tag bg-white p-5 pt-9 shadow">
        <h2 className="font-display mb-2 text-2xl">Thanks, your offer was sent</h2>
        <p className="mb-4">{plan}</p>
        <div className="flex gap-3"><button className={btn} onClick={() => { navigator.clipboard.writeText(plan); setCopied(true); }}>{copied ? 'Copied' : 'Copy'}</button><button className={ghost} onClick={reset}>Start over</button></div>
      </section>}
    </main>
    {step === 1 && <section className="mx-auto max-w-5xl px-5 pb-16">
      <h2 className="font-display mb-6 text-center text-3xl text-pine">How GoodMatch works</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['1', 'Tell us what matters', 'Pick causes, your city, and how you want to help: money, time or things.'],
          ['2', 'See 3 honest matches', 'Ranked by a transparent 0–100 score from IRS records. Code picks; AI only explains.'],
          ['3', 'Take one real step', 'Send an offer to the org. Nothing is shared without your consent.']].map(([n, h, p]) =>
          <div key={n} className="rounded-tag bg-white p-5 shadow-sm ring-1 ring-black/5">
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-pine font-bold text-white">{n}</span>
            <h3 className="font-display text-lg font-semibold">{h}</h3><p className="mt-1 text-sm text-ink/75">{p}</p>
          </div>)}
      </div>
      <div className="mt-8 grid gap-3 text-center text-sm sm:grid-cols-3">{[['IRS-sourced','Every org comes from public ProPublica/IRS records'],['No account needed','Answer 3 quick steps, see matches right away'],['You stay in control','Contact shared only with your explicit consent']].map(([h,p])=><div key={h} className="rounded-xl bg-pine/5 p-4"><b className="text-pine">{h}</b><br/>{p}</div>)}</div>`n      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        <Badge kind="verified">Verified public record</Badge><Badge kind="site">Org website</Badge><Badge kind="sample">Sample opportunity</Badge>
        <span className="w-full text-center text-ink/70">Every detail is labeled with where it came from.</span>
      </div>
    </section>}
    <footer className="pb-8 text-center text-sm text-ink/60">Make a little kindness go a long way. · Match score ≠ quality rating.</footer>
    </>
  );
}

function InterestForm({ m, type, title, onClose, onDone }: { m: Match; type: string; title: string; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: '', email: '', message: '', consent: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await fetch('/api/interest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, ein: m.ein, type, message: `[${title}] ${f.message}` }) });
      if (!r.ok) throw new Error(); onDone();
    } catch { setErr('Our elves dropped that one. Please try again in a moment.'); }
    setBusy(false);
  }
  return <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/40 p-4 sm:items-center">
    <form onSubmit={send} className="w-full max-w-md space-y-3 rounded-tag bg-white p-5">
      <h2 className="font-display text-xl">Offer to help {m.name}</h2>
      <label className="block">Name<input className={input} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label className="block">Email<input type="email" required className={input} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
      <label className="block">Note<textarea className={`${input} h-24 py-2`} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} /></label>
      <label className="flex gap-2"><input type="checkbox" required checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })} />OK to share my contact with this org</label>
      {err && <p role="alert" className="text-cranberry">{err}</p>}
      <div className="flex gap-3"><button type="button" className={ghost} onClick={onClose}>Cancel</button><button className={btn} disabled={busy || !f.consent}>Send my offer</button></div>
    </form>
  </div>;
}


