/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { allowedOrigins, corsHeaders, withCors } from '../supabase/functions/_shared/cors.ts';

// Security test 2026-12-26 (N7): the functions answered every website (CORS *).
describe('CORS of the Edge Functions', () => {
  const allowed = allowedOrigins(' https://app.financeprep.ch/ , http://localhost:8081,*,https://*.evil.dev,ftp://x.y, https://a.b/path ');

  it('reads the list and drops wildcards and anything that is not an origin', () => {
    assert.deepEqual(allowed, ['https://app.financeprep.ch', 'http://localhost:8081']);
    assert.deepEqual(allowedOrigins(undefined), []);
    assert.deepEqual(allowedOrigins('*'), []);
  });

  it('allows no website by default', () => {
    const h = corsHeaders('https://evil.example', []);
    assert.equal(h['Access-Control-Allow-Origin'], undefined);
    assert.equal(h.Vary, 'Origin');
  });

  it('answers a listed origin with exactly that origin, never a wildcard', () => {
    assert.equal(corsHeaders('https://app.financeprep.ch', allowed)['Access-Control-Allow-Origin'], 'https://app.financeprep.ch');
    for (const o of ['https://evil.example', 'https://app.financeprep.ch.evil.example', 'null', null]) {
      assert.equal(corsHeaders(o, allowed)['Access-Control-Allow-Origin'], undefined, String(o));
    }
  });

  it('wraps a handler: preflight without calling it, headers on its response', async () => {
    let calls = 0;
    const handler = async () => {
      calls += 1;
      return new Response('{}', { status: 402, headers: { 'Content-Type': 'application/json' } });
    };
    const pre = await withCors(new Request('http://f/', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }), allowed, handler);
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('Access-Control-Allow-Origin'), null);
    assert.equal(calls, 0);
    const res = await withCors(new Request('http://f/', { method: 'POST', headers: { Origin: 'http://localhost:8081' } }), allowed, handler);
    assert.equal(res.status, 402);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'http://localhost:8081');
    assert.equal(res.headers.get('Content-Type'), 'application/json');
    // The native apps send no Origin and are served as before.
    const app = await withCors(new Request('http://f/', { method: 'POST' }), allowed, handler);
    assert.equal(app.status, 402);
    assert.equal(app.headers.get('Access-Control-Allow-Origin'), null);
  });
});
