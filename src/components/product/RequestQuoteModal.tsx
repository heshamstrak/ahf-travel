"use client";

import { FormEvent, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useApp } from "@/context/AppProvider";
import { submitInquiry, type InquiryServiceType } from "@/services/inquiries.service";
import { ApiError } from "@/lib/api/client";
import type { LocationRef } from "@/lib/api/types";
import { required, phone as phoneValidator } from "@/lib/validation";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import DateInput from "@/components/ui/DateInput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ExtraField {
  /** English label stored as the key in `details` — stable storage, independent of the customer's
   *  UI locale. The admin dashboard that reads it back is English-only (a known, disclosed
   *  limitation), so this must never be translated. */
  key: string;
  /** i18n key under the "quote" namespace for the field's displayed label. */
  labelKey: string;
  type: "date" | "time" | "number";
  min?: number;
}

/** Relevant dates/guest counts per service type — shown inline in the form "when applicable",
 *  per the brief, rather than inherited from whatever the booking widget elsewhere happens to
 *  have selected (a CONTACT_FOR_PRICE page never renders that widget at all). */
const EXTRA_FIELDS: Record<InquiryServiceType, ExtraField[]> = {
  HOTEL: [
    { key: "Check-in", labelKey: "checkIn", type: "date" },
    { key: "Check-out", labelKey: "checkOut", type: "date" },
    { key: "Guests", labelKey: "guests", type: "number", min: 1 },
  ],
  TOUR: [
    { key: "Preferred date", labelKey: "preferredDate", type: "date" },
    { key: "Participants", labelKey: "participants", type: "number", min: 1 },
  ],
  CAR: [
    { key: "Pick-up date", labelKey: "pickupDate", type: "date" },
    { key: "Pick-up time", labelKey: "pickupTime", type: "time" },
    { key: "Return date", labelKey: "returnDate", type: "date" },
    { key: "Return time", labelKey: "returnTime", type: "time" },
  ],
  TRANSFER: [
    { key: "Transfer date", labelKey: "transferDate", type: "date" },
    { key: "Passengers", labelKey: "passengers", type: "number", min: 1 },
  ],
  PACKAGE: [
    { key: "Preferred travel date", labelKey: "preferredDate", type: "date" },
    { key: "Travellers", labelKey: "travellers", type: "number", min: 1 },
  ],
  CONFERENCE_EVENT: [
    { key: "Preferred date", labelKey: "preferredDate", type: "date" },
    { key: "Attendees", labelKey: "attendees", type: "number", min: 1 },
  ],
};

/** CAR gets a pick-up/return location pair; no other service type currently has a comparable
 *  location concept exposed to this form. */
const LOCATION_SERVICE_TYPES: InquiryServiceType[] = ["CAR"];

interface RequestQuoteModalProps {
  open: boolean;
  onClose: () => void;
  serviceType: InquiryServiceType;
  /** Omit when the inquiry isn't about one specific listing (e.g. a general "need a custom
   *  transfer?" prompt with no route picked yet) — still a valid, fully supported inquiry. */
  serviceId?: string;
  /** Display only — the backend re-resolves the authoritative name itself from serviceId. */
  serviceLabel?: string;
  /** Pre-fills the extra-fields (e.g. the specific room/rate the customer clicked "Request a
   *  Quote" on, or the dates/location already selected on the page). Still fully editable —
   *  these are starting values, not a locked summary. Re-applied whenever the modal opens. */
  initialDetails?: Record<string, string>;
  /** Only meaningful for CAR — pick-up/return location choices. */
  locations?: LocationRef[];
}

