import { API_BASE } from "@/lib/api/server";

export interface PublicImage {
  url: string;
  altText: string;
  width: number;
  height: number;
  attribution: string | null;
  license: string | null;
  isCover: boolean;
}

export interface HeroSlide {
  id: string;
  mediaType: "IMAGE" | "VIDEO";
  badgeEn: string | null;
  badgeAr: string | null;
  titleEn: string;
  titleAr: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  ctaTextEn: string | null;
  ctaTextAr: string | null;
  ctaUrl: string | null;
  overlayOpacity: string;
  objectPosition: string;
  durationMs: number;
  desktopMedia: PublicImage | null;
  mobileMedia: PublicImage | null;
  posterMedia: PublicImage | null;
}

/** Same deliberate choice as branding.service.ts: a 60s-revalidated fetch, not `serverGet`'s
 *  `cache: "no-store"` — so an admin's change still goes live without a redeploy, without forcing
 *  every page that renders the hero into fully dynamic rendering. Never throws: a fetch failure
 *  returns an empty list, and the homepage falls back to the existing static hero section. */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  try {
    const res = await fetch(`${API_BASE}/hero-slides`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    return (await res.json()) as HeroSlide[];
  } catch {
    return [];
  }
}
