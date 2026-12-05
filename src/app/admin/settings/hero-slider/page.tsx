"use client";

import { useEffect, useState } from "react";
import { GripVertical, Image as ImageIcon, Video, ChevronDown, ChevronUp, Eye, EyeOff } from "lucide-react";
import { adminApi, ApiError, mediaUrl } from "@/lib/admin/api";
import { useAdminToast } from "@/lib/admin/toast";
import { Badge, Card, ConfirmButton, ErrorState, Field, inputClass, LoadingState, PageHeader, PrimaryButton, SecondaryButton } from "@/components/admin/ui";
import ImageManager from "@/components/admin/ImageManager";

interface MediaRef {
  id: string;
  url: string;
  altText: string;
}
interface HeroSlide {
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
  sortOrder: number;
  isActive: boolean;
  desktopMedia: MediaRef | null;
  mobileMedia: MediaRef | null;
  posterMedia: MediaRef | null;
}

const OBJECT_POSITIONS = ["center center", "top center", "bottom center", "center left", "center right", "top left", "top right", "bottom left", "bottom right"];

interface FormState {
  mediaType: "IMAGE" | "VIDEO";
  badgeEn: string;
  badgeAr: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  ctaTextEn: string;
  ctaTextAr: string;
  ctaUrl: string;
  overlayOpacity: number;
  objectPosition: string;
  durationMs: number;
}

const emptyForm: FormState = {
  mediaType: "IMAGE",
  badgeEn: "",
  badgeAr: "",
  titleEn: "",
  titleAr: "",
  descriptionEn: "",
  descriptionAr: "",
  ctaTextEn: "",
  ctaTextAr: "",
  ctaUrl: "",
  overlayOpacity: 0.45,
  objectPosition: "center center",
  durationMs: 6000,
};

function toForm(s: HeroSlide): FormState {
  return {
    mediaType: s.mediaType,
    badgeEn: s.badgeEn ?? "",
    badgeAr: s.badgeAr ?? "",
    titleEn: s.titleEn,
    titleAr: s.titleAr ?? "",
    descriptionEn: s.descriptionEn ?? "",
    descriptionAr: s.descriptionAr ?? "",
    ctaTextEn: s.ctaTextEn ?? "",
    ctaTextAr: s.ctaTextAr ?? "",
    ctaUrl: s.ctaUrl ?? "",
    overlayOpacity: Number(s.overlayOpacity),
    objectPosition: s.objectPosition,
    durationMs: s.durationMs,
  };
}

/** Strips empty-string optional fields before sending — the DTO's `@Length(1, …)` rejects an
 *  explicit empty string, and omitting the key (vs. sending "") is what tells Prisma to leave the
 *  existing value alone on PATCH rather than fail validation. */
function cleanPayload(form: FormState): Record<string, unknown> {
  const out: Record<string, unknown> = {
    mediaType: form.mediaType,
    titleEn: form.titleEn,
    ctaUrl: form.ctaUrl.trim() || undefined,
    overlayOpacity: form.overlayOpacity,
    objectPosition: form.objectPosition,
    durationMs: form.durationMs,
  };
  for (const key of ["badgeEn", "badgeAr", "titleAr", "descriptionEn", "descriptionAr", "ctaTextEn", "ctaTextAr"] as const) {
    const v = form[key].trim();
    if (v) out[key] = v;
  }
  return out;
}

