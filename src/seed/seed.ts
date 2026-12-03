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

  // 2. Seed/Sync Categories (19)
  for (const cat of content.categories) {
    await dbQuery(
      `INSERT INTO portal_categories (name, slug, description, image_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO UPDATE
       SET name = EXCLUDED.name,
           sort_order = EXCLUDED.sort_order,
           image_url = CASE WHEN portal_categories.image_url LIKE '/images/placeholders/%' THEN EXCLUDED.image_url ELSE portal_categories.image_url END,
           description = CASE WHEN portal_categories.description = '' THEN EXCLUDED.description ELSE portal_categories.description END`,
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

  // 4. Remove retired sample slugs renamed to match showroom photography, then batch upsert
  const retiredSlugs = [
    'seven-running-horses-vastu-framed-art',
    'nordic-arch-terracotta-abstract-set',
    'bush-plant-bougainvillea-bloom-pot',
    'royal-metal-rickshaw-auto-collectible',
    'matte-white-ceramic-table-planter-gold-stand',
    'crimson-velvet-rose-wedding-bouquet',
    'cherry-blossom-pink-branch-stem-bundle',
    'minimalist-white-lotus-bowl-desk-fountain',
    'pleated-linen-ceramic-bedside-lamp',
    'fluted-terracotta-fabric-bedside-lamp-pair',
    'travertine-brass-living-table-lamp',
    'brushed-gold-dome-mushroom-table-lamp',
    'moroccan-brass-filigree-lantern-table-lamp',
    'smoked-glass-brass-candle-holder-trio',
    'brushed-gold-galloping-horse-table-sculpture',
    'crystal-lotus-tealight-centerpiece-bowl',
    'ceramic-infinity-knot-tabletop-accent',
    'teak-wood-carved-mandala-wall-relief',
    'carved-wood-tree-of-life-wall-frame',
    'hand-turned-acacia-pillar-candle-stands',
  ];
  await dbQuery('DELETE FROM portal_products WHERE slug = ANY($1::text[])', [retiredSlugs]);

  const productsPayload = sampleProducts.map((prod) => ({
    name: prod.name,
    slug: prod.slug,
    category_slug: prod.categorySlug,
    sub_category: prod.subCategory ?? '',
    brand_name: prod.brandName,
    images_json: prod.images,
    short_description: prod.shortDescription,
    description: prod.description,
    specs_json: prod.specs,
    price: prod.price ?? null,
    mrp: prod.mrp ?? null,
    featured: prod.featured,
    status: prod.status,
  }));

  await dbQuery(
    `INSERT INTO portal_products
       (name, slug, category_slug, sub_category, brand_name, images_json, short_description, description, specs_json, price, mrp, featured, status)
     SELECT
       x.name,
       x.slug,
       x.category_slug,
       COALESCE(x.sub_category, ''),
       COALESCE(x.brand_name, ''),
       COALESCE(x.images_json, '[]'::jsonb),
       x.short_description,
       COALESCE(x.description, ''),
       COALESCE(x.specs_json, '[]'::jsonb),
       x.price,
       x.mrp,
       COALESCE(x.featured, FALSE),
       COALESCE(x.status, 'available')
     FROM jsonb_to_recordset($1::jsonb) AS x(
       name text,
       slug text,
       category_slug text,
       sub_category text,
       brand_name text,
       images_json jsonb,
       short_description text,
       description text,
       specs_json jsonb,
       price integer,
       mrp integer,
       featured boolean,
       status text
     )
     ON CONFLICT (slug) DO UPDATE
     SET sub_category = CASE WHEN portal_products.sub_category = '' THEN EXCLUDED.sub_category ELSE portal_products.sub_category END,
         category_slug = EXCLUDED.category_slug,
         name = EXCLUDED.name,
         short_description = EXCLUDED.short_description,
         description = EXCLUDED.description,
         images_json = CASE WHEN portal_products.images_json::text LIKE '%/api/media/%' THEN portal_products.images_json ELSE EXCLUDED.images_json END`,
    [JSON.stringify(productsPayload)],
  );

  // 5. Seed/Refresh sample Offer banners
  for (const offer of sampleOffers) {
    await dbQuery(
      `INSERT INTO portal_offers
         (title, slug, subtitle, badge, desktop_banner, mobile_banner, start_date, end_date, linked_product_slugs_json, cta_label, cta_link)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11)
       ON CONFLICT (slug) DO UPDATE
       SET title = CASE WHEN portal_offers.title ILIKE '%Nellikode%' THEN EXCLUDED.title ELSE portal_offers.title END,
           subtitle = CASE WHEN portal_offers.subtitle ILIKE '%Nellikode%' THEN EXCLUDED.subtitle ELSE portal_offers.subtitle END,
           desktop_banner = CASE WHEN portal_offers.desktop_banner LIKE '/api/media/%' THEN portal_offers.desktop_banner ELSE EXCLUDED.desktop_banner END,
           mobile_banner = CASE WHEN portal_offers.mobile_banner LIKE '/api/media/%' THEN portal_offers.mobile_banner ELSE EXCLUDED.mobile_banner END,
           linked_product_slugs_json = EXCLUDED.linked_product_slugs_json`,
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

  // 6. Seed/Clean Primary Showroom location to Mavoor Road - Kottoli Kozhikode
  const showroomCount = await dbQuery<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM portal_showrooms',
  );
  if (Number(showroomCount.rows[0]?.count ?? 0) === 0) {
    await dbQuery(
      `INSERT INTO portal_showrooms (name, address, phone, whatsapp_digits, hours, map_link, is_primary)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        'Mall of Decor — Mavoor Road - Kottoli Kozhikode',
        content.contact.addressLine1,
        content.contact.phoneDisplay,
        content.contact.whatsappDigits,
        content.contact.hoursValue,
        content.contact.mapUrl,
        true,
      ],
    );
  } else {
    await dbQuery(
      `UPDATE portal_showrooms
       SET name = CASE WHEN name ILIKE '%Nellikode%' OR name LIKE '%PLACEHOLDER%' THEN $4 ELSE name END,
           address = CASE WHEN address ILIKE '%Nellikode%' OR address LIKE '%PLACEHOLDER%' OR address = 'Kottoli, Kozhikode (Calicut), Kerala' THEN $1 ELSE address END,
           phone = CASE WHEN phone LIKE '%PLACEHOLDER%' THEN $2 ELSE phone END,
           hours = CASE WHEN hours LIKE '%PLACEHOLDER%' OR hours LIKE '%8:30%' THEN $3 ELSE hours END`,
      [
        content.contact.addressLine1,
        content.contact.phoneDisplay,
        content.contact.hoursValue,
        'Mall of Decor — Mavoor Road - Kottoli Kozhikode',
      ],
    );
  }

  // 7. Seed Site Settings (replace any legacy Nellikode slide text on conflict)
  await dbQuery(
    `INSERT INTO portal_site_settings (id, hero_slides_json, featured_title, featured_subtitle)
     VALUES (1, $1::jsonb, $2, $3)
     ON CONFLICT (id) DO UPDATE
     SET hero_slides_json = CASE
       WHEN portal_site_settings.hero_slides_json::text ILIKE '%Nellikode%'
         OR portal_site_settings.hero_slides_json::text NOT LIKE '%/api/media/%'
       THEN EXCLUDED.hero_slides_json
       ELSE portal_site_settings.hero_slides_json
     END`,
    [
      JSON.stringify(content.hero.slides),
      content.home.featuredTitle,
      content.home.featuredSubtitle,
    ],
  );

  console.log(
    `Mall of Decor database seeded with ${sampleProducts.length} products across ${content.categories.length} categories.`,
  );
}
