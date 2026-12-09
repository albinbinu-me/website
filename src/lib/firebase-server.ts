import crypto from 'node:crypto';

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCacheEntry {
  certs: Record<string, string>;
  expiresAt: number;
}

declare global {
  var __modFirebaseCertCache: CertCacheEntry | undefined;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  phoneNumber: string;
  phoneDigits: string;
  provider: 'google' | 'phone';
  name: string;
  picture: string;
}

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export function getFirebasePublicClientConfig(): FirebaseWebConfig | null {
  const apiKey =
    process.env.FIREBASE_API_KEY?.trim() || process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '';
  const authDomain =
    process.env.FIREBASE_AUTH_DOMAIN?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ||
    '';
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    '';
  const storageBucket =
    process.env.FIREBASE_STORAGE_BUCKET?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
    '';
  const messagingSenderId =
    process.env.FIREBASE_MESSAGING_SENDER_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
    '';
  const appId =
    process.env.FIREBASE_APP_ID?.trim() || process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '';

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  };
}

export function getFirebaseServerConfig(): { enabled: boolean; projectId: string } {
  const cfg = getFirebasePublicClientConfig();
  return {
    enabled: Boolean(cfg),
    projectId: cfg?.projectId ?? '',
  };
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) {
    return 3600;
  }
  const match = cacheControl.match(/max-age=(\d+)/i);
  const parsed = match ? Number(match[1]) : 3600;
  return Number.isFinite(parsed) && parsed > 60 ? parsed : 3600;
}

async function fetchFirebaseCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  const cached = globalThis.__modFirebaseCertCache;
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.certs;
  }

  const res = await fetch(FIREBASE_CERTS_URL, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Unable to fetch Google Firebase verification keys.');
  }

  const certs = (await res.json()) as Record<string, string>;
  const ttlMs = parseMaxAgeSeconds(res.headers.get('cache-control')) * 1000;
  globalThis.__modFirebaseCertCache = {
    certs,
    expiresAt: now + ttlMs,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

interface FirebaseJwtHeader {
  alg?: string;
  kid?: string;
}

interface FirebaseJwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  phone_number?: string;
  name?: string;
  picture?: string;
  firebase?: {
    sign_in_provider?: string;
  };
}

/**
 * Cryptographically verifies a Firebase Auth ID token using Google's x509 public certificates.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  const { enabled, projectId } = getFirebaseServerConfig();
  if (!enabled || !projectId) {
    throw new Error('Firebase Google verification is not configured on the server.');
  }

  const parts = idToken.trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid Firebase ID token format.');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) {
    throw new Error('Malformed Firebase ID token.');
  }

  const header = decodeBase64UrlJson<FirebaseJwtHeader>(headerB64);
  const payload = decodeBase64UrlJson<FirebaseJwtPayload>(payloadB64);
  if (!header || !payload || header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported or missing Firebase token header.');
  }

  let certs = await fetchFirebaseCerts(false);
  let certPem = certs[header.kid];
  if (!certPem) {
    certs = await fetchFirebaseCerts(true);
    certPem = certs[header.kid];
  }
  if (!certPem) {
    throw new Error('Google signing certificate was not found for this token.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureOk = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
  if (!signatureOk) {
    throw new Error('Firebase token signature verification failed.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) {
    throw new Error('Firebase token audience mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Firebase token issuer mismatch.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Google sign-in session expired. Please sign in again.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Firebase token issued-at time is invalid.');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) {
    throw new Error('Firebase token auth_time is invalid.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) {
    throw new Error('Firebase user subject is invalid.');
  }
  const rawPhone = typeof payload.phone_number === 'string' ? payload.phone_number.trim() : '';
  const digits = rawPhone.replace(/\D/g, '');
  const normalizedPhoneDigits = digits.length >= 10 ? digits.slice(-10) : '';
  const hasVerifiedEmail = Boolean(
    payload.email && payload.email.includes('@') && payload.email_verified === true,
  );

  if (!hasVerifiedEmail && !normalizedPhoneDigits) {
    throw new Error('Please verify with a Google account or a valid mobile OTP before continuing.');
  }

  const normalizedEmail =
    hasVerifiedEmail && payload.email ? payload.email.trim().toLowerCase() : '';
  const signInProvider =
    payload.firebase?.sign_in_provider === 'phone' || !hasVerifiedEmail ? 'phone' : 'google';
  const defaultLabel =
    signInProvider === 'phone' && normalizedPhoneDigits
      ? `Customer ${normalizedPhoneDigits.slice(-4)}`
      : normalizedEmail.split('@')[0] || 'Customer';
  const displayName = (typeof payload.name === 'string' && payload.name.trim()) || defaultLabel;

  return {
    uid: payload.sub.trim(),
    email: normalizedEmail,
    phoneNumber: rawPhone.slice(0, 24),
    phoneDigits: normalizedPhoneDigits,
    provider: signInProvider,
    name: displayName.slice(0, 80),
    picture: typeof payload.picture === 'string' ? payload.picture.trim().slice(0, 500) : '',
  };
}