function SlideFormFields({ form, onChange }: { form: FormState; onChange: (next: FormState) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Media type">
        <select value={form.mediaType} onChange={(e) => onChange({ ...form, mediaType: e.target.value as "IMAGE" | "VIDEO" })} className={inputClass}>
          <option value="IMAGE">Image</option>
          <option value="VIDEO">Video</option>
        </select>
      </Field>
      <Field label="Object position">
        <select value={form.objectPosition} onChange={(e) => onChange({ ...form, objectPosition: e.target.value })} className={inputClass}>
          {OBJECT_POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Title (English)">
        <input required value={form.titleEn} onChange={(e) => onChange({ ...form, titleEn: e.target.value })} className={inputClass} />
      </Field>
      <Field label="Title (Arabic)" hint="Optional">
        <input dir="rtl" value={form.titleAr} onChange={(e) => onChange({ ...form, titleAr: e.target.value })} className={inputClass} />
      </Field>

      <Field label="Badge (English)" hint="Optional — small label above the title">
        <input value={form.badgeEn} onChange={(e) => onChange({ ...form, badgeEn: e.target.value })} className={inputClass} />
      </Field>
      <Field label="Badge (Arabic)" hint="Optional">
        <input dir="rtl" value={form.badgeAr} onChange={(e) => onChange({ ...form, badgeAr: e.target.value })} className={inputClass} />
      </Field>

      <Field label="Description (English)" hint="Optional">
        <textarea rows={2} value={form.descriptionEn} onChange={(e) => onChange({ ...form, descriptionEn: e.target.value })} className={inputClass} />
      </Field>
      <Field label="Description (Arabic)" hint="Optional">
        <textarea dir="rtl" rows={2} value={form.descriptionAr} onChange={(e) => onChange({ ...form, descriptionAr: e.target.value })} className={inputClass} />
      </Field>

      <Field label="CTA button text (English)" hint="Optional — shown only if a CTA URL is set too">
        <input value={form.ctaTextEn} onChange={(e) => onChange({ ...form, ctaTextEn: e.target.value })} className={inputClass} />
      </Field>
      <Field label="CTA button text (Arabic)" hint="Optional">
        <input dir="rtl" value={form.ctaTextAr} onChange={(e) => onChange({ ...form, ctaTextAr: e.target.value })} className={inputClass} />
      </Field>

      <Field label="CTA URL" hint="e.g. #booking-search or /hotels">
        <input value={form.ctaUrl} onChange={(e) => onChange({ ...form, ctaUrl: e.target.value })} className={inputClass} />
      </Field>
      <Field label="Slide duration (seconds)" hint="1–60 seconds of autoplay before advancing">
        <input
          type="number"
          min={1}
          max={60}
          step={0.5}
          value={form.durationMs / 1000}
          onChange={(e) => onChange({ ...form, durationMs: Math.round(Number(e.target.value) * 1000) })}
          className={inputClass}
        />
      </Field>

      <div className="sm:col-span-2">
        <Field label={`Overlay darkness — ${Math.round(form.overlayOpacity * 100)}%`} hint="How dark the gradient over the background media is, for text readability">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={form.overlayOpacity}
            onChange={(e) => onChange({ ...form, overlayOpacity: Number(e.target.value) })}
            className="w-full"
          />
        </Field>
      </div>
    </div>
  );
}

function SlidePreview({ slide }: { slide: HeroSlide }) {
  const previewUrl = slide.posterMedia?.url ?? slide.desktopMedia?.url ?? null;
  return (
    <div className="relative flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-900">
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrl(previewUrl)} alt="" className="h-full w-full object-cover" />
      ) : (
        <ImageIcon size={18} className="text-slate-500" />
      )}
      {slide.mediaType === "VIDEO" && (
        <span className="absolute bottom-1 right-1 rounded bg-black/60 p-0.5">
          <Video size={10} className="text-white" />
        </span>
      )}
    </div>
  );
}

