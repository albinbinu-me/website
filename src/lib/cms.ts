import config from '@payload-config';
import { getPayload } from 'payload';
import { content, type HeroSlide, type SampleBrand } from '@/content/site';
import {
  getActiveOffers as getSampleActiveOffers,
  sampleOffers,
  sampleProducts,
  type OfferItem,
  type ProductItem,
} from '@/data/sample-catalog';

export interface CmsCategory {
  name: string;
  slug: string;
  description: string;
  image: string;
  imageAlt: string;
  order: number;
}

export interface CmsShowroom {
  name: string;
  address: string;
  phone: string;
  whatsappDigits: string;
  hours: string;
  mapLink: string;
}

function extractMediaUrl(mediaDoc: unknown, fallbackPath?: string | null): string {
  if (mediaDoc && typeof mediaDoc === 'object' && 'url' in mediaDoc) {
    const url = (mediaDoc as { url?: unknown }).url;
    if (typeof url === 'string' && url.length > 0) {
      return url;
    }
  }
  return fallbackPath && fallbackPath.length > 0
    ? fallbackPath
    : '/images/placeholders/brand-placeholder.svg';
}

function extractMediaAlt(mediaDoc: unknown, fallbackAlt: string): string {
  if (mediaDoc && typeof mediaDoc === 'object' && 'alt' in mediaDoc) {
    const alt = (mediaDoc as { alt?: unknown }).alt;
    if (typeof alt === 'string' && alt.length > 0) {
      return alt;
    }
  }
  return fallbackAlt;
}

function mapProductDoc(doc: Record<string, unknown>): ProductItem {
  const categoryObj =
    doc.category && typeof doc.category === 'object'
      ? (doc.category as { slug?: string; name?: string })
      : null;
  const brandObj =
    doc.brand && typeof doc.brand === 'object' ? (doc.brand as { name?: string }) : null;

  const rawImages = Array.isArray(doc.images) ? doc.images : [];
  const images = rawImages
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return null;
      }
      const media = (entry as { image?: unknown }).image;
      const url = extractMediaUrl(media);
      const alt = extractMediaAlt(media, String(doc.name ?? content.brand.name));
      return { url, alt };
    })
    .filter((img): img is { url: string; alt: string } => img !== null);

  const rawSpecs = Array.isArray(doc.specs) ? doc.specs : [];
  const specs = rawSpecs
    .map((spec) => {
      if (!spec || typeof spec !== 'object') {
        return null;
      }
      const label = (spec as { label?: unknown }).label;
      const value = (spec as { value?: unknown }).value;
      if (typeof label !== 'string' || typeof value !== 'string') {
        return null;
      }
      return { label, value };
    })
    .filter((item): item is { label: string; value: string } => item !== null);

  return {
    id: String(doc.id ?? ''),
    name: String(doc.name ?? ''),
    slug: String(doc.slug ?? ''),
    categorySlug: categoryObj?.slug ?? 'clocks',
    categoryName: categoryObj?.name ?? 'Decor',
    brandName: brandObj?.name ?? content.brand.name,
    images,
    shortDescription: String(doc.shortDescription ?? ''),
    description: String(doc.description ?? doc.shortDescription ?? ''),
    specs,
    price: typeof doc.price === 'number' ? doc.price : undefined,
    mrp: typeof doc.mrp === 'number' ? doc.mrp : undefined,
    featured: Boolean(doc.featured),
    status: doc.status === 'sold_out' ? 'sold_out' : 'available',
  };
}

function mapOfferDoc(doc: Record<string, unknown>): OfferItem {
  const linked = Array.isArray(doc.linkedProducts) ? doc.linkedProducts : [];
  const linkedProductSlugs = linked
    .map((item) => {
      if (item && typeof item === 'object' && 'slug' in item) {
        return String((item as { slug: unknown }).slug ?? '');
      }
      return '';
    })
    .filter((slug) => slug.length > 0);

  const desktopUrl = extractMediaUrl(
    doc.desktopBanner,
    '/images/placeholders/offer-banner-desktop.svg',
  );
  const mobileUrl = extractMediaUrl(
    doc.mobileBanner,
    '/images/placeholders/offer-banner-mobile.svg',
  );

  return {
    id: String(doc.id ?? ''),
    title: String(doc.title ?? ''),
    slug: String(doc.slug ?? ''),
    subtitle: String(doc.subtitle ?? ''),
    badge: String(doc.badge ?? content.home.offersEyebrow),
    desktopBanner: desktopUrl,
    mobileBanner: mobileUrl,
    bannerAlt: extractMediaAlt(doc.desktopBanner, String(doc.title ?? '')),
    startDate: String(doc.startDate ?? ''),
    endDate: String(doc.endDate ?? ''),
    linkedProductSlugs,
    ctaLabel: String(doc.ctaLabel ?? content.offersPage.viewOfferCta),
    ctaHref: String(doc.ctaLink ?? `/offers/${String(doc.slug ?? '')}`),
  };
}

export async function getCategoriesFromCms(): Promise<CmsCategory[]> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: 'categories',
      sort: 'order',
      limit: 100,
      depth: 1,
    });
    if (res.docs.length === 0) {
      return [...content.categories];
    }
    return res.docs.map((doc) => ({
      name: String(doc.name),
      slug: String(doc.slug),
      description: String(doc.description ?? ''),
      image: extractMediaUrl(
        doc.image,
        typeof doc.fallbackImagePath === 'string' ? doc.fallbackImagePath : null,
      ),
      imageAlt: extractMediaAlt(doc.image, String(doc.name)),
      order: typeof doc.order === 'number' ? doc.order : 0,
    }));
  } catch {
    return [...content.categories];
  }
}

