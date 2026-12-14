import crypto from 'node:crypto';
import { AuthUser } from '../packages/shared/types';

export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24;

interface SessionPayload {
  user: AuthUser;
  iat: number;
  exp: number;
}

export function resolveSessionSecret(): string {
  return process.env.SESSION_SECRET || 'lens-bazzar-preview-hmac-session-key-v1';
}

export function createSignedSessionToken(
  user: AuthUser,
  secret = resolveSessionSecret(),
  nowSeconds = Math.floor(Date.now() / 1000),
  ttlSeconds = DEFAULT_SESSION_TTL_SECONDS
): string {
  const payload: SessionPayload = {
    user,
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedSessionToken(
  token: string | undefined,
  secret = resolveSessionSecret(),
  nowSeconds = Math.floor(Date.now() / 1000)
): AuthUser | null {
  if (!token) return null;
  const dotIdx = token.lastIndexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || !parsed.user || typeof parsed.exp !== 'number') return null;
    if (nowSeconds >= parsed.exp) return null;
    return parsed.user;
  } catch {
    return null;
  }
}
