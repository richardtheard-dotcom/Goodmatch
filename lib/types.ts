export type Cause = 'food' | 'housing' | 'education' | 'animals' | 'environment';
export type Mode = 'money' | 'time' | 'things';

export interface MatchRequest {
  causes: Cause[]; state: string; city?: string;
  modes: Mode[]; budget?: number; hours?: number;
}

/** One row of ProPublica search.json -> organizations[] (verified against the live API). */
export interface RawOrg {
  ein: number;            // NUMBER, not string. Always use String(ein) for joins.
  strein: string;         // "85-3425480"
  name: string;
  city: string;
  state: string;
  ntee_code: string | null; // e.g. "K31"; can be null
}

/** Hand-curated data, keyed by EIN string. Mission/website/donateUrl: copy from the org's own site. */
export interface Curated {
  website?: string; donateUrl?: string; mission?: string; checkedOn?: string;
  opportunities: { type: Mode; title: string; details: string; isSample: boolean }[];
}

export interface Match {
  ein: string; name: string; city: string; state: string; ntee?: string;
  revenue?: number; revenueYear?: number; propublicaUrl: string;
  website?: string; donateUrl?: string; mission?: string; checkedOn?: string;
  opportunities: Curated['opportunities'];
  score: number;
  breakdown: { cause: number; geo: number; mode: number; info: number };
  why: string;
  source: 'live' | 'cache';
}
