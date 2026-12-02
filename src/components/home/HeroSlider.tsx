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
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused, slides.length]);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const currentSlide = slides[safeIndex] ?? slides[0];
  if (!currentSlide) {
    return null;
  }

  const hasDistinctMobileImage = Boolean(
    currentSlide.mobileImage && currentSlide.mobileImage !== currentSlide.desktopImage,
  );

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
      className="bg-white py-5 sm:py-6"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Primary Full-Bleed Architectural Hero Carousel */}
          <div className="group relative overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#111113] lg:col-span-8">
            <div className="relative h-[380px] w-full sm:h-[420px] lg:h-[440px]">
              {hasDistinctMobileImage ? (
                <>
                  <Image
                    key={`desktop-${currentSlide.id}`}
                    src={currentSlide.desktopImage}
                    alt={currentSlide.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    className="hidden object-cover object-right transition-opacity duration-500 sm:block"
                    loading="eager"
                    priority
                  />
                  <Image
                    key={`mobile-${currentSlide.id}`}
                    src={currentSlide.mobileImage || currentSlide.desktopImage}
                    alt={currentSlide.imageAlt}
                    fill
                    sizes="(max-width: 639px) 100vw, 66vw"
                    className="object-cover object-center transition-opacity duration-500 sm:hidden"
                    loading="eager"
                    priority
                  />
                </>
              ) : (
                <Image
                  key={`slide-${currentSlide.id}`}
                  src={currentSlide.desktopImage}
                  alt={currentSlide.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover object-center transition-opacity duration-500 sm:object-right"
                  loading="eager"
                  priority
                />
              )}

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent sm:bg-gradient-to-r sm:from-black/80 sm:via-black/35 sm:to-transparent"
              />

              {/* Left-Aligned Editorial Headline & CTAs */}
              <div className="relative z-10 flex h-full flex-col justify-end p-6 pb-14 text-white sm:max-w-md sm:justify-center sm:p-10 sm:pb-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f5c518]">
                  {currentSlide.eyebrow}
                </p>
                <h1 className="mt-2.5 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-[36px] lg:leading-[1.15]">
                  {currentSlide.title}
                </h1>
                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-white/85 sm:line-clamp-3 sm:text-sm">
                  {currentSlide.subtitle}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href={currentSlide.ctaHref}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#f5c518] px-5 text-xs font-semibold text-[#111113] transition-colors hover:bg-white"
                  >
                    <span>{currentSlide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={currentSlide.secondaryCtaHref}
                    className="inline-flex h-10 items-center rounded-lg border border-white/40 bg-black/25 px-4 text-xs font-medium text-white transition-colors hover:bg-white/15"
                  >
                    {currentSlide.secondaryCtaLabel}
                  </Link>
                </div>
              </div>

              {/* Minimal Edge Arrows */}
              {slides.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label={content.hero.previousSlideLabel}
                    className="absolute bottom-3 right-14 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white transition-all hover:bg-black/75 sm:bottom-auto sm:left-3 sm:right-auto sm:top-1/2 sm:h-9 sm:w-9 sm:-translate-y-1/2 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label={content.hero.nextSlideLabel}
                    className="absolute bottom-3 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white transition-all hover:bg-black/75 sm:bottom-auto sm:right-3 sm:top-1/2 sm:h-9 sm:w-9 sm:-translate-y-1/2 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : null}

              {/* Quiet Understated Slide Progress Bars */}
              {slides.length > 1 ? (
                <div className="absolute bottom-4 left-6 z-20 flex items-center gap-2 sm:left-1/2 sm:-translate-x-1/2">
                  {slides.map((slide, idx) => {
                    const isSelected = idx === safeIndex;
                    const slideAriaLabel = `${content.hero.slideDotPrefix} ${idx + 1}`;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={slideAriaLabel}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`h-1 rounded-full transition-all ${
                          isSelected ? 'w-7 bg-white' : 'w-2.5 bg-white/40 hover:bg-white/75'
                        }`}
                      />
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Split Feature Tile — Warm Stone Editorial Layout */}
          <Link
            href={content.hero.sidePromo.ctaHref}
            className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#e6e1d6] bg-[#f6f4ef] shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[#c9a227]/60 hover:shadow-[0_18px_36px_rgba(0,0,0,0.14)] lg:col-span-4 lg:h-[440px]"
          >
            <div className="relative h-48 w-full overflow-hidden bg-[#1d1d1f] sm:h-52">
              <Image
                src={content.hero.sidePromo.image}
                alt={content.hero.sidePromo.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#15803d]">
                  {content.hero.sidePromo.eyebrow}
                </p>
                <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-[#1d1d1f] sm:text-xl">
                  {content.hero.sidePromo.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525b]">
                  {content.hero.sidePromo.subtitle}
                </p>
              </div>

              <span className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1d1d1f] px-4 py-2.5 text-xs font-semibold text-white transition-colors group-hover:bg-[#333336]">
                <span>{content.hero.sidePromo.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
