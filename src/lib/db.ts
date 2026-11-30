import dns from 'node:dns';
import net from 'node:net';
import { Pool, type PoolConfig, type QueryResult, type QueryResultRow } from 'pg';

declare global {
  var __modPgPool: Pool | undefined;
  var __modSchemaPromise: Promise<void> | undefined;
}

const dnsCache = new Map<string, { addresses: string[]; expiresAt: number }>();

function resolveViaPublicDns(
  hostname: string,
  options: dns.LookupOneOptions | dns.LookupAllOptions,
  callback: (err: NodeJS.ErrnoException | null, address: unknown, family?: number) => void,
  fallbackErr: NodeJS.ErrnoException | null,
): void {
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now() && cached.addresses[0]) {
    if ('all' in options && options.all) {
      callback(
        null,
        cached.addresses.map((addr) => ({ address: addr, family: 4 })),
      );
    } else {
      callback(null, cached.addresses[0], 4);
    }
    return;
  }

  const resolver = new dns.Resolver();
  resolver.setServers(['1.1.1.1', '8.8.8.8']);
  resolver.resolve4(hostname, (resolveErr, addresses) => {
    if (!resolveErr && addresses[0]) {
      dnsCache.set(hostname, { addresses, expiresAt: Date.now() + 60_000 });
      if ('all' in options && options.all) {
        callback(
          null,
          addresses.map((addr) => ({ address: addr, family: 4 })),
        );
      } else {
        callback(null, addresses[0], 4);
      }
      return;
    }
    callback(fallbackErr ?? resolveErr, '');
  });
}

function resolveWithFallback(
  hostname: string,
  options: dns.LookupOneOptions | dns.LookupAllOptions,
  callback: (err: NodeJS.ErrnoException | null, address: unknown, family?: number) => void,
): void {
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now() && cached.addresses[0]) {
    resolveViaPublicDns(hostname, options, callback, null);
    return;
  }

  let settled = false;
  const timer = setTimeout(() => {
    if (settled) {
      return;
    }
    settled = true;
    resolveViaPublicDns(
      hostname,
      options,
      callback,
      new Error(`DNS lookup timeout for ${hostname}`),
    );
  }, 1200);

  dns.lookup(hostname, options, (err, address, family) => {
    if (settled) {
      return;
    }
    clearTimeout(timer);
    settled = true;
    if (!err) {
      callback(null, address, family);
      return;
    }
    resolveViaPublicDns(hostname, options, callback, err);
  });
}

function createDnsAwareStream(): net.Socket {
  const socket = new net.Socket();
  const originalConnect = socket.connect.bind(socket);

  const patchedConnect = function (this: net.Socket, ...args: unknown[]): net.Socket {
    if (typeof args[0] === 'number' && typeof args[1] === 'string' && !net.isIP(args[1])) {
      const port = args[0];
      const host = args[1];
      return originalConnect({
        port,
        host,
        lookup: (hostname, opts, cb) => {
          resolveWithFallback(
            hostname,
            opts,
            cb as (err: NodeJS.ErrnoException | null, address: unknown, family?: number) => void,
          );
        },
      });
    }
    return (originalConnect as (...a: unknown[]) => net.Socket)(...args);
  };

  socket.connect = patchedConnect as net.Socket['connect'];
  return socket;
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URI;
  if (!connectionString) {
    throw new Error('DATABASE_URI environment variable is not configured.');
  }

  if (!globalThis.__modPgPool) {
    const config: PoolConfig & { stream?: () => net.Socket } = {
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 20_000,
      stream: createDnsAwareStream,
    };
    globalThis.__modPgPool = new Pool(config);
  }

  return globalThis.__modPgPool;
}

