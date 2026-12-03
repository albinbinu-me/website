import { content, type HeroSlide, type SampleBrand } from '@/content/site';
import {
  getActiveOffers as getSampleActiveOffers,
  sampleOffers,
  sampleProducts,
  type OfferItem,
  type ProductItem,
  type ProductSpec,
} from '@/data/sample-catalog';
import { dbQuery } from '@/lib/db';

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

interface ProductRow {
  id: number;
  name: string;
  slug: string;
  category_slug: string;
  sub_category: string;
  brand_name: string;
  images_json: Array<{ url: string; alt: string }>;
  short_description: string;
  description: string;
  specs_json: ProductSpec[];
  price: number | null;
  mrp: number | null;
  featured: boolean;
  status: 'available' | 'sold_out';
  stock_qty?: number | null;
}

export async function getCategoriesFromCms(): Promise<CmsCategory[]> {
  try {
    const res = await dbQuery<{
      name: string;
      slug: string;
      description: string;
      image_url: string;
      sort_order: number;
    }>(
      'SELECT name, slug, description, image_url, sort_order FROM portal_categories ORDER BY sort_order ASC, id ASC',
    );

    if (res.rows.length === 0) {
      return [...content.categories];
    }

    const categoryFallbackBySlug = new Map(content.categories.map((cat) => [cat.slug, cat]));

    return res.rows.map((row) => {
      const fallbackCat = categoryFallbackBySlug.get(row.slug);
      const hasCustomUpload = row.image_url?.startsWith('/api/media/');
      const usesLegacyPlaceholder =
        !hasCustomUpload && (!row.image_url || row.image_url.startsWith('/images/placeholders/'));

      return {
        name: row.name,
        slug: row.slug,
        description: row.description,
        image:
          usesLegacyPlaceholder && fallbackCat
            ? fallbackCat.image
            : row.image_url || '/images/placeholders/brand-placeholder.svg',
        imageAlt: fallbackCat && usesLegacyPlaceholder ? fallbackCat.imageAlt : row.name,
        order: row.sort_order,
      };
    });
  } catch {
    return [...content.categories];
  }
}

export async function getBrandsFromCms(): Promise<SampleBrand[]> {
  try {
    const res = await dbQuery<{
      name: string;
      slug: string;
      tagline: string;
      image_url: string;
    }>('SELECT name, slug, tagline, image_url FROM portal_brands ORDER BY sort_order ASC, id ASC');

    if (res.rows.length === 0) {
      return [...content.brands];
    }

    return res.rows.map((row) => ({
      name: row.name,
      slug: row.slug,
      tagline: row.tagline,
      image: row.image_url || '/images/placeholders/brand-placeholder.svg',
      imageAlt: row.name,
      isPlaceholder: !row.image_url,
    }));
  } catch {
    return [...content.brands];
  }
}

function cleanLocationCopy(text: string): string {
  return text
    .replace(/Kottoli,\s*Kozhikode\s*\(Calicut\),\s*Kerala/gi, 'Mavoor Road - Kottoli Kozhikode')
    .replace(/Nellikode,\s*Calicut/gi, 'Mavoor Road - Kottoli Kozhikode')
    .replace(/Nellikode\s+Showroom/gi, 'Mavoor Road - Kottoli Kozhikode Showroom')
    .replace(/Mall of Decor Nellikode/gi, 'Mall of Decor, Mavoor Road - Kottoli Kozhikode')
    .replace(/\bNellikode\b/gi, 'Mavoor Road - Kottoli Kozhikode');
}

function mapProductRow(row: ProductRow, categoryNames: Map<string, string>): ProductItem {
  return {
    id: String(row.id),
    name: row.name,
    slug: row.slug,
    categorySlug: row.category_slug,
    subCategory: row.sub_category || undefined,
    categoryName: categoryNames.get(row.category_slug) ?? row.category_slug,
    brandName: row.brand_name || content.brand.name,
    images: Array.isArray(row.images_json) ? row.images_json : [],
    shortDescription: cleanLocationCopy(row.short_description),
    description: cleanLocationCopy(row.description || row.short_description),
    specs: Array.isArray(row.specs_json) ? row.specs_json : [],
    price: typeof row.price === 'number' ? row.price : undefined,
    mrp: typeof row.mrp === 'number' ? row.mrp : undefined,
    featured: row.featured,
    status: row.status === 'sold_out' ? 'sold_out' : 'available',
    stockQty: typeof row.stock_qty === 'number' ? row.stock_qty : 15,
  };
}

export async function getProductsFromCms(options?: {
  categorySlug?: string;
  query?: string;
  featuredOnly?: boolean;
}): Promise<ProductItem[]> {
  try {
    const [categories, productsRes] = await Promise.all([
      getCategoriesFromCms(),
      dbQuery<ProductRow>(
        'SELECT id, name, slug, category_slug, sub_category, brand_name, images_json, short_description, description, specs_json, price, mrp, featured, status, stock_qty FROM portal_products ORDER BY featured DESC, id DESC',
      ),
    ]);

    const categoryNames = new Map(categories.map((cat) => [cat.slug, cat.name]));
    const source =
      productsRes.rows.length > 0
        ? productsRes.rows.map((row) => mapProductRow(row, categoryNames))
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
    const [categories, res] = await Promise.all([
      getCategoriesFromCms(),
      dbQuery<ProductRow>(
        'SELECT id, name, slug, category_slug, sub_category, brand_name, images_json, short_description, description, specs_json, price, mrp, featured, status, stock_qty FROM portal_products WHERE slug = $1 LIMIT 1',
        [slug],
      ),
    ]);
    if (res.rows[0]) {
      const categoryNames = new Map(categories.map((cat) => [cat.slug, cat.name]));
      return mapProductRow(res.rows[0], categoryNames);
    }
  } catch {
    // Fallback to sample catalog
  }
  return sampleProducts.find((item) => item.slug === slug) ?? null;
}

