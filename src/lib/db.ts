import { Pool, type QueryResult, type QueryResultRow } from 'pg';

declare global {
  var __modPgPool: Pool | undefined;
  var __modSchemaPromise: Promise<void> | undefined;
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URI;
  if (!connectionString) {
    throw new Error('DATABASE_URI environment variable is not configured.');
  }

  if (!globalThis.__modPgPool) {
    globalThis.__modPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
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
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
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
  await ensureSchema();
  return getPool().query<T>(sql, params);
}
