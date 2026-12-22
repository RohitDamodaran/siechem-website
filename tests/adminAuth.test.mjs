import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
process.env.ADMIN_SESSION_SECRET = 'test-secret-0123456789';
const { signToken, verifyToken } = require('../api/_lib/adminAuth.js');

test('signToken produces a token that verifyToken accepts', () => {
  const token = signToken();
  assert.equal(typeof token, 'string');
  assert.equal(token.includes('.'), true);
  assert.equal(verifyToken(token), true);
});

test('verifyToken rejects a tampered payload or signature', () => {
  const [b64, sig] = signToken().split('.');
  const forgedPayload = Buffer.from(JSON.stringify({ exp: Date.now() + 999999 })).toString('base64url');
  assert.equal(verifyToken(forgedPayload + '.' + sig), false);
  const badSig = sig.replace(/^./, c => (c === 'a' ? 'b' : 'a'));
  assert.equal(verifyToken(b64 + '.' + badSig), false);
});

test('verifyToken rejects expired, malformed and missing tokens', () => {
  const expiredB64 = Buffer.from(JSON.stringify({ exp: Date.now() - 1000 })).toString('base64url');
  const expiredSig = crypto.createHmac('sha256', process.env.ADMIN_SESSION_SECRET).update(expiredB64).digest('hex');
  assert.equal(verifyToken(expiredB64 + '.' + expiredSig), false);
  assert.equal(verifyToken('not-a-token'), false);
  assert.equal(verifyToken(''), false);
  assert.equal(verifyToken(null), false);
  assert.equal(verifyToken(undefined), false);
});
