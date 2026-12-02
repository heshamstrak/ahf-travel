"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Send, Tag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { WhatsAppIcon } from "@/components/ui/SocialIcons";
import RequestQuoteModal from "./RequestQuoteModal";
import type { InquiryServiceType } from "@/services/inquiries.service";
import type { LocationRef } from "@/lib/api/types";
import { absoluteUrl } from "@/lib/seo/metadata";

interface ContactForPriceCtaProps {
  productName: string;
  productType: InquiryServiceType;
  productId: string;
  whatsappNumber: string | null;
  /** Relative path to the product's public page (e.g. `/cars/mercedes-amg`) — included in the
   *  WhatsApp message as a real, clickable link back to what's being asked about. */
  productPath: string;
  /** Whatever dates/guest counts/options the page already has selected — enriches the WhatsApp
   *  message and pre-fills the website form, without requiring either to be filled out first. */
  details?: Record<string, string>;
  /** Only meaningful for CAR — pick-up/return location choices for the website form. */
  locations?: LocationRef[];
}

/** Both actions share one height/radius/padding/icon-size so a 2-up grid never ends up with
 *  mismatched buttons — a plain element, not the shared <Button>, because the WhatsApp action is
 *  an external https://wa.me/ link (needs target/rel, not the i18n-aware internal <Link> that
 *  <Button href> renders) and the two need to be pixel-identical siblings either way. */
const ACTION_BASE =
  "inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors";

/** Replaces the price/checkout UI on any detail page when a product's pricingMode is
 *  CONTACT_FOR_PRICE: no price is shown anywhere, and booking is not offered — only a WhatsApp
 *  link and a Request a Quote action, matching the backend's hard rejection of a direct booking
 *  attempt on this product. */
export default function ContactForPriceCta({ productName, productType, productId, whatsappNumber, productPath, details, locations }: ContactForPriceCtaProps) {
  const t = useTranslations("quote");
  const [quoteOpen, setQuoteOpen] = useState(false);

  // A build-time-stable base URL, not window.location.origin: computing that directly in a
  // Client Component's render body bakes the server-rendered (origin-less) value in permanently
  // in production — React's production hydration doesn't repair attribute mismatches the way dev
  // mode does, so the href would never actually pick up the real origin in the browser.
  const productUrl = absoluteUrl(productPath);
  const detailLines = details ? Object.entries(details).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`) : [];
  const message = [`${productType}: ${productName}`, ...detailLines, productUrl].join("\n");
  const waHref = whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/[^\d]/g, "")}?text=${encodeURIComponent(message)}` : null;

  return (
    <div className="@container rounded-xl border border-slate-200 bg-sand-50 p-5">
      <p className="flex items-center gap-2 font-display text-lg font-medium text-slate-900">
        <Tag size={18} className="shrink-0 text-brand-700" />
        {t("contactForPriceTitle")}
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t("contactForPriceBody")}</p>

      {/* Stacked by default; side by side once the CARD (not the viewport) has room for two
       *  equal, comfortably-sized columns. Grid, not flex, so both actions are always exactly
       *  equal-width — no label-driven size drift between them. */}
      <div className={waHref ? "mt-4 grid grid-cols-1 gap-2 @[360px]:grid-cols-2" : "mt-4 grid grid-cols-1 gap-2"}>
        {waHref ? (
          <a href={waHref} target="_blank" rel="noreferrer" className={`${ACTION_BASE} bg-emerald-600 text-white hover:bg-emerald-700`}>
            <WhatsAppIcon className="h-[18px] w-[18px] shrink-0" />
            {t("whatsappUs")}
          </a>
        ) : null}
        <button
          type="button"
          onClick={() => setQuoteOpen(true)}
          className={`${ACTION_BASE} border border-slate-200 bg-white text-brand-800 hover:border-brand-300 hover:bg-brand-50`}
        >
          <Send size={18} className="shrink-0" />
          {t("requestQuote")}
        </button>
      </div>

      <Link href="/contact" className="mt-3 inline-block text-xs text-slate-500 hover:text-brand-700 hover:underline">
        {t("orVisitContactPage")}
      </Link>

      <RequestQuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        serviceType={productType}
        serviceId={productId}
        serviceLabel={productName}
        initialDetails={details}
        locations={locations}
      />
    </div>
  );
}
