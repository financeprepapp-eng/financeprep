/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BodyError, readJson } from '../supabase/functions/_shared/http.ts';

const post = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Request('http://local/', { method: 'POST', body, headers, duplex: 'half' } as RequestInit);

const status = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof BodyError) return e.status;
    throw e;
  }
  return 200;
};

describe('request body limit of the Edge Functions', () => {
  it('parses a small JSON body', async () => {
    assert.deepEqual(await readJson(post(JSON.stringify({ action: 'start', path: 'ib' })), 16_000), { action: 'start', path: 'ib' });
  });

  it('rejects broken or empty JSON', async () => {
    assert.equal(await status(readJson(post('{bad'), 16_000)), 400);
    assert.equal(await status(readJson(new Request('http://local/', { method: 'POST' }), 16_000)), 400);
  });

  it('rejects a body over the limit by its declared size, without reading it', async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled += 1;
        c.enqueue(new Uint8Array(1024));
      },
    });
    assert.equal(await status(readJson(post(stream, { 'content-length': '20000000' }), 16_000)), 413);
    assert.ok(pulled <= 2, 'the body was not consumed');
  });

  it('stops reading once the limit is passed when the size is not declared', async () => {
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        sent += 1;
        c.enqueue(new Uint8Array(4096).fill(97));
      },
    });
    assert.equal(await status(readJson(post(stream), 16_000)), 413);
    assert.ok(sent < 20, `read ${sent} chunks of an endless body`);
  });

  it('counts bytes, not characters', async () => {
    const body = JSON.stringify({ m: 'ä'.repeat(9000) });
    assert.equal(await status(readJson(post(body), 16_000)), 413);
  });
});
