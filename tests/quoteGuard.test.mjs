import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { esc, cleanQuoteBody, validateQuote, createRateLimiter, FIELD_LIMITS } = require('../api/_lib/quoteGuard.js');

test('esc neutralises HTML special characters', () => {
  assert.equal(esc('<script>alert("x")</script> & co'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; co');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
});

test('cleanQuoteBody trims, clips, drops unknown fields and serialises cable_spec', () => {
  const out = cleanQuoteBody({
    name: '  Asha  ',
    message: 'x'.repeat(FIELD_LIMITS.message + 50),
    evil: 'ignored',
    cable_spec: { label: 'Aero 44', allSizes: [] },
    quantity: 10,
  });
  assert.equal(out.name, 'Asha');
  assert.equal(out.message.length, FIELD_LIMITS.message);
  assert.equal('evil' in out, false);
  assert.equal(typeof out.cable_spec, 'string');
  assert.equal(JSON.parse(out.cable_spec).label, 'Aero 44');
  assert.equal(out.quantity, '10');
});

test('validateQuote requires a name and a plausible email', () => {
  assert.equal(validateQuote({ name: '', email: 'a@b.co' }), 'Name is required');
  assert.equal(validateQuote({ name: 'Asha', email: '' }), 'A valid email address is required');
  assert.equal(validateQuote({ name: 'Asha', email: 'not-an-email' }), 'A valid email address is required');
  assert.equal(validateQuote({ name: 'Asha', email: 'a@b.co' }), null);
});

test('rate limiter allows a burst then blocks until the window passes', () => {
  const limiter = createRateLimiter({ limit: 3, windowMs: 1000 });
  const t = 1_000_000;
  assert.equal(limiter.check('1.1.1.1', t), true);
  assert.equal(limiter.check('1.1.1.1', t + 1), true);
  assert.equal(limiter.check('1.1.1.1', t + 2), true);
  assert.equal(limiter.check('1.1.1.1', t + 3), false);
  assert.equal(limiter.check('2.2.2.2', t + 4), true, 'other IPs are unaffected');
  assert.equal(limiter.check('1.1.1.1', t + 1002), true, 'allowed again after the window');
  limiter.reset();
  assert.equal(limiter.check('1.1.1.1', t + 1003), true);
});
