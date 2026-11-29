import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, MessageCircle } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import { getOfferBySlugFromCms, getProductsFromCms } from '@/lib/cms';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export const revalidate = 1800;

interface OfferDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: OfferDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const offer = await getOfferBySlugFromCms(slug);
  if (!offer) {
    return { title: content.seo.pages.offers.title };
  }
  return {
    title: offer.title,
    description: offer.subtitle,
  };
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export default async function OfferDetailPage({ params }: OfferDetailProps) {
  const { slug } = await params;
  const [offer, allProducts] = await Promise.all([
    getOfferBySlugFromCms(slug),
    getProductsFromCms(),
  ]);

  if (!offer) {
    notFound();
  }

  const linkedProducts = allProducts.filter((item) => offer.linkedProductSlugs.includes(item.slug));
  const whatsappUrl = buildWhatsAppUrl(
    `${content.floatingWhatsapp.defaultMessage} (${offer.title})`,
  );

  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/offers"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{content.offersPage.backToOffersLabel}</span>
        </Link>

        <div className="overflow-hidden rounded-[2rem] border border-[#e8e8ed] bg-[#f5f5f7]">
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <div className="space-y-4 p-8 sm:p-12 lg:col-span-6">
              <span className="inline-flex rounded-full bg-[#111113] px-3 py-1 text-xs font-semibold text-[#f5c518]">
                {offer.badge}
              </span>
              <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
                {offer.title}
              </h1>
              <p className="text-sm leading-relaxed text-[#6e6e73] sm:text-base">
                {offer.subtitle}
              </p>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#6e6e73]">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <span>{content.offersPage.activeUntilPrefix}</span>
                <span className="font-semibold text-[#1d1d1f]">{formatDate(offer.endDate)}</span>
              </div>
              <div className="pt-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#15803d] px-6 text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{content.offersPage.enquireOfferCta}</span>
                </a>
              </div>
            </div>

            <div className="relative aspect-[16/10] w-full bg-white lg:col-span-6 lg:aspect-auto lg:h-full lg:min-h-[340px]">
              <Image
                src={offer.desktopBanner}
                alt={offer.bannerAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            </div>
          </div>
        </div>

        {linkedProducts.length > 0 ? (
          <section className="mt-14">
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f]">
              {content.offersPage.linkedProductsHeading}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {linkedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
