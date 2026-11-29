import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ContactForm } from '@/components/contact/ContactForm';
import { content } from '@/content/site';
import { getShowroomFromCms } from '@/lib/cms';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: content.seo.pages.contact.title,
  description: content.seo.pages.contact.description,
};

export default async function ContactPage() {
  const showroom = await getShowroomFromCms();
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <div className="bg-[#f5f5f7] py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
            {content.contactPage.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
            {content.contactPage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
            {content.contactPage.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Suspense fallback={null}>
              <ContactForm />
            </Suspense>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-3xl border border-[#e8e8ed] bg-white p-7 sm:p-8">
              <h2 className="text-xl font-semibold text-[#1d1d1f]">
                {content.contactPage.detailsHeading}
              </h2>
              <dl className="mt-5 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1d1d1f]">
                      {content.contactPage.addressLabel}
                    </dt>
                    <dd className="text-[#6e6e73]">{showroom.address}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1d1d1f]">
                      {content.contactPage.hoursLabel}
                    </dt>
                    <dd className="text-[#6e6e73]">{showroom.hours}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1d1d1f]">
                      {content.contactPage.phoneLabel}
                    </dt>
                    <dd>
                      <a
                        href={content.contact.phoneHref}
                        className="text-[#6e6e73] hover:underline"
                      >
                        {showroom.phone}
                      </a>
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1d1d1f]">
                      {content.contactPage.emailLabel}
                    </dt>
                    <dd>
                      <a
                        href={content.contact.emailHref}
                        className="text-[#6e6e73] hover:underline"
                      >
                        {content.contact.email}
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#15803d] px-5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{content.footer.whatsappDirectCta}</span>
                </a>
                <a
                  href={showroom.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#e8e8ed]"
                >
                  <span>{content.contactPage.openMapsLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#e8e8ed] bg-white">
              <iframe
                src={content.contact.mapEmbedUrl}
                title={content.contactPage.mapHeading}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-80 w-full border-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
