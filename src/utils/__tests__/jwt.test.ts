import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseJwtExpMs, isJwtExpiringSoon } from '../jwt';

function makeJwtWithExp(expSeconds: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: 'user-1', exp: expSeconds })).toString('base64url');
  return `${header}.${payload}.sig`;
}

describe('jwt expiry helpers', () => {
  it('extracts exp claim in milliseconds from base64url JWT payloads', () => {
    const token = makeJwtWithExp(1_800_000_000);
    assert.equal(parseJwtExpMs(token), 1_800_000_000_000);
    assert.equal(parseJwtExpMs('not-a-jwt'), null);
    assert.equal(parseJwtExpMs(''), null);
  });

  it('detects empty, expired, and near-expiry tokens accurately', () => {
    const nowMs = 1_700_000_000_000;
    const expiredToken = makeJwtWithExp(Math.floor(nowMs / 1000) - 10);
    const nearExpiryToken = makeJwtWithExp(Math.floor(nowMs / 1000) + 30);
    const freshToken = makeJwtWithExp(Math.floor(nowMs / 1000) + 3600);

    assert.equal(isJwtExpiringSoon('', 60_000, nowMs), true);
    assert.equal(isJwtExpiringSoon(expiredToken, 60_000, nowMs), true);
    assert.equal(isJwtExpiringSoon(nearExpiryToken, 60_000, nowMs), true);
    assert.equal(isJwtExpiringSoon(freshToken, 60_000, nowMs), false);
  });
});