export async function getBrandsFromCms(): Promise<SampleBrand[]> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: 'brands',
      sort: 'order',
      limit: 100,
      depth: 1,
    });
    if (res.docs.length === 0) {
      return [...content.brands];
    }
    return res.docs.map((doc) => ({
      name: String(doc.name),
      slug: String(doc.slug),
      tagline: String(doc.tagline ?? ''),
      image: extractMediaUrl(
        doc.image,
        typeof doc.fallbackImagePath === 'string' ? doc.fallbackImagePath : null,
      ),
      imageAlt: extractMediaAlt(doc.image, String(doc.name)),
      isPlaceholder: !doc.image,
    }));
  } catch {
    return [...content.brands];
  }
}

export async function getProductsFromCms(options?: {
  categorySlug?: string;
  query?: string;
  featuredOnly?: boolean;
}): Promise<ProductItem[]> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: 'products',
      limit: 500,
      depth: 2,
      sort: '-featured',
    });

    const source =
      res.docs.length > 0
        ? res.docs.map((doc) => mapProductDoc(doc as unknown as Record<string, unknown>))
        : sampleProducts;

    return source.filter((item) => {
      if (options?.featuredOnly && !item.featured) {
        return false;
      }
      if (options?.categorySlug && item.categorySlug !== options.categorySlug) {
        return false;
      }
      if (options?.query && options.query.trim().length > 0) {
        const needle = options.query.trim().toLowerCase();
        const haystack = [item.name, item.categoryName, item.brandName, item.shortDescription]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) {
          return false;
        }
      }
      return true;
    });
  } catch {
    return sampleProducts.filter((item) => {
      if (options?.featuredOnly && !item.featured) {
        return false;
      }
      if (options?.categorySlug && item.categorySlug !== options.categorySlug) {
        return false;
      }
      if (options?.query && options.query.trim().length > 0) {
        const needle = options.query.trim().toLowerCase();
        const haystack = [item.name, item.categoryName, item.brandName, item.shortDescription]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) {
          return false;
        }
      }
      return true;
    });
  }
}

export async function getProductBySlugFromCms(slug: string): Promise<ProductItem | null> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: 'products',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
    });
    if (res.docs[0]) {
      return mapProductDoc(res.docs[0] as unknown as Record<string, unknown>);
    }
  } catch {
    // Fallback to sample catalog
  }
  return sampleProducts.find((item) => item.slug === slug) ?? null;
}

export async function getActiveOffersFromCms(now: Date = new Date()): Promise<OfferItem[]> {
  try {
    const payload = await getPayload({ config });
    const isoNow = now.toISOString();
    const res = await payload.find({
      collection: 'offers',
      where: {
        and: [
          { startDate: { less_than_equal: isoNow } },
          { endDate: { greater_than_equal: isoNow } },
        ],
      },
      depth: 2,
      limit: 50,
    });
    if (res.docs.length > 0) {
      return res.docs.map((doc) => mapOfferDoc(doc as unknown as Record<string, unknown>));
    }
    const total = await payload.count({ collection: 'offers' });
    if (total.totalDocs > 0) {
      return [];
    }
  } catch {
    // Fallback to sample offers
  }
  return getSampleActiveOffers(now);
}

export async function getOfferBySlugFromCms(slug: string): Promise<OfferItem | null> {
  const active = await getActiveOffersFromCms();
  const found = active.find((item) => item.slug === slug);
  if (found) {
    return found;
  }
  const sample = sampleOffers.find((item) => item.slug === slug);
  if (!sample) {
    return null;
  }
  const now = new Date();
  return new Date(sample.startDate) <= now && new Date(sample.endDate) >= now ? sample : null;
}

export async function getShowroomFromCms(): Promise<CmsShowroom> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: 'showrooms',
      where: { isPrimary: { equals: true } },
      limit: 1,
    });
    const doc = res.docs[0];
    if (doc) {
      return {
        name: String(doc.name),
        address: String(doc.address),
        phone: String(doc.phone),
        whatsappDigits: String(doc.whatsappDigits ?? content.contact.whatsappDigits),
        hours: String(doc.hours),
        mapLink: String(doc.mapLink),
      };
    }
  } catch {
    // Fallback to content.contact
  }
  return {
    name: content.brand.name,
    address: content.contact.addressLine1,
    phone: content.contact.phoneDisplay,
    whatsappDigits: content.contact.whatsappDigits,
    hours: content.contact.hoursValue,
    mapLink: content.contact.mapUrl,
  };
}

export async function getHeroSlidesFromCms(): Promise<HeroSlide[]> {
  try {
    const payload = await getPayload({ config });
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 1 });
    const slides = Array.isArray(settings.heroSlides) ? settings.heroSlides : [];
    if (slides.length > 0) {
      return slides.map((slide, index) => {
        const s = slide as unknown as Record<string, unknown>;
        const imageUrl = extractMediaUrl(s.image, '/images/placeholders/hero-1.svg');
        return {
          id: String(s.id ?? `cms-slide-${index}`),
          eyebrow: String(s.eyebrow ?? ''),
          title: String(s.title ?? ''),
          subtitle: String(s.subtitle ?? ''),
          ctaLabel: String(s.ctaLabel ?? ''),
          ctaHref: String(s.ctaHref ?? '/products'),
          secondaryCtaLabel: String(s.secondaryCtaLabel ?? ''),
          secondaryCtaHref: String(s.secondaryCtaHref ?? '/contact'),
          desktopImage: imageUrl,
          mobileImage: imageUrl,
          imageAlt: extractMediaAlt(s.image, String(s.title ?? content.brand.name)),
          isPlaceholder: false,
        };
      });
    }
  } catch {
    // Fallback to content.hero.slides
  }
  return [...content.hero.slides];
}
