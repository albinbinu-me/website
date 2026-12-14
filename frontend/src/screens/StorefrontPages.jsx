import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, MessageCircle } from 'lucide-react';
import { content, offers } from '../content/site';
import { buildWhatsAppUrl } from '../utils/currency';
import Meta from '../components/Meta';

export const OffersPageScreen = () => (
  <div className="bg-[#f7f4ec] py-10 sm:py-14">
    <Meta title={`${content.offersPage.title} | ${content.brand.name}`} />
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
        {content.offersPage.eyebrow}
      </p>
      <h1 className="mt-2 font-serif text-3xl font-medium text-[#1e1b16] sm:text-4xl">
        {content.offersPage.title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#6b655b]">{content.offersPage.subtitle}</p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {offers.map((offer) => (
          <article
            key={offer.id}
            className="flex flex-col overflow-hidden rounded-3xl border border-[#eae5d9] bg-white"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#f1ecdf]">
              <img
                src={offer.desktopBanner}
                alt={offer.bannerAlt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <span className="w-fit rounded-full bg-[#343d32]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#343d32]">
                {offer.badge}
              </span>
              <h2 className="mt-3 font-serif text-xl font-medium text-[#1e1b16]">{offer.title}</h2>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-[#6b655b]">
                {offer.subtitle}
              </p>
              <Link
                to="/products"
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-[#a44a1d] px-5 text-xs font-semibold text-white hover:bg-[#8b3c15]"
              >
                Explore Products
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  </div>
);

export const GalleryPageScreen = () => (
  <div className="bg-[#f7f4ec] py-10 sm:py-14">
    <Meta title={`${content.galleryPage.title} | ${content.brand.name}`} />
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
        {content.galleryPage.eyebrow}
      </p>
      <h1 className="mt-2 font-serif text-3xl font-medium text-[#1e1b16] sm:text-4xl">
        {content.galleryPage.title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#6b655b]">{content.galleryPage.subtitle}</p>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {content.galleryPage.items.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-[#eae5d9] bg-white p-3"
          >
            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#f1ecdf]">
              <img
                src={item.image}
                alt={item.imageAlt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="pt-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#a44a1d]">
                {item.category}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#1e1b16]">{item.title}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const HelpPageScreen = () => (
  <div className="bg-[#f7f4ec] py-10 sm:py-14">
    <Meta title={`${content.helpPage.title} | ${content.brand.name}`} />
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
        {content.helpPage.eyebrow}
      </p>
      <h1 className="mt-2 font-serif text-3xl font-medium text-[#1e1b16] sm:text-4xl">
        {content.helpPage.title}
      </h1>
      <p className="mt-2 text-sm text-[#6b655b]">{content.helpPage.subtitle}</p>

      <div className="mt-8 space-y-4">
        {content.helpPage.faqs.map((faq) => (
          <div key={faq.q} className="rounded-2xl border border-[#eae5d9] bg-white p-5">
            <h2 className="text-sm font-bold text-[#1e1b16]">{faq.q}</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6b655b]">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const ContactPageScreen = () => {
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);
  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-14">
      <Meta title={`Showroom Contact | ${content.brand.name}`} />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
          Showroom &amp; Support
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#1e1b16] sm:text-4xl">
          Visit {content.brand.name}
        </h1>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-[#eae5d9] bg-white p-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-[#a44a1d]" />
              <div>
                <h2 className="text-sm font-bold text-[#1e1b16]">Showroom Address</h2>
                <p className="mt-1 text-xs text-[#6b655b]">{content.contact.addressLine1}</p>
                <p className="mt-1 text-xs text-[#6b655b]">{content.contact.hoursValue}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 text-[#343d32]" />
              <div>
                <h2 className="text-sm font-bold text-[#1e1b16]">Phone &amp; Email</h2>
                <p className="mt-1 text-xs text-[#6b655b]">{content.contact.email}</p>
                <p className="mt-1 text-xs text-[#6b655b]">+91 87141 70666</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#a44a1d] px-5 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Showroom</span>
              </a>
              <a
                href={content.contact.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center rounded-full border border-[#d6cfc1] px-5 text-xs font-semibold text-[#1e1b16]"
              >
                Open Google Maps
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#efe9db]">
            <img
              src={content.home.showroomExteriorImage}
              alt={content.home.showroomExteriorAlt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