export default function RequestQuoteModal({
  open,
  onClose,
  serviceType,
  serviceId,
  serviceLabel,
  initialDetails,
  locations,
}: RequestQuoteModalProps) {
  const t = useTranslations("quote");
  const locale = useLocale();
  const { user } = useApp();
  const [name, setName] = useState(user ? `${user.firstName} ${user.lastName}` : "");
  const [phoneValue, setPhoneValue] = useState(user?.phone ?? "");
  const [emailValue, setEmailValue] = useState(user?.email ?? "");
  const [message, setMessage] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [pickupLocationId, setPickupLocationId] = useState("");
  const [returnLocationId, setReturnLocationId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  const fields = EXTRA_FIELDS[serviceType];
  const showLocations = LOCATION_SERVICE_TYPES.includes(serviceType) && (locations?.length ?? 0) > 0;

  // Re-seed from the page's current context on every open→close→open cycle, rather than once on
  // mount — the same modal instance is reused across repeated opens (e.g. one "Request a Quote"
  // per room card), so stale values from a previous open must not leak into the next one. Adjusting
  // state during render (not in an effect) per https://react.dev/learn/you-might-not-need-an-effect
  // — React re-renders immediately with the new state before anything is painted.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setExtra(initialDetails ?? {});
      setPickupLocationId(locations?.[0]?.id ?? "");
      setReturnLocationId(locations?.[0]?.id ?? "");
    }
  }

  function reset() {
    setMessage("");
    setErrors({});
    setSubmitError(null);
    setSent(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next: Record<string, string> = {
      name: required(name, "Please enter your full name") ?? "",
      phone: phoneValidator(phoneValue) ?? "",
    };
    if (emailValue.trim() && !EMAIL_RE.test(emailValue.trim())) next.email = "Enter a valid email address";
    const filtered = Object.fromEntries(Object.entries(next).filter(([, v]) => v));
    setErrors(filtered);
    if (Object.keys(filtered).length > 0) return;

    const details: Record<string, string> = { ...extra };
    if (showLocations) {
      const pickupName = locations?.find((l) => l.id === pickupLocationId)?.name;
      const returnName = locations?.find((l) => l.id === returnLocationId)?.name;
      if (pickupName) details["Pick-up location"] = pickupName;
      if (returnName) details["Return location"] = returnName;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitInquiry({
        name: name.trim(),
        phone: phoneValue.trim(),
        ...(emailValue.trim() ? { email: emailValue.trim() } : {}),
        ...(message.trim() ? { message: message.trim() } : {}),
        productType: serviceType,
        ...(serviceId ? { productId: serviceId } : {}),
        ...(Object.keys(details).length > 0 ? { details } : {}),
        locale: locale === "ar" ? "ar" : "en",
        source: "product_detail",
      });
      setSent(true);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : t("genericError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title={serviceLabel ? t("modalTitle", { service: serviceLabel }) : t("modalTitleGeneric")}>
      {sent ? (
        <div role="status" className="space-y-3 py-6 text-center">
          <h3 className="font-display text-xl font-medium text-slate-900">{t("thanksTitle", { name: name.split(" ")[0] })}</h3>
          <p className="text-sm text-slate-600">{t("thanksBody")}</p>
          <Button variant="outline" onClick={handleClose} className="mt-2">
            {t("close")}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label={t("fullName")} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
            <Input label={t("phone")} type="tel" value={phoneValue} error={errors.phone} onChange={(e) => setPhoneValue(e.target.value)} />
          </div>
          <Input label={t("email")} type="email" value={emailValue} error={errors.email} onChange={(e) => setEmailValue(e.target.value)} />

          {fields.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fields.map((f) =>
                f.type === "number" ? (
                  <Input
                    key={f.key}
                    label={t(f.labelKey)}
                    type="number"
                    min={f.min}
                    value={extra[f.key] ?? ""}
                    onChange={(e) => setExtra((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  />
                ) : f.type === "time" ? (
                  <Input
                    key={f.key}
                    label={t(f.labelKey)}
                    type="time"
                    value={extra[f.key] ?? ""}
                    onChange={(e) => setExtra((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  />
                ) : (
                  <DateInput key={f.key} label={t(f.labelKey)} value={extra[f.key] ?? ""} onChange={(e) => setExtra((prev) => ({ ...prev, [f.key]: e.target.value }))} />
                ),
              )}
            </div>
          ) : null}

          {showLocations ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label={t("pickupLocation")}
                value={pickupLocationId}
                onChange={(e) => setPickupLocationId(e.target.value)}
                options={(locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
              />
              <Select
                label={t("returnLocation")}
                value={returnLocationId}
                onChange={(e) => setReturnLocationId(e.target.value)}
                options={(locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="quote-message" className="mb-1.5 block text-sm font-medium text-slate-700">
              {t("message")}
            </label>
            <textarea
              id="quote-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("messagePlaceholder")}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            />
          </div>

          {submitError ? (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? t("sending") : t("sendRequest")}
          </Button>
        </form>
      )}
    </Modal>
  );
}
