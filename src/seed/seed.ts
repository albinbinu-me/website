import { content } from '@/content/site';
import { sampleOffers, sampleProducts } from '@/data/sample-catalog';
import { hashPassword } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

export async function seedDatabase() {
  // 1. Seed default Admin and Editor accounts only when portal_users is empty
  const usersCount = await dbQuery<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM portal_users',
  );
  if (Number(usersCount.rows[0]?.count ?? 0) === 0) {
    await dbQuery(
      'INSERT INTO portal_users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      ['Mall of Decor Admin', 'admin@mallofdecor.in', hashPassword('ChangeMeAdmin!2026'), 'admin'],
    );
    await dbQuery(
      'INSERT INTO portal_users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [
        'Mall of Decor Editor',
        'editor@mallofdecor.in',
        hashPassword('ChangeMeEditor!2026'),
        'editor',
      ],
    );
    console.log(
      'Seeded portal users (PBKDF2-SHA256): admin@mallofdecor.in and editor@mallofdecor.in',
    );
  }

  // 2. Seed Categories (14)
  for (const cat of content.categories) {
    await dbQuery(
      `INSERT INTO portal_categories (name, slug, description, image_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO NOTHING`,
      [cat.name, cat.slug, cat.description, cat.image, cat.order],
    );
  }

  // 3. Seed Brands (5)
  for (let idx = 0; idx < content.brands.length; idx += 1) {
    const brand = content.brands[idx];
    if (!brand) {
      continue;
    }
    await dbQuery(
      `INSERT INTO portal_brands (name, slug, tagline, image_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO NOTHING`,
      [brand.name, brand.slug, brand.tagline, brand.image, idx + 1],
    );
  }

  // 4. Seed Products (11)
  for (const prod of sampleProducts) {
    await dbQuery(
      `INSERT INTO portal_products
         (name, slug, category_slug, brand_name, images_json, short_description, description, specs_json, price, mrp, featured, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8::jsonb, $9, $10, $11, $12)
       ON CONFLICT (slug) DO NOTHING`,
      [
        prod.name,
        prod.slug,
        prod.categorySlug,
        prod.brandName,
        JSON.stringify(prod.images),
        prod.shortDescription,
        prod.description,
        JSON.stringify(prod.specs),
        prod.price ?? null,
        prod.mrp ?? null,
        prod.featured,
        prod.status,
      ],
    );
  }

  // 5. Seed Offers (2 active + 1 expired)
  for (const offer of sampleOffers) {
    await dbQuery(
      `INSERT INTO portal_offers
         (title, slug, subtitle, badge, desktop_banner, mobile_banner, start_date, end_date, linked_product_slugs_json, cta_label, cta_link)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11)
       ON CONFLICT (slug) DO NOTHING`,
      [
        offer.title,
        offer.slug,
        offer.subtitle,
        offer.badge,
        offer.desktopBanner,
        offer.mobileBanner,
        offer.startDate,
        offer.endDate,
        JSON.stringify(offer.linkedProductSlugs),
        offer.ctaLabel,
        offer.ctaHref,
      ],
    );
  }

  // 6. Seed Primary Showroom
  const showroomCount = await dbQuery<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM portal_showrooms',
  );
  if (Number(showroomCount.rows[0]?.count ?? 0) === 0) {
    await dbQuery(
      `INSERT INTO portal_showrooms (name, address, phone, whatsapp_digits, hours, map_link, is_primary)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        'Mall of Decor — Nellikode Showroom',
        content.contact.addressLine1,
        content.contact.phoneDisplay,
        content.contact.whatsappDigits,
        content.contact.hoursValue,
        content.contact.mapUrl,
        true,
      ],
    );
  }

  // 7. Seed Site Settings
  await dbQuery(
    `INSERT INTO portal_site_settings (id, hero_slides_json, featured_title, featured_subtitle)
     VALUES (1, $1::jsonb, $2, $3)
     ON CONFLICT (id) DO NOTHING`,
    [
      JSON.stringify(content.hero.slides),
      content.home.featuredTitle,
      content.home.featuredSubtitle,
    ],
  );

  console.log('Mall of Decor custom portal PostgreSQL seeding complete.');
}
