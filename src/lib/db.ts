import dns from 'node:dns';
import net from 'node:net';
import { Pool, type PoolClient, type PoolConfig, type QueryResult, type QueryResultRow } from 'pg';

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
      connectionTimeoutMillis: 15_000,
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

        CREATE TABLE IF NOT EXISTS portal_admin_sessions (
          id SERIAL PRIMARY KEY,
          session_id TEXT NOT NULL UNIQUE,
          user_id INTEGER NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
          ip_hash TEXT NOT NULL DEFAULT '',
          user_agent TEXT NOT NULL DEFAULT '',
          last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL,
          revoked_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_portal_admin_sessions_user
          ON portal_admin_sessions (user_id, revoked_at, last_active_at DESC);

        CREATE TABLE IF NOT EXISTS portal_customers (
          id SERIAL PRIMARY KEY,
          firebase_uid TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL DEFAULT '',
          email TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          phone_digits TEXT NOT NULL DEFAULT '',
          photo_url TEXT NOT NULL DEFAULT '',
          password_hash TEXT NOT NULL DEFAULT '',
          auth_provider TEXT NOT NULL DEFAULT 'google',
          whatsapp_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
          default_address_line TEXT NOT NULL DEFAULT '',
          default_city TEXT NOT NULL DEFAULT 'Kozhikode',
          default_state TEXT NOT NULL DEFAULT 'Kerala',
          default_pincode TEXT NOT NULL DEFAULT '',
          default_address_meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
          last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS portal_customer_resets (
          id SERIAL PRIMARY KEY,
          email TEXT NOT NULL,
          code_hash TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_portal_customer_resets_email
          ON portal_customer_resets (email, created_at DESC);

        CREATE TABLE IF NOT EXISTS portal_product_reviews (
          id SERIAL PRIMARY KEY,
          product_id INTEGER,
          product_slug TEXT NOT NULL,
          customer_id INTEGER NOT NULL REFERENCES portal_customers(id) ON DELETE CASCADE,
          customer_name TEXT NOT NULL,
          rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
          title TEXT NOT NULL DEFAULT '',
          comment TEXT NOT NULL,
          verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
          status TEXT NOT NULL CHECK (status IN ('published', 'hidden')) DEFAULT 'published',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (product_slug, customer_id)
        );

        CREATE INDEX IF NOT EXISTS idx_portal_product_reviews_slug
          ON portal_product_reviews (product_slug, status, created_at DESC);

        CREATE TABLE IF NOT EXISTS portal_customer_activities (
          id SERIAL PRIMARY KEY,
          customer_id INTEGER REFERENCES portal_customers(id) ON DELETE SET NULL,
          anon_session_id TEXT NOT NULL DEFAULT '',
          event_type TEXT NOT NULL,
          product_slug TEXT NOT NULL DEFAULT '',
          category_slug TEXT NOT NULL DEFAULT '',
          search_query TEXT NOT NULL DEFAULT '',
          meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
          ip TEXT NOT NULL DEFAULT '',
          user_agent TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_portal_customer_activities_customer
          ON portal_customer_activities (customer_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_portal_customer_activities_created
          ON portal_customer_activities (created_at DESC);

        CREATE TABLE IF NOT EXISTS portal_orders (
          id SERIAL PRIMARY KEY,
          order_number TEXT NOT NULL UNIQUE,
          order_token TEXT NOT NULL,
          customer_id INTEGER REFERENCES portal_customers(id) ON DELETE SET NULL,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          customer_email TEXT NOT NULL DEFAULT '',
          address_line TEXT NOT NULL DEFAULT '',
          city TEXT NOT NULL DEFAULT '',
          state TEXT NOT NULL DEFAULT 'Kerala',
          pincode TEXT NOT NULL DEFAULT '',
          notes TEXT NOT NULL DEFAULT '',
          delivery_method TEXT NOT NULL DEFAULT 'showroom_pickup',
          payment_method TEXT NOT NULL DEFAULT 'razorpay',
          payment_status TEXT NOT NULL DEFAULT 'pending',
          order_status TEXT NOT NULL CHECK (order_status IN ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')) DEFAULT 'pending',
          subtotal_inr INTEGER NOT NULL,
          shipping_inr INTEGER NOT NULL DEFAULT 0,
          total_inr INTEGER NOT NULL,
          stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
          razorpay_order_id TEXT NOT NULL DEFAULT '',
          razorpay_payment_id TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_portal_orders_created_at
          ON portal_orders (created_at DESC);

        CREATE TABLE IF NOT EXISTS portal_order_items (
          id SERIAL PRIMARY KEY,
          order_id INTEGER NOT NULL REFERENCES portal_orders(id) ON DELETE CASCADE,
          product_id INTEGER,
          product_slug TEXT NOT NULL,
          product_name TEXT NOT NULL,
          image_url TEXT NOT NULL DEFAULT '',
          unit_price_inr INTEGER NOT NULL,
          quantity INTEGER NOT NULL,
          line_total_inr INTEGER NOT NULL
        );

        ALTER TABLE portal_products ADD COLUMN IF NOT EXISTS sub_category TEXT NOT NULL DEFAULT '';
        ALTER TABLE portal_products ADD COLUMN IF NOT EXISTS stock_qty INTEGER NOT NULL DEFAULT 15;
        ALTER TABLE portal_media ADD COLUMN IF NOT EXISTS data BYTEA;
        ALTER TABLE portal_customers ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '';
        ALTER TABLE portal_customers ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'google';
        ALTER TABLE portal_customers ADD COLUMN IF NOT EXISTS phone_digits TEXT NOT NULL DEFAULT '';
        ALTER TABLE portal_customers ADD COLUMN IF NOT EXISTS whatsapp_opt_in BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE portal_customers ADD COLUMN IF NOT EXISTS default_address_meta_json JSONB NOT NULL DEFAULT '{}'::jsonb;
        ALTER TABLE portal_customers DROP CONSTRAINT IF EXISTS portal_customers_email_key;
        CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_customers_unique_email
          ON portal_customers (LOWER(email)) WHERE email <> '';
        CREATE UNIQUE INDEX IF NOT EXISTS idx_portal_customers_unique_phone
          ON portal_customers (phone_digits) WHERE phone_digits <> '';
        ALTER TABLE portal_orders ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES portal_customers(id) ON DELETE SET NULL;
        ALTER TABLE portal_orders ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN NOT NULL DEFAULT FALSE;
        CREATE INDEX IF NOT EXISTS idx_portal_orders_customer_id ON portal_orders (customer_id);
        ALTER TABLE portal_orders DROP CONSTRAINT IF EXISTS portal_orders_delivery_method_check;
        ALTER TABLE portal_orders DROP CONSTRAINT IF EXISTS portal_orders_payment_method_check;
        ALTER TABLE portal_orders DROP CONSTRAINT IF EXISTS portal_orders_payment_status_check;
        ALTER TABLE portal_orders ALTER COLUMN delivery_method SET DEFAULT 'showroom_pickup';
        ALTER TABLE portal_orders ALTER COLUMN payment_method SET DEFAULT 'razorpay';
      `);
    })().catch((err) => {
      globalThis.__modSchemaPromise = undefined;
      throw err;
    });
  }

  await globalThis.__modSchemaPromise;
}

export async function dbTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {
      // Ignore rollback errors
    });
    throw error;
  } finally {
    client.release();
  }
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
      code === 'ECONNRESET' || msg.includes('Connection terminated') || msg.includes('timeout');
    if (!isTransient) {
      throw error;
    }
    await ensureSchema();
    return await getPool().query<T>(sql, params);
  }
}
