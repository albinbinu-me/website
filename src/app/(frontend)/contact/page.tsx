import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ContactForm } from '@/components/contact/ContactForm';
import { content } from '@/content/site';
import { getShowroomFromCms } from '@/lib/cms';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export const revalidate = 180;

export const metadata: Metadata = {
  title: content.seo.pages.contact.title,
  description: content.seo.pages.contact.description,
};

export default async function ContactPage() {
  const showroom = await getShowroomFromCms();
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl border-b border-[#eae5d9] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.contactPage.eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-5xl">
            {content.contactPage.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6b655b] sm:text-base">
            {content.contactPage.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Suspense fallback={null}>
              <ContactForm />
            </Suspense>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-3xl border border-[#eae5d9] bg-white p-7 sm:p-9">
              <h2 className="font-serif text-2xl font-semibold text-[#1e1b16]">
                {content.contactPage.detailsHeading}
              </h2>

              <dl className="mt-6 space-y-5 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#a44a1d]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#6b655b]">
                      {content.contactPage.addressLabel}
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1e1b16]">{showroom.address}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#a44a1d]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#6b655b]">
                      {content.contactPage.phoneLabel}
                    </dt>
                    <dd className="mt-0.5">
                      <a
                        href={content.contact.phoneHref}
                        className="font-medium text-[#1e1b16] hover:text-[#a44a1d] hover:underline"
                      >
                        {showroom.phone}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#a44a1d]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#6b655b]">
                      {content.contactPage.emailLabel}
                    </dt>
                    <dd className="mt-0.5">
                      <a
                        href={content.contact.emailHref}
                        className="font-medium text-[#1e1b16] hover:text-[#a44a1d] hover:underline"
                      >
                        {content.contact.email}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#a44a1d]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#6b655b]">
                      {content.contactPage.hoursLabel}
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1e1b16]">{showroom.hours}</dd>
                  </div>
                </div>
              </dl>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8d3e17]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{content.nav.whatsappCta}</span>
                </a>
                <a
                  href={showroom.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#efe9db]"
                >
                  <span>{content.contactPage.openMapsLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#eae5d9] bg-white">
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
