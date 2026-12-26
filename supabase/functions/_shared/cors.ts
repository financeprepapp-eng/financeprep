// CORS for the Edge Functions. No Deno or npm imports, so Node can test it.
//
// The iOS and Android apps do not use CORS at all. Only a browser build of the app (web preview)
// needs it, so by default no website may call the functions. List the web origins that may in the
// secret ALLOWED_ORIGINS (comma-separated, e.g. "https://app.financeprep.ch,http://localhost:8081").
// CORS is not the access check: every function still verifies the caller's token.

const ALLOW_HEADERS = 'authorization, x-client-info, apikey, content-type';

export function allowedOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    // A wildcard is never accepted: it would bring back "any website".
    .filter((s) => /^https?:\/\/[^*\s/]+$/.test(s));
}

/** Response headers for one request. Without a listed origin there is no Access-Control-Allow-Origin. */
export function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = ALLOW_HEADERS;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Max-Age'] = '600';
  }
  return headers;
}

/** Answers the preflight and adds the CORS headers to whatever the handler returns. */
export async function withCors(req: Request, allowed: string[], handler: (req: Request) => Promise<Response>): Promise<Response> {
  const headers = corsHeaders(req.headers.get('Origin'), allowed);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const res = await handler(req);
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}
