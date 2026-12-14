import test from 'node:test';
import assert from 'node:assert/strict';
import { createSignedSessionToken, verifySignedSessionToken } from './session';
import { UserRole } from '../packages/shared/types';

const sampleUser = {
  id: 'usr-biz-1',
  email: 'partner@deccanoptics.example',
  fullName: 'Ramesh Rao',
  role: UserRole.VERIFIED_BUSINESS,
  organizationId: 'org-deccan',
  organizationName: 'Deccan Opticals',
  state: 'Telangana',
  district: 'Hyderabad',
  isDemoAccount: true,
};

test('stateless signed token verifies identically across separate invocations', () => {
  const token = createSignedSessionToken(sampleUser, 'test-secret', 1000, 3600);
  const verified = verifySignedSessionToken(token, 'test-secret', 1500);
  assert.ok(verified);
  assert.equal(verified.email, sampleUser.email);
  assert.equal(verified.role, UserRole.VERIFIED_BUSINESS);
  assert.equal(verified.organizationId, 'org-deccan');
});

test('tampered payload or wrong secret fails verification', () => {
  const token = createSignedSessionToken(sampleUser, 'secret-a', 1000, 3600);
  assert.equal(verifySignedSessionToken(token, 'secret-b', 1500), null);

  const [, sig] = token.split('.');
  const forgedPayload = Buffer.from(
    JSON.stringify({ user: { ...sampleUser, role: UserRole.ADMIN }, iat: 1000, exp: 4600 }),
    'utf8'
  ).toString('base64url');
  assert.equal(verifySignedSessionToken(`${forgedPayload}.${sig}`, 'secret-a', 1500), null);
});

test('expired token is rejected', () => {
  const token = createSignedSessionToken(sampleUser, 'test-secret', 1000, 60);
  assert.equal(verifySignedSessionToken(token, 'test-secret', 1060), null);
  assert.equal(verifySignedSessionToken(token, 'test-secret', 2000), null);
});
