'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { content, type HeroSlide } from '@/content/site';

interface HeroSliderProps {
  slides?: HeroSlide[];
}

export function HeroSlider({ slides = [...content.hero.slides] }: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || slides.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused, slides.length]);

  const currentSlide = slides[activeIndex] ?? slides[0];
  if (!currentSlide) {
    return null;
  }

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={content.brand.name}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-white py-5 sm:py-7"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Primary Full-Bleed Hero Banner Carousel (~68%) */}
          <div className="relative overflow-hidden rounded-2xl border border-[#e5e7eb] bg-[#111113] lg:col-span-8">
            <div className="relative aspect-[4/3] w-full sm:aspect-[16/9] lg:h-[430px] lg:aspect-auto">
              <Image
                src={currentSlide.desktopImage}
                alt={currentSlide.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="hidden object-cover transition-all duration-700 sm:block"
                loading="eager"
                priority
              />
              <Image
                src={currentSlide.mobileImage || currentSlide.desktopImage}
                alt={currentSlide.imageAlt}
                fill
                sizes="100vw"
                className="object-cover transition-all duration-700 sm:hidden"
                loading="eager"
                priority
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent sm:bg-gradient-to-r sm:from-black/80 sm:via-black/40 sm:to-transparent"
              />

              <div className="relative flex h-full flex-col justify-end p-6 pb-14 text-white sm:max-w-xl sm:justify-center sm:p-10 sm:pb-14">
                <span className="inline-flex w-fit items-center rounded-full bg-[#f5c518] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#111113]">
                  {currentSlide.eyebrow}
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl lg:leading-[1.12]">
                  {currentSlide.title}
                </h1>
                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-white/85 sm:line-clamp-3 sm:text-sm">
                  {currentSlide.subtitle}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href={currentSlide.ctaHref}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#f5c518] px-5 text-xs font-bold text-[#111113] transition-colors hover:bg-white sm:h-11 sm:px-6"
                  >
                    <span>{currentSlide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={currentSlide.secondaryCtaHref}
                    className="inline-flex h-10 items-center rounded-full border border-white/35 bg-white/10 px-5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:h-11"
                  >
                    {currentSlide.secondaryCtaLabel}
                  </Link>
                </div>
              </div>

              {/* Bottom Overlay Controls */}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-1.5">
                  {slides.map((slide, idx) => {
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`${content.hero.slideDotPrefix} ${idx + 1}`}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`h-2 rounded-full transition-all ${
                          isSelected ? 'w-7 bg-[#f5c518]' : 'w-2 bg-white/45 hover:bg-white/80'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label={content.hero.previousSlideLabel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111113] shadow-xs transition-colors hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label={content.hero.nextSlideLabel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111113] shadow-xs transition-colors hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Split Spotlight Tile (~32%) */}
          <Link
            href={content.hero.sidePromo.ctaHref}
            className="group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-2xl border border-[#2a2a2e] bg-gradient-to-br from-[#1d1d1f] via-[#141615] to-[#0f291c] p-6 text-white lg:col-span-4 lg:h-[430px]"
          >
            <div className="relative z-10 space-y-2">
              <span className="inline-flex rounded-full bg-[#15803d] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                {content.hero.sidePromo.eyebrow}
              </span>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {content.hero.sidePromo.title}
              </h2>
              <p className="text-xs leading-relaxed text-white/80">
                {content.hero.sidePromo.subtitle}
              </p>
            </div>

            <div className="relative my-4 h-36 w-full overflow-hidden rounded-xl border border-white/15 bg-black/25 lg:h-44">
              <Image
                src={content.hero.sidePromo.image}
                alt={content.hero.sidePromo.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <span className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f5c518] px-4 py-2.5 text-xs font-bold text-[#111113] transition-colors group-hover:bg-white">
              <span>{content.hero.sidePromo.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
