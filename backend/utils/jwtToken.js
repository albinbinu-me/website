import crypto from 'crypto';

function base64UrlEncode(value) {
  const input = typeof value === 'string' ? value : JSON.stringify(value);
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(segment) {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
}

/**
 * Signs a compact HS256 JWT without third-party SlowBuffer dependencies.
 */
export function signJwt(payload, secret, expiresInSeconds = 30 * 24 * 60 * 60) {
  if (!secret) {
    throw new Error('JWT_SECRET is required to sign tokens');
  }
  const now = Math.floor(Date.now() / 1000);
  const headerSegment = base64UrlEncode({ alg: 'HS256', typ: 'JWT' });
  const payloadSegment = base64UrlEncode({
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  });
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const signatureSegment = crypto
    .createHmac('sha256', secret)
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${signatureSegment}`;
}

/**
 * Verifies an HS256 JWT signature and expiration, returning its decoded payload.
 */
export function verifyJwt(token, secret) {
  if (!token || typeof token !== 'string') {
    throw new Error('Invalid token');
  }
  if (!secret) {
    throw new Error('JWT_SECRET is required to verify tokens');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token');
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  const header = base64UrlDecode(headerSegment);
  if (header?.alg !== 'HS256') {
    throw new Error('Unsupported token algorithm');
  }

  const signingInput = `${headerSegment}.${payloadSegment}`;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(signingInput)
    .digest('base64url');

  const actualBuf = Buffer.from(signatureSegment, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    throw new Error('Invalid token signature');
  }

  const payload = base64UrlDecode(payloadSegment);
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === 'number' && payload.exp <= now) {
    throw new Error('Token expired');
  }

  return payload;
}
