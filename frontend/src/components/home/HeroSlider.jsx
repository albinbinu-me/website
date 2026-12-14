import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { content } from '../../content/site';
import { buildWhatsAppUrl } from '../../utils/currency';

const HeroSlider = () => {
  const slides = content.hero.slides || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, slides.length]);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const currentSlide = slides[safeIndex] || slides[0];
  if (!currentSlide) return null;

  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);
  const isFirstSlide = safeIndex === 0;
  const eyebrowText = isFirstSlide ? content.home.heroEyebrow : currentSlide.eyebrow;
  const headlineText = isFirstSlide ? content.home.heroHeadline : currentSlide.title;
  const subtitleText = isFirstSlide ? content.home.heroSubcopy : currentSlide.subtitle;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={content.brand.name}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-[#f7f4ec] py-10 sm:py-14 lg:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a44a1d]">
              {eyebrowText}
            </p>
            <h1 className="mt-4 font-serif text-4xl font-medium leading-[1.06] tracking-tight text-[#1e1b16] sm:text-5xl lg:text-[58px]">
              {headlineText}
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#6b655b] sm:text-base">
              {subtitleText}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={currentSlide.ctaHref || '/products'}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#8b3c15]"
              >
                {isFirstSlide ? content.home.heroPrimaryCta : currentSlide.ctaLabel}
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full border border-[#1e1b16]/25 bg-transparent px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:border-[#1e1b16] hover:bg-white/60"
              >
                {content.home.heroSecondaryCta}
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6b655b]">
              {content.home.heroTrustNotes.map((note) => (
                <span key={note}>{note}</span>
              ))}
            </div>
          </div>

          {/* Right Large Editorial Rounded Showroom Frame */}
          <div className="lg:col-span-6">
            <div className="group relative overflow-hidden rounded-[28px] bg-[#ddd2bc] shadow-[0_24px_60px_-20px_rgba(30,27,22,0.18)]">
              <div className="relative aspect-[4/4.2] w-full">
                <img
                  key={currentSlide.id}
                  src={currentSlide.desktopImage}
                  alt={currentSlide.imageAlt}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                />
              </div>

              {slides.length > 1 ? (
                <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-[#1e1b16]/75 px-2.5 py-1.5 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    aria-label={content.hero.previousSlideLabel}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/85 hover:bg-white/15 hover:text-white"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`${content.hero.slideDotPrefix} ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeIndex ? 'w-5 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                    aria-label={content.hero.nextSlideLabel}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/85 hover:bg-white/15 hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSlider;