export async function getActiveOffersFromCms(now: Date = new Date()): Promise<OfferItem[]> {
  try {
    const isoNow = now.toISOString();
    const res = await dbQuery<{
      id: number;
      title: string;
      slug: string;
      subtitle: string;
      badge: string;
      desktop_banner: string;
      mobile_banner: string;
      start_date: Date | string;
      end_date: Date | string;
      linked_product_slugs_json: string[];
      cta_label: string;
      cta_link: string;
    }>(
      'SELECT id, title, slug, subtitle, badge, desktop_banner, mobile_banner, start_date, end_date, linked_product_slugs_json, cta_label, cta_link FROM portal_offers WHERE start_date <= $1 AND end_date >= $1 ORDER BY end_date ASC',
      [isoNow],
    );

    const sampleOfferBySlug = new Map(sampleOffers.map((item) => [item.slug, item]));

    if (res.rows.length > 0) {
      return res.rows.map((row) => {
        const matchedOffer = sampleOfferBySlug.get(row.slug);
        const hasCustomUpload = row.desktop_banner?.startsWith('/api/media/');
        const resolvedDesktopBanner =
          hasCustomUpload && row.desktop_banner
            ? row.desktop_banner
            : matchedOffer?.desktopBanner ||
              (row.desktop_banner && !row.desktop_banner.startsWith('/images/placeholders/')
                ? row.desktop_banner
                : '/images/banners/banner-living-bundle.jpg');
        const resolvedMobileBanner =
          row.mobile_banner?.startsWith('/api/media/') && row.mobile_banner
            ? row.mobile_banner
            : matchedOffer?.mobileBanner || resolvedDesktopBanner;

        return {
          id: String(row.id),
          title: cleanLocationCopy(row.title),
          slug: row.slug,
          subtitle: cleanLocationCopy(row.subtitle),
          badge: row.badge || content.home.offersEyebrow,
          desktopBanner: resolvedDesktopBanner,
          mobileBanner: resolvedMobileBanner,
          bannerAlt: matchedOffer?.bannerAlt || cleanLocationCopy(row.title),
          startDate: new Date(row.start_date).toISOString(),
          endDate: new Date(row.end_date).toISOString(),
          linkedProductSlugs: Array.isArray(row.linked_product_slugs_json)
            ? row.linked_product_slugs_json
            : [],
          ctaLabel: row.cta_label || content.offersPage.viewOfferCta,
          ctaHref: row.cta_link || `/offers/${row.slug}`,
        };
      });
    }

    const totalRes = await dbQuery<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM portal_offers',
    );
    if (Number(totalRes.rows[0]?.count ?? 0) > 0) {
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
    const res = await dbQuery<{
      name: string;
      address: string;
      phone: string;
      whatsapp_digits: string;
      hours: string;
      map_link: string;
    }>(
      'SELECT name, address, phone, whatsapp_digits, hours, map_link FROM portal_showrooms WHERE is_primary = TRUE ORDER BY id ASC LIMIT 1',
    );
    const row = res.rows[0];
    if (row) {
      const normalizedHours =
        !row.hours || row.hours.includes('8:30') || row.hours.includes('PLACEHOLDER')
          ? content.contact.hoursValue
          : row.hours;
      return {
        name: cleanLocationCopy(row.name),
        address: cleanLocationCopy(row.address),
        phone: row.phone,
        whatsappDigits: row.whatsapp_digits || content.contact.whatsappDigits,
        hours: normalizedHours,
        mapLink: row.map_link,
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
    const res = await dbQuery<{ hero_slides_json: HeroSlide[] }>(
      'SELECT hero_slides_json FROM portal_site_settings WHERE id = 1 LIMIT 1',
    );
    const slides = res.rows[0]?.hero_slides_json;
    if (Array.isArray(slides) && slides.length > 0) {
      const defaultById = new Map(content.hero.slides.map((item) => [item.id, item]));
      const merged = slides.map((slide) => {
        const matched = defaultById.get(slide.id);
        const hasCustomUpload = slide.desktopImage?.startsWith('/api/media/');
        const usesLegacyLocalAsset =
          !hasCustomUpload &&
          (!slide.desktopImage ||
            slide.desktopImage.startsWith('/images/products/') ||
            slide.desktopImage.startsWith('/images/placeholders/'));
        const desktopImage =
          usesLegacyLocalAsset && matched ? matched.desktopImage : slide.desktopImage;
        const mobileImage =
          usesLegacyLocalAsset && matched ? matched.mobileImage : slide.mobileImage || desktopImage;

        return {
          ...slide,
          eyebrow: cleanLocationCopy(slide.eyebrow),
          title: cleanLocationCopy(slide.title),
          subtitle: cleanLocationCopy(slide.subtitle),
          desktopImage,
          mobileImage,
          imageAlt: cleanLocationCopy(
            matched && usesLegacyLocalAsset ? matched.imageAlt : slide.imageAlt,
          ),
        };
      });

      const seenIds = new Set(merged.map((item) => item.id));
      for (const fallbackSlide of content.hero.slides) {
        if (!seenIds.has(fallbackSlide.id)) {
          merged.push(fallbackSlide);
        }
      }
      return merged;
    }
  } catch {
    // Fallback to content.hero.slides
  }
  return [...content.hero.slides];
}
