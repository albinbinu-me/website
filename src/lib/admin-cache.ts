import crypto from 'node:crypto';

interface CachedAdminPayload {
  expiresAt: number;
  etag: string;
  data: unknown;
}

declare global {
  var __modAdminOverviewCache: Map<string, CachedAdminPayload> | undefined;
  var __modAdminCacheVersion: number | undefined;
}

const ADMIN_CACHE_TTL_MS = 45_000;

function getCacheStore(): Map<string, CachedAdminPayload> {
  if (!globalThis.__modAdminOverviewCache) {
    globalThis.__modAdminOverviewCache = new Map();
  }
  return globalThis.__modAdminOverviewCache;
}

export function getAdminCacheVersion(): number {
  if (!globalThis.__modAdminCacheVersion) {
    globalThis.__modAdminCacheVersion = 1;
  }
  return globalThis.__modAdminCacheVersion;
}

export function invalidateAdminCache(): void {
  globalThis.__modAdminCacheVersion = getAdminCacheVersion() + 1;
  globalThis.__modAdminOverviewCache?.clear();
}

export function getCachedAdminOverview(cacheKey: string): CachedAdminPayload | null {
  const entry = getCacheStore().get(cacheKey);
  if (!entry || entry.expiresAt <= Date.now()) {
    getCacheStore().delete(cacheKey);
    return null;
  }
  return entry;
}

export function setCachedAdminOverview(cacheKey: string, data: unknown): CachedAdminPayload {
  const version = getAdminCacheVersion();
  const payloadHash = crypto
    .createHash('sha1')
    .update(JSON.stringify(data))
    .digest('hex')
    .slice(0, 16);
  const etag = `"mod-admin-v${version}-${payloadHash}"`;
  const entry: CachedAdminPayload = {
    expiresAt: Date.now() + ADMIN_CACHE_TTL_MS,
    etag,
    data,
  };
  getCacheStore().set(cacheKey, entry);
  return entry;
}
