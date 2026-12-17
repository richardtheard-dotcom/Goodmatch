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
