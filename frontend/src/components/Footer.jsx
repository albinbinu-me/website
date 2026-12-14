import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { content } from '../content/site';
import { buildWhatsAppUrl } from '../utils/currency';

const Footer = () => {
  const { pathname } = useLocation();
  const currentYear = new Date().getFullYear();
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  const shopColumns = [
    { label: 'Clocks', href: '/products?category=clocks' },
    { label: 'Lamps', href: '/products?category=lamps' },
    { label: 'Wall paneling', href: '/products?category=wall-paneling' },
    { label: 'Artificial grass', href: '/products?category=grass' },
  ];

  const companyColumns = [
    { label: 'Full Catalog', href: '/products' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Offers', href: '/offers' },
    { label: 'Contact', href: '/contact' },
    { label: 'Help & FAQ', href: '/help' },
  ];

  if (pathname !== '/') {
    return (
      <footer className="bg-[#1e1b16] px-4 py-6 text-center text-xs text-[#d6cfc1]">
        <p className="mx-auto max-w-7xl">
          &copy; {currentYear} {content.brand.name} · {content.contact.addressLine1}
        </p>
      </footer>
    );
  }

  return (
    <footer className="bg-[#1e1b16] text-[#eae5d9]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-black/40 p-1.5 ring-1 ring-white/10">
                <img
                  src={content.brand.logoPath}
                  alt={content.brand.logoAlt}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-serif text-lg font-semibold text-white">
                {content.brand.name}
              </span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-[#b9b2a4]">
              {content.footer.aboutSummary}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-white">{content.footer.categoriesHeading}</h2>
            <ul className="mt-4 space-y-2.5 text-xs text-[#b9b2a4]">
              {shopColumns.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-white">{content.footer.quickLinksHeading}</h2>
            <ul className="mt-4 space-y-2.5 text-xs text-[#b9b2a4]">
              {companyColumns.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-white">{content.footer.followHeading}</h2>
            <ul className="mt-4 space-y-2.5 text-xs text-[#b9b2a4]">
              <li>
                <a
                  href={content.contact.socials.instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  {content.contact.socials.instagramLabel}
                </a>
              </li>
              <li>
                <a
                  href={content.contact.socials.facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  {content.contact.socials.facebookLabel}
                </a>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  {content.footer.whatsappDirectCta}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-[11px] text-[#9b9384]">
          <p>
            &copy; {currentYear} {content.footer.copyrightSuffix}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