export default function AdminHeroSliderPage() {
  const { notify } = useAdminToast();
  const [slides, setSlides] = useState<HeroSlide[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<FormState>(emptyForm);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function load() {
    adminApi
      .get<HeroSlide[]>("/admin/hero-slides")
      .then((rows) => {
        setError(null);
        setSlides(rows);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load hero slides"));
  }
  useEffect(load, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await adminApi.post("/admin/hero-slides", { ...cleanPayload(createForm), sortOrder: slides?.length ?? 0 });
      notify("success", "Slide created — upload media and activate it when ready");
      setCreateForm(emptyForm);
      setShowCreate(false);
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to create slide");
    } finally {
      setCreating(false);
    }
  }

  async function save(id: string, e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.patch(`/admin/hero-slides/${id}`, cleanPayload(editForm));
      notify("success", "Slide updated");
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to update slide");
    } finally {
      setSaving(false);
    }
  }

  async function setActive(id: string, isActive: boolean) {
    try {
      await adminApi.patch(`/admin/hero-slides/${id}/active`, { isActive });
      notify("success", isActive ? "Slide activated" : "Slide deactivated");
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to update slide");
    }
  }

  async function remove(id: string) {
    try {
      await adminApi.delete(`/admin/hero-slides/${id}`);
      notify("success", "Slide deleted");
      if (editingId === id) setEditingId(null);
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to delete slide");
    }
  }

  async function reorder(from: number, to: number) {
    if (!slides || from === to) return;
    const next = [...slides];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setSlides(next);
    try {
      await Promise.all(next.map((s, i) => (s.sortOrder === i ? null : adminApi.patch(`/admin/hero-slides/${s.id}`, { sortOrder: i }))));
      load();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Failed to reorder slides");
      load();
    }
  }

  if (error) return <ErrorState message={error} />;
  if (!slides) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homepage Slider"
        description="Manage the cinematic hero carousel shown at the top of the homepage. Changes go live immediately — no deploy needed."
        action={
          <PrimaryButton
            onClick={() => {
              setCreateForm(emptyForm);
              setShowCreate((v) => !v);
            }}
          >
            {showCreate ? "Close" : "New slide"}
          </PrimaryButton>
        }
      />

      {showCreate && (
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-800">New slide</h2>
          <form onSubmit={create} className="space-y-4">
            <SlideFormFields form={createForm} onChange={setCreateForm} />
            <PrimaryButton type="submit" disabled={creating || !createForm.titleEn.trim()}>
              {creating ? "Creating…" : "Create slide"}
            </PrimaryButton>
          </form>
        </Card>
      )}

      {slides.length === 0 && !showCreate && (
        <Card className="p-8 text-center text-sm text-slate-500">
          No slides yet — the homepage falls back to its default static hero. Create a slide and activate it to replace it with the carousel.
        </Card>
      )}

      <div className="space-y-3">
        {slides.map((slide, i) => {
          const isEditing = editingId === slide.id;
          return (
            <Card key={slide.id} className={`overflow-hidden ${dragIndex === i ? "opacity-50" : ""}`}>
              <div
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) void reorder(dragIndex, i);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className="flex items-center gap-3 p-3"
              >
                <button type="button" aria-label="Drag to reorder" className="cursor-grab text-slate-400 hover:text-slate-600 active:cursor-grabbing">
                  <GripVertical size={18} />
                </button>
                <SlidePreview slide={slide} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800">{slide.titleEn}</p>
                  {slide.titleAr && (
                    <p dir="rtl" className="truncate text-sm text-slate-500">
                      {slide.titleAr}
                    </p>
                  )}
                </div>
                <Badge tone={slide.isActive ? "success" : "neutral"}>{slide.isActive ? "Active" : "Inactive"}</Badge>
                <SecondaryButton type="button" onClick={() => setActive(slide.id, !slide.isActive)} title={slide.isActive ? "Deactivate" : "Activate"}>
                  {slide.isActive ? <EyeOff size={15} /> : <Eye size={15} />}
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    if (isEditing) {
                      setEditingId(null);
                    } else {
                      setEditForm(toForm(slide));
                      setEditingId(slide.id);
                    }
                  }}
                >
                  {isEditing ? (
                    <>
                      Close <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      Edit <ChevronDown size={14} />
                    </>
                  )}
                </SecondaryButton>
                <ConfirmButton label="Delete" confirmLabel="Delete this slide?" onConfirm={() => remove(slide.id)} />
              </div>

              {isEditing && (
                <div className="space-y-6 border-t border-slate-100 p-5">
                  <form onSubmit={(e) => save(slide.id, e)} className="space-y-4">
                    <SlideFormFields form={editForm} onChange={setEditForm} />
                    <PrimaryButton type="submit" disabled={saving || !editForm.titleEn.trim()}>
                      {saving ? "Saving…" : "Save changes"}
                    </PrimaryButton>
                  </form>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Desktop {slide.mediaType === "VIDEO" ? "video" : "image"}</h3>
                      <ImageManager ownerType="HERO_SLIDE_DESKTOP" ownerId={slide.id} />
                    </div>
                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Mobile {slide.mediaType === "VIDEO" ? "video" : "image"} (optional)</h3>
                      <ImageManager ownerType="HERO_SLIDE_MOBILE" ownerId={slide.id} />
                    </div>
                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {slide.mediaType === "VIDEO" ? "Poster image (shown before video plays)" : "Poster image (optional)"}
                      </h3>
                      <ImageManager ownerType="HERO_SLIDE_POSTER" ownerId={slide.id} />
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
