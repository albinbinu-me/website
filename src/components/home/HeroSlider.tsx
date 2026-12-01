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

  const counterText = `${String(safeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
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
      className="bg-white py-5 sm:py-7"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Primary Editorial Hero Carousel (~68%) */}
          <div className="relative overflow-hidden rounded-2xl border border-[#e5e7eb] bg-[#111113] shadow-xs lg:col-span-8">
            <div className="relative aspect-[16/11] w-full sm:aspect-[16/9] lg:h-[440px] lg:aspect-auto">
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
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/10 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/40 sm:to-transparent"
              />

              {/* Top-Right Slide Counter */}
              <div className="absolute right-4 top-4 z-10 rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[11px] font-semibold tracking-wider text-white backdrop-blur-sm sm:right-6 sm:top-6">
                {counterText}
              </div>

              {/* Left-Anchored Copy Keeping Right Subject Clear */}
              <div className="relative z-10 flex h-full flex-col justify-end p-5 pb-16 text-white sm:max-w-md sm:justify-center sm:p-9 sm:pb-20">
                <span className="inline-flex w-fit items-center rounded-full bg-[#f5c518] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#111113] sm:text-[11px]">
                  {currentSlide.eyebrow}
                </span>
                <h1 className="mt-2.5 text-xl font-bold tracking-tight sm:text-3xl lg:text-[34px] lg:leading-[1.14]">
                  {currentSlide.title}
                </h1>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/85 sm:line-clamp-3 sm:text-sm">
                  {currentSlide.subtitle}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-5">
                  <Link
                    href={currentSlide.ctaHref}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#f5c518] px-5 text-xs font-bold text-[#111113] shadow-xs transition-colors hover:bg-white sm:h-10 sm:px-5"
                  >
                    <span>{currentSlide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={currentSlide.secondaryCtaHref}
                    className="inline-flex h-10 items-center rounded-full border border-white/35 bg-black/35 px-4 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    {currentSlide.secondaryCtaLabel}
                  </Link>
                </div>
              </div>

              {/* Bottom Thumbnail Strip & Navigation Controls */}
              <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 py-3 sm:px-6 sm:py-3.5">
                <div className="flex items-center gap-2 overflow-x-auto">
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
                        className={`group relative hidden h-9 w-16 shrink-0 overflow-hidden rounded-lg border transition-all sm:block ${
                          isSelected
                            ? 'border-[#f5c518] ring-2 ring-[#f5c518]/60'
                            : 'border-white/25 opacity-65 hover:opacity-100'
                        }`}
                      >
                        <Image
                          src={slide.desktopImage}
                          alt={slide.imageAlt}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                  <div className="flex items-center gap-1.5 sm:hidden">
                    {slides.map((slide, idx) => {
                      const isSelected = idx === safeIndex;
                      const mobileDotLabel = `${content.hero.slideDotPrefix} ${idx + 1}`;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={mobileDotLabel}
                          aria-current={isSelected ? 'true' : undefined}
                          className={`h-2 rounded-full transition-all ${
                            isSelected ? 'w-6 bg-[#f5c518]' : 'w-2 bg-white/45 hover:bg-white/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label={content.hero.previousSlideLabel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111113] shadow-xs transition-colors hover:bg-[#f5c518]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label={content.hero.nextSlideLabel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111113] shadow-xs transition-colors hover:bg-[#f5c518]"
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
            className="group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-2xl border border-[#2a2a2e] bg-gradient-to-br from-[#1d1d1f] via-[#141615] to-[#0f291c] p-6 text-white lg:col-span-4 lg:h-[440px]"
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

            <div className="relative my-4 h-36 w-full overflow-hidden rounded-xl border border-white/15 bg-black/25 lg:h-48">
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
