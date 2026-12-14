import React from 'react';
import { content } from '../../content/site';

const ShowroomSection = () => {
  const digits = content.contact.whatsappDigits;
  const metaContactLine = `+${digits.slice(0, 2)} ${digits.slice(2, 7)} ${digits.slice(7)} · ${content.contact.email}`;

  return (
    <section className="bg-[#f7f4ec] pb-16 pt-6 sm:pb-20 sm:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1e1b16] sm:text-4xl">
              {content.home.showroomTitle}
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#6b655b]">
              {content.home.showroomSubtitle}
            </p>

            <div className="mt-6 space-y-1 text-xs leading-relaxed text-[#1e1b16]">
              <p className="font-semibold">{content.contact.addressLine1}</p>
              <p className="text-[#6b655b]">{content.contact.hoursValue}</p>
              <p className="text-[#6b655b]">{metaContactLine}</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={content.contact.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8b3c15]"
              >
                {content.home.showroomDirectionsCta}
              </a>
              <a
                href={content.contact.phoneHref}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#1e1b16]/25 px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:border-[#1e1b16] hover:bg-white"
              >
                {content.home.showroomContactCta}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[24px] bg-[#ddd2bc] shadow-[0_24px_60px_-20px_rgba(30,27,22,0.18)]">
              <img
                src={content.home.showroomExteriorImage}
                alt={content.home.showroomExteriorAlt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ShowroomSection;