export async function ensureSchema(): Promise<void> {
  if (!globalThis.__modSchemaPromise) {
    const pool = getPool();
    globalThis.__modSchemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_users (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('admin', 'editor')) DEFAULT 'editor',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_categories (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          description TEXT NOT NULL DEFAULT '',
          image_url TEXT NOT NULL DEFAULT '',
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_brands (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          tagline TEXT NOT NULL DEFAULT '',
          image_url TEXT NOT NULL DEFAULT '',
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_products (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          category_slug TEXT NOT NULL,
          sub_category TEXT NOT NULL DEFAULT '',
          brand_name TEXT NOT NULL DEFAULT '',
          images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          short_description TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          specs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          price INTEGER,
          mrp INTEGER,
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          status TEXT NOT NULL CHECK (status IN ('available', 'sold_out')) DEFAULT 'available',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_offers (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          subtitle TEXT NOT NULL DEFAULT '',
          badge TEXT NOT NULL DEFAULT '',
          desktop_banner TEXT NOT NULL DEFAULT '',
          mobile_banner TEXT NOT NULL DEFAULT '',
          start_date TIMESTAMPTZ NOT NULL,
          end_date TIMESTAMPTZ NOT NULL,
          linked_product_slugs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          cta_label TEXT NOT NULL,
          cta_link TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_showrooms (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          address TEXT NOT NULL,
          phone TEXT NOT NULL,
          whatsapp_digits TEXT NOT NULL DEFAULT '',
          hours TEXT NOT NULL,
          map_link TEXT NOT NULL,
          is_primary BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_enquiries (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT NOT NULL,
          message TEXT NOT NULL,
          product_name TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL CHECK (status IN ('new', 'contacted', 'closed')) DEFAULT 'new',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_site_settings (
          id INTEGER PRIMARY KEY DEFAULT 1,
          hero_slides_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          featured_title TEXT NOT NULL DEFAULT '',
          featured_subtitle TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_media (
          id SERIAL PRIMARY KEY,
          filename TEXT NOT NULL UNIQUE,
          mime_type TEXT NOT NULL,
          size_bytes INTEGER NOT NULL,
          url TEXT NOT NULL,
          alt TEXT NOT NULL DEFAULT '',
          data BYTEA,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_visitor_logs (
          id SERIAL PRIMARY KEY,
          ip TEXT NOT NULL,
          host TEXT NOT NULL DEFAULT '',
          method TEXT NOT NULL DEFAULT 'GET',
          path TEXT NOT NULL,
          event_type TEXT NOT NULL DEFAULT 'page_visit',
          status_code INTEGER NOT NULL DEFAULT 200,
          user_agent TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_portal_visitor_logs_created_at
          ON portal_visitor_logs (created_at DESC);

        CREATE TABLE IF NOT EXISTS portal_blocked_ips (
          id SERIAL PRIMARY KEY,
          ip TEXT NOT NULL UNIQUE,
          reason TEXT NOT NULL DEFAULT '',
          blocked_until TIMESTAMPTZ NOT NULL,
          created_by TEXT NOT NULL DEFAULT 'admin',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_allowed_ips (
          id SERIAL PRIMARY KEY,
          ip TEXT NOT NULL UNIQUE,
          label TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE portal_products ADD COLUMN IF NOT EXISTS sub_category TEXT NOT NULL DEFAULT '';
        ALTER TABLE portal_media ADD COLUMN IF NOT EXISTS data BYTEA;
      `);
    })().catch((err) => {
      globalThis.__modSchemaPromise = undefined;
      throw err;
    });
  }

  await globalThis.__modSchemaPromise;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  try {
    await ensureSchema();
    return await getPool().query<T>(sql, params);
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    const msg = error instanceof Error ? error.message : '';
    const isTransient =
      code === 'ECONNRESET' ||
      code === 'ETIMEDOUT' ||
      code === 'ENOTFOUND' ||
      msg.includes('Connection terminated') ||
      msg.includes('timeout');
    if (!isTransient) {
      throw error;
    }
    await ensureSchema();
    return await getPool().query<T>(sql, params);
  }
}
