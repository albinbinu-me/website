import path from 'node:path';
import config from '@payload-config';
import { getPayload, type Payload } from 'payload';
import { content } from '@/content/site';
import { sampleOffers, sampleProducts } from '@/data/sample-catalog';

async function ensureMedia(
  payload: Payload,
  relativePublicPath: string,
  alt: string,
): Promise<number | string> {
  const filename = path.basename(relativePublicPath);
  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
  });

  if (existing.docs[0]) {
    return existing.docs[0].id;
  }

  const normalized = relativePublicPath.replace(/^\/+/, '');
  const fullPath = path.resolve(process.cwd(), 'public', normalized);

  const created = await payload.create({
    collection: 'media',
    filePath: fullPath,
    data: { alt },
    context: { disableRevalidate: true },
  });

  return created.id;
}

export async function seedDatabase() {
  const payload = await getPayload({ config });

  // 1. Seed default Admin and Editor accounts only when no users exist yet
  const usersCount = await payload.count({ collection: 'users' });
  if (usersCount.totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: {
        name: 'Mall of Decor Admin',
        email: 'admin@mallofdecor.in',
        password: 'ChangeMeAdmin!2026',
        role: 'admin',
      },
      context: { disableRevalidate: true },
    });

    await payload.create({
      collection: 'users',
      data: {
        name: 'Mall of Decor Editor',
        email: 'editor@mallofdecor.in',
        password: 'ChangeMeEditor!2026',
        role: 'editor',
      },
      context: { disableRevalidate: true },
    });
    console.log('Seeded default users: admin@mallofdecor.in and editor@mallofdecor.in');
  }

  // 2. Seed Media for uploaded product photos and offer banners
  const mediaIdByPublicPath = new Map<string, number | string>();

  for (const cat of content.categories) {
    if (!cat.isPlaceholder) {
      const id = await ensureMedia(payload, cat.image, cat.imageAlt);
      mediaIdByPublicPath.set(cat.image, id);
    }
  }

  for (const prod of sampleProducts) {
    for (const img of prod.images) {
      if (!mediaIdByPublicPath.has(img.url)) {
        const id = await ensureMedia(payload, img.url, img.alt);
        mediaIdByPublicPath.set(img.url, id);
      }
    }
  }

  const desktopOfferBannerId = await ensureMedia(
    payload,
    '/images/placeholders/offer-banner-desktop.svg',
    'Showroom seasonal offer desktop banner placeholder',
  );
  const mobileOfferBannerId = await ensureMedia(
    payload,
    '/images/placeholders/offer-banner-mobile.svg',
    'Showroom seasonal offer mobile banner placeholder',
  );

  // 3. Seed Categories (14)
  const categoryIdBySlug = new Map<string, number | string>();
  for (const cat of content.categories) {
    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: cat.slug } },
      limit: 1,
    });

    const uploadedId = mediaIdByPublicPath.get(cat.image);
    const data = {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      ...(uploadedId ? { image: uploadedId } : {}),
      fallbackImagePath: cat.image,
      order: cat.order,
    };

    if (existing.docs[0]) {
      categoryIdBySlug.set(cat.slug, existing.docs[0].id);
    } else {
      const created = await payload.create({
        collection: 'categories',
        data,
        context: { disableRevalidate: true },
      });
      categoryIdBySlug.set(cat.slug, created.id);
    }
  }

  // 4. Seed Brands (5)
  const brandIdByName = new Map<string, number | string>();
  for (let idx = 0; idx < content.brands.length; idx += 1) {
    const brand = content.brands[idx];
    if (!brand) {
      continue;
    }
    const existing = await payload.find({
      collection: 'brands',
      where: { slug: { equals: brand.slug } },
      limit: 1,
    });
    if (existing.docs[0]) {
      brandIdByName.set(brand.name, existing.docs[0].id);
    } else {
      const created = await payload.create({
        collection: 'brands',
        data: {
          name: brand.name,
          slug: brand.slug,
          tagline: brand.tagline,
          fallbackImagePath: brand.image,
          order: idx + 1,
        },
        context: { disableRevalidate: true },
      });
      brandIdByName.set(brand.name, created.id);
    }
  }

  // 5. Seed Products (11)
  const productIdBySlug = new Map<string, number | string>();
  for (const prod of sampleProducts) {
    const existing = await payload.find({
      collection: 'products',
      where: { slug: { equals: prod.slug } },
      limit: 1,
    });

    if (existing.docs[0]) {
      productIdBySlug.set(prod.slug, existing.docs[0].id);
      continue;
    }

    const categoryId = categoryIdBySlug.get(prod.categorySlug);
    if (!categoryId) {
      continue;
    }
    const brandId = brandIdByName.get(prod.brandName);
    const images = prod.images
      .map((img) => {
        const mediaId = mediaIdByPublicPath.get(img.url);
        return mediaId ? { image: mediaId } : null;
      })
      .filter((entry): entry is { image: number | string } => entry !== null);

    const created = await payload.create({
      collection: 'products',
      data: {
        name: prod.name,
        slug: prod.slug,
        category: categoryId,
        ...(brandId ? { brand: brandId } : {}),
        images,
        shortDescription: prod.shortDescription,
        description: prod.description,
        specs: prod.specs,
        price: prod.price,
        mrp: prod.mrp,
        featured: prod.featured,
        status: prod.status,
      },
      context: { disableRevalidate: true },
    });
    productIdBySlug.set(prod.slug, created.id);
  }

  // 6. Seed Offers (2 active + 1 expired)
  for (const offer of sampleOffers) {
    const existing = await payload.find({
      collection: 'offers',
      where: { slug: { equals: offer.slug } },
      limit: 1,
    });
    if (existing.docs[0]) {
      continue;
    }

    const linkedProducts = offer.linkedProductSlugs
      .map((slug) => productIdBySlug.get(slug))
      .filter((id): id is number | string => Boolean(id));

    await payload.create({
      collection: 'offers',
      data: {
        title: offer.title,
        slug: offer.slug,
        subtitle: offer.subtitle,
        badge: offer.badge,
        desktopBanner: desktopOfferBannerId,
        mobileBanner: mobileOfferBannerId,
        startDate: offer.startDate,
        endDate: offer.endDate,
        linkedProducts,
        ctaLabel: offer.ctaLabel,
        ctaLink: offer.ctaHref,
      },
      context: { disableRevalidate: true },
    });
  }

  // 7. Seed Primary Showroom
  const showroomsCount = await payload.count({ collection: 'showrooms' });
  if (showroomsCount.totalDocs === 0) {
    await payload.create({
      collection: 'showrooms',
      data: {
        name: 'Mall of Decor — Nellikode Showroom',
        address: content.contact.addressLine1,
        phone: content.contact.phoneDisplay,
        whatsappDigits: content.contact.whatsappDigits,
        hours: content.contact.hoursValue,
        mapLink: content.contact.mapUrl,
        isPrimary: true,
      },
      context: { disableRevalidate: true },
    });
  }

  // 8. Seed SiteSettings Global
  const siteSettings = await payload.findGlobal({ slug: 'site-settings' });
  if (!Array.isArray(siteSettings.heroSlides) || siteSettings.heroSlides.length === 0) {
    const heroSlides = content.hero.slides
      .map((slide) => {
        const mediaId = mediaIdByPublicPath.get(slide.desktopImage);
        if (!mediaId) {
          return null;
        }
        return {
          eyebrow: slide.eyebrow,
          title: slide.title,
          subtitle: slide.subtitle,
          ctaLabel: slide.ctaLabel,
          ctaHref: slide.ctaHref,
          secondaryCtaLabel: slide.secondaryCtaLabel,
          secondaryCtaHref: slide.secondaryCtaHref,
          image: mediaId,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (heroSlides.length > 0) {
      await payload.updateGlobal({
        slug: 'site-settings',
        data: {
          heroSlides,
          featuredTitle: content.home.featuredTitle,
          featuredSubtitle: content.home.featuredSubtitle,
        },
        context: { disableRevalidate: true },
      });
    }
  }

  console.log('Mall of Decor database seeding complete.');
}
