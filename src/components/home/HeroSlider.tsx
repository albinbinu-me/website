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
      className="bg-white py-6 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#e8e8ed] bg-[#f5f5f7]">
          <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
            <div className="order-2 space-y-5 lg:order-1 lg:col-span-6">
              <p className="inline-flex items-center rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1 text-xs font-semibold tracking-wide text-[#6e6e73]">
                {currentSlide.eyebrow}
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl lg:text-5xl lg:leading-[1.1]">
                {currentSlide.title}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#6e6e73] sm:text-lg">
                {currentSlide.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={currentSlide.ctaHref}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1d1d1f] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#333336]"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={currentSlide.secondaryCtaHref}
                  className="inline-flex h-12 items-center rounded-full border border-[#d2d2d7] bg-white px-6 text-sm font-semibold text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
                >
                  {currentSlide.secondaryCtaLabel}
                </Link>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 sm:aspect-[16/11]">
                <Image
                  src={currentSlide.desktopImage}
                  alt={currentSlide.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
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
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#e8e8ed] bg-white/70 px-6 py-3.5 backdrop-blur-sm sm:px-10">
            <div className="flex items-center gap-2">
              {slides.map((slide, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`${content.hero.slideDotPrefix} ${idx + 1}`}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`h-2.5 rounded-full transition-all ${
                      isSelected ? 'w-8 bg-[#1d1d1f]' : 'w-2.5 bg-[#d2d2d7] hover:bg-[#86868b]'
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label={content.hero.nextSlideLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
