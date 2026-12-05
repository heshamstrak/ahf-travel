"use client";

import { useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Briefcase, CheckCircle2, DoorOpen, Fuel, Gauge, ShieldCheck, Snowflake, Users, Wallet, Zap } from "lucide-react";
import { Car } from "@/data/types";
import type { LocationRef } from "@/lib/api/types";
import { addDays, businessToday, nightsBetween } from "@/lib/dates";
import ImageGallery from "@/components/ui/ImageGallery";
import Stepper from "@/components/ui/Stepper";
import DateInput from "@/components/ui/DateInput";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import FavoriteButton from "@/components/ui/FavoriteButton";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import EstimateCard from "@/components/booking/EstimateCard";
import PriceDisplay from "@/components/ui/PriceDisplay";
import ContactForPriceCta from "@/components/product/ContactForPriceCta";

const YOUNG_DRIVER_FEE_EGP = 150;

export default function CarDetail({ car, locations, whatsappNumber }: { car: Car; locations: LocationRef[]; whatsappNumber: string | null }) {
  const t = useTranslations("carDetail");
  const tNav = useTranslations("nav");
  const router = useRouter();
  const [pickupDate, setPickupDate] = useState(() => businessToday());
  const [dropoffDate, setDropoffDate] = useState(() => addDays(businessToday(), 3));
  const [pickupTime, setPickupTime] = useState("10:00");
  const [pickupLocationId, setPickupLocationId] = useState(locations[0]?.id ?? "");
  const [driverAge, setDriverAge] = useState(30);
  const bookable = car.pricingMode === "FIXED_PRICE" && car.pricePerDay !== null;

  const days = Math.max(1, nightsBetween(pickupDate, dropoffDate));
  const valid = dropoffDate > pickupDate && pickupLocationId !== "";
  const estimateEGP = valid && bookable ? (car.pricePerDay as number) * days + (driverAge < 25 ? YOUNG_DRIVER_FEE_EGP * days : 0) : null;

  const book = () => {
    if (!valid) return;
    const q = new URLSearchParams({
      type: "car",
      id: car.id,
      pickupLocationId,
      pickupDate,
      pickupTime,
      dropoffDate,
      driverAge: String(driverAge),
    });
    router.push(`/checkout?${q.toString()}`);
  };

  const specs = [
    { key: "passengers", icon: Users, label: t("passengers"), value: String(car.passengers) },
    { key: "luggage", icon: Briefcase, label: t("luggage"), value: String(car.bags) },
    { key: "doors", icon: DoorOpen, label: t("doors"), value: String(car.doors) },
    { key: "transmission", icon: Zap, label: t("transmission"), value: car.transmission },
    { key: "ac", icon: Snowflake, label: t("airConditioning"), value: car.airConditioning ? t("yes") : t("no") },
    { key: "mileage", icon: Gauge, label: t("mileage"), value: car.mileageIncluded },
    { key: "fuel", icon: Fuel, label: t("fuelPolicy"), value: car.fuelPolicy },
    { key: "minAge", icon: ShieldCheck, label: t("minDriverAge"), value: String(car.minDriverAge) },
  ].filter((s) => s.value !== "");

  return (
    <div className="mx-auto max-w-8xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Breadcrumbs items={[{ label: tNav("home"), href: "/" }, { label: tNav("cars"), href: "/cars" }, { label: car.name }]} />
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[3fr_2fr]">
        {/* Left column — gallery only, ~60% of the width at desktop. */}
        <div className="relative min-w-0">
          <ImageGallery images={car.gallery} alt={car.name} />
          <FavoriteButton type="car" id={car.id} label={car.name} className="absolute end-4 top-4 z-10" />
        </div>

        {/* Right column — category, heading, specs, inclusions, pricing. ~40% at desktop. */}
        <div className="min-w-0 space-y-8">
          <div>
            <span className="inline-flex items-center rounded-full bg-gold-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gold-700">
              {car.category}
            </span>
            <h1 className="mt-3 font-display text-3xl font-medium text-slate-900 sm:text-4xl">
              {car.brand} {car.name}
            </h1>
          </div>

          <section aria-labelledby="specs" className="space-y-3">
            <h2 id="specs" className="font-display text-lg font-medium text-slate-900">
              {t("specifications")}
            </h2>
            <dl className="grid grid-cols-2 gap-3">
              {specs.map((s) => (
                <div key={s.key} className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-white p-3">
                  <s.icon size={16} className="mt-0.5 shrink-0 text-brand-600" />
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-500">{s.label}</dt>
                    <dd className="truncate text-sm font-medium text-slate-900">{s.value}</dd>
                  </div>
                </div>
              ))}
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-white p-3">
                <Wallet size={16} className="mt-0.5 shrink-0 text-brand-600" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">{t("securityDeposit")}</dt>
                  <dd className="truncate text-sm font-medium text-slate-900">
                    <PriceDisplay amountEGP={car.depositEGP} />
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {car.insurance.length > 0 ? (
            <section aria-labelledby="included" className="space-y-3">
              <h2 id="included" className="font-display text-lg font-medium text-slate-900">
                {t("includedInRental")}
              </h2>
              <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {car.insurance.map((i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle2 size={16} className="shrink-0 text-brand-600" />
                    {i}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {!bookable ? (
            <ContactForPriceCta
              productName={car.name}
              productType="CAR"
              productId={car.id}
              whatsappNumber={whatsappNumber}
              productPath={`/cars/${car.slug}`}
              locations={locations}
              details={{
                "Pick-up date": pickupDate,
                "Pick-up time": pickupTime,
                "Return date": dropoffDate,
                "Driver age": String(driverAge),
                ...(locations.find((l) => l.id === pickupLocationId)?.name ? { "Pick-up location": locations.find((l) => l.id === pickupLocationId)!.name } : {}),
              }}
            />
          ) : locations.length === 0 ? (
            // No pick-up branches are configured for this car yet — show that plainly instead of a
            // booking form, price and action that can never actually complete.
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
              <h2 className="font-display text-lg font-medium text-slate-900">{t("notYetAvailable")}</h2>
              <p className="mt-2">{t("noPickupBranches")}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <h2 className="font-display text-lg font-medium text-slate-900">{t("rentalDetails")}</h2>
                <Select
                  label={t("pickupLocation")}
                  value={pickupLocationId}
                  onChange={(e) => setPickupLocationId(e.target.value)}
                  options={locations.map((l) => ({ value: l.id, label: l.name }))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <DateInput label={t("pickupDate")} value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} />
                  <Input label={t("pickupTime")} type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} />
                  <DateInput label={t("dropoffDate")} value={dropoffDate} error={valid ? undefined : t("mustBeAfterPickup")} onChange={(e) => setDropoffDate(e.target.value)} />
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <Stepper label={t("driverAge")} value={driverAge} min={18} max={80} onChange={setDriverAge} />
                </div>
                {driverAge < 25 ? <p className="text-xs text-gold-700">{t("youngDriverSurcharge")}</p> : null}
              </div>

              <EstimateCard
                image={car.image}
                title={car.name}
                subtitle={`${car.category} · ${car.transmission}`}
                quantityLabel={`${days} day(s)`}
                estimateLabel={`${car.name} × ${days} day(s)`}
                estimateEGP={estimateEGP}
              >
                <p className="text-xs text-slate-500">
                  {t("includedMileage", { mileage: car.mileageIncluded })} {t("depositHeld", { amount: `${car.depositEGP.toLocaleString("en-US")} EGP` })}
                </p>
              </EstimateCard>
              <Button className="w-full" size="lg" onClick={book} disabled={!valid}>
                {t("bookNow", { days })}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Secondary content — full width, below the primary gallery/details grid. */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-2">
        {car.rentalConditions.length > 0 ? (
          <section aria-labelledby="conditions" className="space-y-3">
            <h2 id="conditions" className="font-display text-2xl font-medium text-slate-900">
              {t("rentalConditions")}
            </h2>
            <ul className="list-disc space-y-2 ps-5 text-sm text-slate-700">
              {car.rentalConditions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {car.pickupInfo ? (
          <section aria-labelledby="pickup" className="space-y-3 rounded-2xl bg-sand-50 p-6">
            <h2 id="pickup" className="font-display text-xl font-medium text-slate-900">
              {t("pickupInformation")}
            </h2>
            <p className="text-sm text-slate-700">{car.pickupInfo}</p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
