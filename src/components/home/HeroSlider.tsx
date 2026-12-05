"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Button from "@/components/ui/Button";
import { images } from "@/data/images";
import type { HeroSlide } from "@/services/hero-slides.service";

const FALLBACK_IMAGE_URL = images.hero;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * The homepage hero carousel. Rendered as a sibling of `<BookingSearch>` in page.tsx, exactly like
 * the static `<Hero>` it replaces — the search widget lives entirely outside this component's tree
 * and never remounts when a slide changes.
 */
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const locale = useLocale();
  const t = useTranslations("hero");
  const isRtl = locale === "ar";
  const reducedMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  // Hover/focus pausing and the explicit pause button are independent: moving the mouse away
  // from the carousel must not silently cancel a pause the user asked for.
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const paused = userPaused || hovering;
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const count = slides.length;
  const showControls = count > 1;
  const current = slides[index];

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % count) + count) % count);
    },
    [count],
  );
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);
  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);

  // Autoplay — one timer per active slide, using that slide's own configured duration. Cleared on
  // every dependency change (slide change, pause, reduced motion) so there's never more than one
  // timer alive.
  useEffect(() => {
    if (!showControls || paused || reducedMotion) return;
    const duration = current?.durationMs ?? 6000;
    const timer = setTimeout(() => goNext(), duration);
    return () => clearTimeout(timer);
  }, [index, paused, reducedMotion, showControls, current, goNext]);

  // Keyboard navigation — RTL-aware: the visual "previous" direction is the opposite arrow key.
  useEffect(() => {
    if (!showControls) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        if (isRtl) goNext();
        else goPrev();
      } else if (e.key === "ArrowRight") {
        if (isRtl) goPrev();
        else goNext();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showControls, isRtl, goNext, goPrev]);

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    const swipedLeft = delta < 0;
    // A left swipe reveals the next slide in LTR; the same physical gesture reveals the previous
    // slide in RTL, matching how the track itself is mirrored below.
    if (swipedLeft) {
      if (isRtl) goPrev();
      else goNext();
    } else {
      if (isRtl) goNext();
      else goPrev();
    }
  }

  if (count === 0) return null;

  return (
    <section
      className="relative flex min-h-[85vh] items-center overflow-hidden pt-28 pb-36 sm:min-h-[90vh] sm:pb-44"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div
        ref={trackRef}
        className="absolute inset-0 flex transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(${isRtl ? index * 100 : -index * 100}%)` }}
      >
        {slides.map((slide, i) => (
          <SlideMedia
            key={slide.id}
            slide={slide}
            isActive={i === index}
            priority={i === 0}
            videoFailed={Boolean(videoFailed[slide.id])}
            onVideoError={() => setVideoFailed((prev) => ({ ...prev, [slide.id]: true }))}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto w-full max-w-8xl px-4 sm:px-6 lg:px-8">
        <div key={current.id} className="hero-slide-text flex max-w-2xl flex-col items-start text-left rtl:items-end rtl:text-right">
          {(isRtl ? current.badgeAr : current.badgeEn) && (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
              {isRtl ? current.badgeAr : current.badgeEn}
            </span>
          )}
          <h1 className="mt-6 font-display text-4xl font-medium leading-tight text-balance text-white sm:text-5xl lg:text-6xl">
            {(isRtl ? current.titleAr : current.titleEn) || current.titleEn}
          </h1>
          {(isRtl ? current.descriptionAr : current.descriptionEn) && (
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">{isRtl ? current.descriptionAr : current.descriptionEn}</p>
          )}
          {(isRtl ? current.ctaTextAr : current.ctaTextEn) && current.ctaUrl && (
            <div className="mt-8">
              <Button href={current.ctaUrl} size="lg">
                {isRtl ? current.ctaTextAr : current.ctaTextEn}
                {isRtl ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
              </Button>
            </div>
          )}
        </div>
      </div>

      {showControls && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label={t("previousSlide")}
            className="absolute start-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-white/25 sm:start-6"
          >
            {isRtl ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={t("nextSlide")}
            className="absolute end-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-white/25 sm:end-6"
          >
            {isRtl ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
          </button>

          <div className="absolute bottom-6 start-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rtl:translate-x-1/2">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? t("play") : t("pause")}
              className="rounded-full bg-white/15 p-1.5 text-white backdrop-blur-sm hover:bg-white/25"
            >
              {userPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <div className="flex items-center gap-2">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={t("goToSlide", { number: i + 1 })}
                  aria-current={i === index}
                  className="h-1.5 w-8 overflow-hidden rounded-full bg-white/30"
                >
                  {i === index && (
                    <span
                      className="block h-full bg-white"
                      style={
                        paused || reducedMotion
                          ? { width: "100%" }
                          : {
                              width: "100%",
                              transformOrigin: isRtl ? "right" : "left",
                              animation: `hero-progress ${(current?.durationMs ?? 6000) / 1000}s linear forwards`,
                            }
                      }
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function SlideMedia({
  slide,
  isActive,
  priority,
  videoFailed,
  onVideoError,
}: {
  slide: HeroSlide;
  isActive: boolean;
  priority: boolean;
  videoFailed: boolean;
  onVideoError: () => void;
}) {
  const desktopUrl = slide.desktopMedia?.url ?? FALLBACK_IMAGE_URL;
  const mobileUrl = slide.mobileMedia?.url ?? null;
  const posterUrl = slide.posterMedia?.url ?? (slide.mediaType === "IMAGE" ? desktopUrl : undefined);
  const altText = slide.desktopMedia?.altText || slide.titleEn;
  const overlay = Number(slide.overlayOpacity);

  const showVideo = slide.mediaType === "VIDEO" && isActive && !videoFailed;

  return (
    <div className="relative h-full w-full shrink-0 grow-0 basis-full overflow-hidden" aria-hidden={!isActive}>
      <div className={`absolute inset-0 ${isActive ? "hero-slide-media" : ""}`} style={{ objectPosition: slide.objectPosition }}>
        {showVideo ? (
          <video
            key={slide.id}
            autoPlay
            muted
            loop
            playsInline
            poster={posterUrl}
            preload={isActive ? "auto" : "none"}
            onError={onVideoError}
            className="h-full w-full object-cover"
            style={{ objectPosition: slide.objectPosition }}
          >
            {mobileUrl && <source media="(max-width: 639px)" src={mobileUrl} />}
            <source src={desktopUrl} />
          </video>
        ) : (
          <>
            {/* Mobile-specific image, when one is configured — otherwise the desktop image covers
             *  every breakpoint, same as the static Hero it replaces. */}
            {mobileUrl && (
              <Image
                src={mobileUrl}
                alt={altText}
                fill
                sizes="100vw"
                priority={priority}
                unoptimized
                className="object-cover sm:hidden"
                style={{ objectPosition: slide.objectPosition }}
              />
            )}
            <Image
              src={slide.mediaType === "VIDEO" ? (posterUrl ?? desktopUrl) : desktopUrl}
              alt={altText}
              fill
              sizes="100vw"
              priority={priority}
              unoptimized={Boolean(slide.desktopMedia || slide.posterMedia)}
              className={mobileUrl ? "hidden object-cover sm:block" : "object-cover"}
              style={{ objectPosition: slide.objectPosition }}
            />
          </>
        )}
      </div>
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, rgba(0,0,0,${Math.min(1, overlay * 1.2)}) 0%, rgba(0,0,0,${Math.min(1, overlay * 0.7)}) 50%, rgba(0,0,0,${Math.min(1, overlay * 1.4)}) 100%)`,
        }}
      />
    </div>
  );
}
