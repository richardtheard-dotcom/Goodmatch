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
