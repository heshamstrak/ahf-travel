"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { adminApi, ApiError } from "@/lib/admin/api";
import { useAdminToast } from "@/lib/admin/toast";
import { Card, ErrorState, Field, inputClass, LoadingState, PageHeader, PrimaryButton } from "@/components/admin/ui";

const WHATSAPP_NUMBER_RE = /^\+?[1-9]\d{6,14}$/;

interface InstapayValue {
  recipientName: string;
  handle: string;
  instructionsText: string;
}
interface SettingRow {
  key: string;
  value: unknown;
  updatedAt: string | null;
}

export default function AdminSettingsPage() {
  const { notify } = useAdminToast();
  const [settings, setSettings] = useState<SettingRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [instapay, setInstapay] = useState<InstapayValue>({ recipientName: "", handle: "", instructionsText: "" });
  const [holdMinutes, setHoldMinutes] = useState(15);
  const [saving, setSaving] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappConfigured, setWhatsappConfigured] = useState(true);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);

  function load() {
    adminApi
      .get<SettingRow[]>("/admin/settings")
      .then((rows) => {
        setError(null);
        setSettings(rows);
        const ip = rows.find((r) => r.key === "payment.instapay")?.value as InstapayValue | undefined;
        if (ip) setInstapay(ip);
        const hm = rows.find((r) => r.key === "booking.holdMinutes")?.value as number | undefined;
        if (hm) setHoldMinutes(hm);
        const wa = rows.find((r) => r.key === "contact.whatsappNumber")?.value as string | null | undefined;
        setWhatsappNumber(wa ?? "");
        setWhatsappConfigured(Boolean(wa));
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load settings"));
  }
  useEffect(load, []);

  async function saveWhatsapp(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = whatsappNumber.trim();
    if (!WHATSAPP_NUMBER_RE.test(trimmed)) {
      setWhatsappError("Enter an international number, e.g. +201001234567 (digits only, optional leading +).");
      return;
    }
    setWhatsappError(null);
    setSavingWhatsapp(true);
    try {
      await adminApi.patch("/admin/settings/contact.whatsappNumber", { value: trimmed });
      notify("success", "WhatsApp number updated — the WhatsApp button will now appear on Contact-for-Price pages.");
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to save");
    } finally {
      setSavingWhatsapp(false);
    }
  }

  async function saveInstapay(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.patch("/admin/settings/payment.instapay", { value: instapay });
      notify("success", "InstaPay instructions updated");
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function saveHoldMinutes(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApi.patch("/admin/settings/booking.holdMinutes", { value: Number(holdMinutes) });
      notify("success", "Hold duration updated");
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to save");
    }
  }

  if (error) return <ErrorState message={error} />;
  if (!settings) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Settings" description="Only an explicit allowlist of configuration keys is editable here — never arbitrary environment or authentication values." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">InstaPay payment instructions</h2>
          <form onSubmit={saveInstapay} className="space-y-4">
            <Field label="Recipient name">
              <input required value={instapay.recipientName} onChange={(e) => setInstapay({ ...instapay, recipientName: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Handle / account number">
              <input required value={instapay.handle} onChange={(e) => setInstapay({ ...instapay, handle: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Instructions shown to customers">
              <textarea required value={instapay.instructionsText} onChange={(e) => setInstapay({ ...instapay, instructionsText: e.target.value })} className={inputClass} rows={4} />
            </Field>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save instructions"}
            </PrimaryButton>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">WhatsApp contact</h2>
          {!whatsappConfigured ? (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <p>
                Not configured — the WhatsApp button is hidden on every Hotel and Car page until a number is saved here. Customers only ever see the
                Request a Quote button in the meantime, never a broken WhatsApp link.
              </p>
            </div>
          ) : null}
          <form onSubmit={saveWhatsapp} className="space-y-4">
            <Field label="Business WhatsApp number" hint="International format, e.g. +201001234567 — this is exactly what wa.me itself requires.">
              <input
                required
                value={whatsappNumber}
                onChange={(e) => {
                  setWhatsappNumber(e.target.value);
                  setWhatsappError(null);
                }}
                placeholder="+201001234567"
                className={inputClass}
              />
              {whatsappError ? <p className="mt-1.5 text-xs text-red-600">{whatsappError}</p> : null}
            </Field>
            <PrimaryButton type="submit" disabled={savingWhatsapp}>
              {savingWhatsapp ? "Saving…" : "Save WhatsApp number"}
            </PrimaryButton>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">Booking policy</h2>
          <form onSubmit={saveHoldMinutes} className="space-y-4">
            <Field label="Hold duration (minutes)" hint="How long a booking holds inventory before PENDING_PAYMENT expires.">
              <input type="number" min={1} max={1440} value={holdMinutes} onChange={(e) => setHoldMinutes(Number(e.target.value))} className={inputClass} />
            </Field>
            <PrimaryButton type="submit">Save</PrimaryButton>
          </form>
        </Card>
      </div>
    </div>
  );
}
