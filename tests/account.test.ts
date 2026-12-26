/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { emailHash, isVerifiedAccount, normalizeEmail } from '../supabase/functions/_shared/account.ts';

describe('email hash kept after account deletion', () => {
  it('treats spellings of one mailbox as the same address', () => {
    assert.equal(normalizeEmail('  Livio.Test+ib@GMail.com '), 'liviotest@gmail.com');
    assert.equal(normalizeEmail('livio.test@googlemail.com'), 'liviotest@gmail.com');
    assert.equal(normalizeEmail('First.Last+x@Example.CH'), 'first.last@example.ch');
  });

  it('rejects what is not an address', () => {
    for (const bad of [null, undefined, 42, '', 'nobody', '@example.com', 'a@', '+tag@example.com']) assert.equal(normalizeEmail(bad), null, String(bad));
  });

  it('gives the same hash for the same mailbox and a different one otherwise', async () => {
    const a = await emailHash('Same@Test.dev', 'secret');
    assert.match(a!, /^[0-9a-f]{64}$/);
    assert.equal(await emailHash('same+again@test.dev', 'secret'), a);
    assert.notEqual(await emailHash('other@test.dev', 'secret'), a);
    assert.equal(await emailHash('not an email', 'secret'), null);
  });

  it('depends on the secret, and works without one', async () => {
    const a = await emailHash('same@test.dev', 'secret-1');
    assert.notEqual(await emailHash('same@test.dev', 'secret-2'), a);
    const fallback = await emailHash('same@test.dev', undefined);
    assert.match(fallback!, /^[0-9a-f]{64}$/);
    assert.equal(await emailHash('same@test.dev', '  '), fallback);
    assert.ok(!fallback!.includes('same'));
  });
});

describe('accounts allowed to use AI features', () => {
  it('needs a confirmed mailbox or phone', () => {
    assert.equal(isVerifiedAccount({ email: 'a@b.ch', email_confirmed_at: '2026-12-26T10:00:00Z' }), true);
    assert.equal(isVerifiedAccount({ phone_confirmed_at: '2026-12-26T10:00:00Z' }), true);
    assert.equal(isVerifiedAccount({ email: 'a@b.ch' }), false);
    assert.equal(isVerifiedAccount({ email: 'a@b.ch', email_confirmed_at: null }), false);
  });
  it('never accepts anonymous or missing users', () => {
    assert.equal(isVerifiedAccount({ is_anonymous: true, email_confirmed_at: '2026-12-26T10:00:00Z' }), false);
    assert.equal(isVerifiedAccount(null), false);
    assert.equal(isVerifiedAccount(undefined), false);
  });
});
