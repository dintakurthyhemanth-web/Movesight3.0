import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from './rateLimit.ts';

test('createRateLimiter allows requests up to limit and resets after window', () => {
  const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2, bucketName: 'test' });
  const t0 = 10_000;

  const first = limiter.check('client-a', t0);
  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);

  const second = limiter.check('client-a', t0 + 100);
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);

  const blocked = limiter.check('client-a', t0 + 200);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  // Separate client is isolated
  const other = limiter.check('client-b', t0 + 200);
  assert.equal(other.allowed, true);

  // After window expires, requests are allowed again
  const reset = limiter.check('client-a', t0 + 1100);
  assert.equal(reset.allowed, true);
  assert.equal(reset.remaining, 1);
});
