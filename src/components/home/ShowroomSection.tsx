import Link from 'next/link';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { content } from '@/content/site';
import type { CmsShowroom } from '@/lib/cms';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

interface ShowroomSectionProps {
  showroom?: CmsShowroom;
}

export function ShowroomSection({ showroom }: ShowroomSectionProps) {
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);
  const address = showroom?.address || content.contact.addressLine1;
  const hours = showroom?.hours || content.contact.hoursValue;
  const phone = showroom?.phone || content.contact.phoneDisplay;
  const mapUrl = showroom?.mapLink || content.contact.mapUrl;

  return (
    <section className="border-t border-[#e8e8ed] bg-[#f5f5f7] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-3xl border border-[#e8e8ed] bg-white p-7 sm:p-10 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
                {content.home.showroomEyebrow}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
                {content.home.showroomTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6e6e73] sm:text-base">
                {content.home.showroomSubtitle}
              </p>

              <dl className="mt-8 space-y-4 border-t border-[#f0f0f3] pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1d1d1f]">
                      {content.contactPage.addressLabel}
                    </dt>
                    <dd className="text-[#6e6e73]">{address}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1d1d1f]">
                      {content.contactPage.hoursLabel}
                    </dt>
                    <dd className="text-[#6e6e73]">{hours}</dd>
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
                        className="text-[#6e6e73] hover:text-[#1d1d1f] hover:underline"
                      >
                        {phone}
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
                        className="text-[#6e6e73] hover:text-[#1d1d1f] hover:underline"
                      >
                        {content.contact.email}
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#333336]"
              >
                <span>{content.home.showroomDirectionsCta}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#15803d] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.nav.whatsappCta}</span>
              </a>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center rounded-full border border-[#d2d2d7] bg-white px-5 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
              >
                {content.home.showroomContactCta}
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#e8e8ed] bg-white shadow-xs lg:col-span-7">
            <iframe
              src={content.contact.mapEmbedUrl}
              title={content.contactPage.mapHeading}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-80 w-full border-0 sm:h-96 lg:h-full lg:min-h-[460px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
