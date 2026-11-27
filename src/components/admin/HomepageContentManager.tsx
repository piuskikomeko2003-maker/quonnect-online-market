"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Eye,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  Rocket,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { CATEGORIES } from "@/lib/market-categories";
import {
  categoryName,
  categoryOptions,
  resolveCta,
} from "@/data/site-defaults";
import { inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type {
  CtaConfig,
  CtaType,
  HeroBanner,
  MegaMenuConfig,
  NavItemConfig,
  SiteContent,
} from "@/types/content";
import type { CategoryId } from "@/types/market";

const TABS = [
  { id: "hero", label: "Hero carousel" },
  { id: "mega", label: "Category mega menus" },
  { id: "nav", label: "Main navigation" },
  { id: "stalls", label: "All Stalls banner" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function newId(prefix: string) {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}`;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function timeLabel(value?: number) {
  if (!value) return "Not saved yet";
  return new Date(value).toLocaleString("en-UG", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HomepageContentManager({ adminEmail }: { adminEmail: string }) {
  const [tab, setTab] = useState<TabId>("hero");
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [published, setPublished] = useState<SiteContent | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("fashion");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"saving" | "publishing" | null>(null);
  const [uploadKey, setUploadKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/admin/content", { cache: "no-store" });
        if (response.status === 401) {
          window.location.reload();
          return;
        }
        const data = (await response.json()) as { draft: SiteContent; published: SiteContent };
        if (!active) return;
        setDraft(data.draft);
        setPublished(data.published);
      } catch {
        if (active) setError("Unable to load content settings.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function update(updater: (current: SiteContent) => SiteContent) {
    setDraft((current) => (current ? updater(clone(current)) : current));
    setDirty(true);
    setNotice("");
  }

  async function uploadImage(file: File, key: string): Promise<string | null> {
    if (file.size > 8 * 1024 * 1024) {
      setError("Images must be 8 MB or smaller.");
      return null;
    }
    setUploadKey(key);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as {
        media?: { url: string };
        error?: string;
      };
      if (!response.ok || !data.media) {
        setError(data.error || "Upload failed.");
        return null;
      }
      return data.media.url;
    } catch {
      setError("Upload failed. Check your connection and try again.");
      return null;
    } finally {
      setUploadKey(null);
    }
  }

  async function saveDraft(): Promise<boolean> {
    if (!draft) return false;
    setBusy("saving");
    setError("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        draft?: SiteContent;
        error?: string;
      };
      if (!response.ok || !data.draft) {
        setError(data.error || "Could not save the draft.");
        return false;
      }
      setDraft(data.draft);
      setDirty(false);
      setNotice("Draft saved. Customers still see the published version.");
      return true;
    } catch {
      setError("Could not save the draft.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    if (!draft) return;
    setBusy("publishing");
    setError("");
    try {
      if (dirty) {
        const saved = await fetch("/api/admin/content", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: draft }),
        });
        const savedData = (await saved.json().catch(() => ({}))) as {
          draft?: SiteContent;
          error?: string;
        };
        if (!saved.ok || !savedData.draft) {
          setError(savedData.error || "Could not save before publishing.");
          return;
        }
        setDraft(savedData.draft);
      }
      const response = await fetch("/api/admin/content/publish", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        published?: SiteContent;
        error?: string;
      };
      if (!response.ok || !data.published) {
        setError(data.error || "Publishing failed.");
        return;
      }
      setPublished(data.published);
      setDraft(data.published);
      setDirty(false);
      setNotice("Published. The customer site is now showing these changes.");
      window.dispatchEvent(new Event("quonnect:content-updated"));
    } catch {
      setError("Publishing failed.");
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="card-surface flex items-center gap-3 p-6 text-xs font-semibold text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-brand" /> Loading homepage content…
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="card-surface p-6 text-sm text-danger">
        {error || "Content settings could not be loaded."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-navy">Homepage & navigation</h2>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
              Manage the hero carousel, category mega menus, main navigation and All Stalls banner.
              Draft changes stay hidden from customers until published.
            </p>
            <p className="mt-1.5 text-[9.5px] text-muted">
              Signed in as <strong className="text-navy">{adminEmail}</strong> · Draft updated {timeLabel(draft.updatedAt)} ·
              Published {timeLabel(published?.publishedAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <a
              href="/?preview=1"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10.5px] font-bold text-navy hover:border-brand hover:text-brand-dark"
            >
              <Eye className="h-3.5 w-3.5" /> Preview draft
            </a>
            <button
              type="button"
              onClick={() => void saveDraft()}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10.5px] font-bold text-navy hover:border-brand hover:text-brand-dark disabled:opacity-60"
            >
              {busy === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save draft
            </button>
            <button
              type="button"
              onClick={() => void publish()}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-[10.5px] font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {busy === "publishing" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
              Publish changes
            </button>
          </div>
        </div>

        <div
          className={cn(
            "mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[10.5px] font-semibold",
            dirty ? "border-amber-300 bg-amber-50 text-amber-800" : "border-line bg-surface text-muted"
          )}
        >
          <span>
            {dirty
              ? "You have unpublished draft changes."
              : "Draft is in sync with the published site."}
          </span>
          <span className="text-[9.5px] font-medium">
            {draft.hero.banners.filter((banner) => banner.enabled).length} live hero slides ·{" "}
            {draft.navigation.filter((item) => item.enabled).length} nav items
          </span>
        </div>

        {error && (
          <p className="mt-2 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2 text-[10.5px] font-semibold text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-2 rounded-lg border border-brand/20 bg-brand-soft/60 px-3 py-2 text-[10.5px] font-semibold text-brand-dark">
            {notice}
          </p>
        )}
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-line pb-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-2 text-[11px] font-bold transition",
              tab === item.id ? "bg-teal-900 text-white" : "text-muted hover:bg-white hover:text-teal-900"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "hero" && (
        <HeroManager
          draft={draft}
          update={update}
          uploadImage={uploadImage}
          uploadKey={uploadKey}
        />
      )}
      {tab === "mega" && (
        <MegaManager
          draft={draft}
          update={update}
          uploadImage={uploadImage}
          uploadKey={uploadKey}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      )}
      {tab === "nav" && <NavManager draft={draft} update={update} />}
      {tab === "stalls" && (
        <StallsBannerManager
          draft={draft}
          update={update}
          uploadImage={uploadImage}
          uploadKey={uploadKey}
        />
      )}
    </div>
  );
}

type UpdateFn = (updater: (current: SiteContent) => SiteContent) => void;
type UploadFn = (file: File, key: string) => Promise<string | null>;

function SectionCard({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold text-navy">{title}</h3>
          {description && <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function UploadBox({
  image,
  label = "Image",
  uploadKey,
  activeKey,
  uploadImage,
  onChange,
  onClear,
}: {
  image: string;
  label?: string;
  uploadKey: string | null;
  activeKey: string;
  uploadImage: UploadFn;
  onChange: (url: string) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploading = uploadKey === activeKey;
  return (
    <div>
      <div className="flex items-start gap-3">
        <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={label} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5 text-muted" />
          )}
          {uploading && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70">
              <Loader2 className="h-4 w-4 animate-spin text-brand" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold text-navy">{label}</p>
          <p className="mt-0.5 text-[9px] leading-relaxed text-muted">
            JPG, PNG, WebP, GIF or AVIF · max 8 MB. Stored on the server; only the URL is saved.
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2.5 py-1.5 text-[9.5px] font-bold text-navy hover:border-brand disabled:opacity-60"
            >
              <Upload className="h-3 w-3" /> {image ? "Replace" : "Upload image"}
            </button>
            {image && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-md border border-line bg-white px-2.5 py-1.5 text-[9.5px] font-bold text-muted hover:border-danger hover:text-danger"
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              const url = await uploadImage(file, activeKey);
              if (url) onChange(url);
            }}
          />
        </div>
      </div>
    </div>
  );
}

function CtaFields({
  cta,
  onChange,
  compact = false,
}: {
  cta: CtaConfig;
  onChange: (next: CtaConfig) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn("grid gap-2", compact ? "grid-cols-2" : "sm:grid-cols-2")}>
      <label className="block">
        <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">CTA destination</span>
        <select
          value={cta.type}
          onChange={(event) => {
            const type = event.target.value as CtaType;
            onChange({ type, value: type === "deals" ? "" : cta.value });
          }}
          className={inputClass}
        >
          <option value="category">Category</option>
          <option value="product">Product</option>
          <option value="deals">Market Day deals</option>
          <option value="custom">Custom URL</option>
        </select>
      </label>
      {cta.type === "category" && (
        <label className="block">
          <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Category</span>
          <select value={cta.value} onChange={(event) => onChange({ ...cta, value: event.target.value })} className={inputClass}>
            <option value="">Choose category</option>
            {categoryOptions().map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
      )}
      {cta.type === "product" && (
        <label className="block">
          <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Product ID</span>
          <input value={cta.value} onChange={(event) => onChange({ ...cta, value: event.target.value })} className={inputClass} placeholder="p1" />
        </label>
      )}
      {cta.type === "custom" && (
        <label className="block">
          <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">URL or path</span>
          <input value={cta.value} onChange={(event) => onChange({ ...cta, value: event.target.value })} className={inputClass} placeholder="/search?q=honey" />
        </label>
      )}
      {cta.type === "deals" && (
        <div className="flex items-end">
          <p className="rounded-lg border border-line bg-surface px-2.5 py-2 text-[9.5px] text-muted">
            Links to <span className="font-mono text-navy">/search?deal=market-day</span>
          </p>
        </div>
      )}
    </div>
  );
}

function BannerPreview({ banner }: { banner: HeroBanner }) {
  return (
    <div className="relative h-40 overflow-hidden rounded-xl border border-line bg-[linear-gradient(180deg,#B9E6E8_0%,#A9DEE1_100%)]">
      {banner.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={banner.image}
          alt={banner.heading}
          className="ml-auto h-full w-auto max-w-none object-contain"
          style={{
            maskImage: "linear-gradient(to right, transparent 0%, black 7%, black 100%)",
            WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 7%, black 100%)",
          }}
        />
      ) : (
        <div className="absolute inset-y-0 right-0 w-2/3 bg-[radial-gradient(circle_at_70%_35%,rgba(255,255,255,0.55),transparent_60%)]" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(185,230,232,0.95)_0%,rgba(185,230,232,0.6)_36%,rgba(185,230,232,0)_60%)]" />
      <div className="absolute inset-y-0 left-0 flex max-w-[62%] flex-col justify-center gap-1 px-4">
        <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-brand-dark">{banner.eyebrow}</span>
        <p className="font-display text-base font-extrabold leading-tight text-navy">{banner.heading}</p>
        <p className="line-clamp-1 text-[9px] text-navy/65">{banner.subtitle}</p>
        <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-navy px-2.5 py-1 text-[9px] font-semibold text-white">
          {banner.ctaText} <ArrowRight className="h-2.5 w-2.5" />
        </span>
      </div>
    </div>
  );
}

function HeroManager({
  draft,
  update,
  uploadImage,
  uploadKey,
}: {
  draft: SiteContent;
  update: UpdateFn;
  uploadImage: UploadFn;
  uploadKey: string | null;
}) {
  const dragId = useRef<string | null>(null);

  const move = (id: string, delta: number) => {
    update((current) => {
      const index = current.hero.banners.findIndex((banner) => banner.id === id);
      const next = index + delta;
      if (index < 0 || next < 0 || next >= current.hero.banners.length) return current;
      const [banner] = current.hero.banners.splice(index, 1);
      current.hero.banners.splice(next, 0, banner);
      return current;
    });
  };

  return (
    <div className="space-y-3">
      <SectionCard
        title="Carousel settings"
        description="Uploaded, enabled banners rotate inside the existing homepage hero carousel."
        action={
          <button
            type="button"
            onClick={() =>
              update((current) => {
                current.hero.banners.push({
                  id: newId("hero"),
                  image: "",
                  eyebrow: "New offer",
                  heading: "A new homepage offer.",
                  subtitle: "Add a short supporting line for shoppers.",
                  ctaText: "Shop now",
                  cta: { type: "deals", value: "" },
                  enabled: true,
                });
                return current;
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-2 text-[10px] font-bold text-white hover:bg-brand-dark"
          >
            <Plus className="h-3 w-3" /> Add banner
          </button>
        }
      >
        <label className="block max-w-xs">
          <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">
            Automatic slide duration (seconds)
          </span>
          <input
            type="number"
            min={2}
            max={20}
            step={0.5}
            value={draft.hero.autoplayMs / 1000}
            onChange={(event) =>
              update((current) => {
                current.hero.autoplayMs = Math.round(Number(event.target.value || 5.5) * 1000);
                return current;
              })
            }
            className={inputClass}
          />
        </label>
      </SectionCard>

      <div className="space-y-2.5">
        {draft.hero.banners.map((banner, index) => (
          <div
            key={banner.id}
            draggable
            onDragStart={() => { dragId.current = banner.id; }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (!dragId.current || dragId.current === banner.id) return;
              update((current) => {
                const from = current.hero.banners.findIndex((item) => item.id === dragId.current);
                const to = current.hero.banners.findIndex((item) => item.id === banner.id);
                if (from < 0 || to < 0) return current;
                const [moved] = current.hero.banners.splice(from, 1);
                current.hero.banners.splice(to, 0, moved);
                return current;
              });
              dragId.current = null;
            }}
            className="card-surface p-3.5"
          >
            <div className="flex flex-wrap items-center gap-2 border-b border-line/70 pb-2.5">
              <GripVertical className="h-4 w-4 cursor-grab text-muted" />
              <span className="rounded-full bg-surface px-2 py-0.5 text-[9px] font-bold text-muted">Slide {index + 1}</span>
              <p className="min-w-0 flex-1 truncate text-[11px] font-bold text-navy">{banner.heading}</p>
              <label className="flex items-center gap-1.5 text-[9.5px] font-bold text-muted">
                <input
                  type="checkbox"
                  checked={banner.enabled}
                  onChange={(event) =>
                    update((current) => {
                      const target = current.hero.banners.find((item) => item.id === banner.id);
                      if (target) target.enabled = event.target.checked;
                      return current;
                    })
                  }
                />
                Enabled
              </label>
              <button type="button" onClick={() => move(banner.id, -1)} disabled={index === 0} className="rounded border border-line p-1 text-muted hover:text-navy disabled:opacity-40" aria-label="Move banner up">
                <ArrowUp className="h-3 w-3" />
              </button>
              <button type="button" onClick={() => move(banner.id, 1)} disabled={index === draft.hero.banners.length - 1} className="rounded border border-line p-1 text-muted hover:text-navy disabled:opacity-40" aria-label="Move banner down">
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  update((current) => {
                    current.hero.banners = current.hero.banners.filter((item) => item.id !== banner.id);
                    return current;
                  })
                }
                className="rounded border border-line p-1 text-muted hover:border-danger hover:text-danger"
                aria-label="Delete banner"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-[280px_1fr]">
              <div className="space-y-3">
                <UploadBox
                  image={banner.image}
                  label="Banner image"
                  uploadKey={uploadKey}
                  activeKey={`hero-${banner.id}`}
                  uploadImage={uploadImage}
                  onChange={(url) =>
                    update((current) => {
                      const target = current.hero.banners.find((item) => item.id === banner.id);
                      if (target) target.image = url;
                      return current;
                    })
                  }
                  onClear={() =>
                    update((current) => {
                      const target = current.hero.banners.find((item) => item.id === banner.id);
                      if (target) target.image = "";
                      return current;
                    })
                  }
                />
                <BannerPreview banner={banner} />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Small label</span>
                  <input
                    value={banner.eyebrow}
                    onChange={(event) =>
                      update((current) => {
                        const target = current.hero.banners.find((item) => item.id === banner.id);
                        if (target) target.eyebrow = event.target.value;
                        return current;
                      })
                    }
                    className={inputClass}
                    placeholder="Travel edit"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">CTA button text</span>
                  <input
                    value={banner.ctaText}
                    onChange={(event) =>
                      update((current) => {
                        const target = current.hero.banners.find((item) => item.id === banner.id);
                        if (target) target.ctaText = event.target.value;
                        return current;
                      })
                    }
                    className={inputClass}
                    placeholder="Shop now"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Heading</span>
                  <input
                    value={banner.heading}
                    onChange={(event) =>
                      update((current) => {
                        const target = current.hero.banners.find((item) => item.id === banner.id);
                        if (target) target.heading = event.target.value;
                        return current;
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Short description</span>
                  <textarea
                    value={banner.subtitle}
                    rows={2}
                    onChange={(event) =>
                      update((current) => {
                        const target = current.hero.banners.find((item) => item.id === banner.id);
                        if (target) target.subtitle = event.target.value;
                        return current;
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <div className="sm:col-span-2">
                  <CtaFields
                    cta={banner.cta}
                    onChange={(next) =>
                      update((current) => {
                        const target = current.hero.banners.find((item) => item.id === banner.id);
                        if (target) target.cta = next;
                        return current;
                      })
                    }
                  />
                </div>
                <p className="text-[9px] text-muted sm:col-span-2">
                  Destination preview: <span className="font-mono text-navy">{resolveCta(banner.cta)}</span>
                </p>
              </div>
            </div>
          </div>
        ))}

        {draft.hero.banners.length === 0 && (
          <div className="card-surface p-6 text-center text-[11px] text-muted">
            No hero banners yet. The homepage will go straight to product discovery until you add one.
          </div>
        )}
      </div>
    </div>
  );
}

function MegaManager({
  draft,
  update,
  uploadImage,
  uploadKey,
  selectedCategory,
  onSelectCategory,
}: {
  draft: SiteContent;
  update: UpdateFn;
  uploadImage: UploadFn;
  uploadKey: string | null;
  selectedCategory: CategoryId;
  onSelectCategory: (id: CategoryId) => void;
}) {
  const menu = draft.megaMenus[selectedCategory];

  const patchMenu = (updater: (menu: MegaMenuConfig) => void) => {
    update((current) => {
      const target = current.megaMenus[selectedCategory];
      if (target) updater(target);
      return current;
    });
  };

  const toggleLink = (group: "popular" | "more", linkId: string) => {
    patchMenu((target) => {
      const link = target[group].find((item) => item.id === linkId);
      if (link) link.enabled = !link.enabled;
    });
  };

  if (!menu) return null;

  return (
    <div className="grid gap-3 lg:grid-cols-[220px_1fr]">
      <div className="card-surface h-fit p-2">
        <p className="px-2 py-1.5 text-[9px] font-bold uppercase tracking-wider text-muted">Categories</p>
        <div className="space-y-0.5">
          {categoryOptions().map((category) => {
            const config = draft.megaMenus[category.id];
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[10.5px] font-semibold transition",
                  selectedCategory === category.id ? "bg-teal-900 text-white" : "text-ink hover:bg-surface"
                )}
              >
                <span className="truncate">{category.name}</span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-bold",
                    config?.enabled
                      ? selectedCategory === category.id
                        ? "bg-lime text-teal-950"
                        : "bg-brand-soft text-brand-dark"
                      : "bg-surface text-muted"
                  )}
                >
                  {config?.enabled ? "Live" : "Off"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <SectionCard
          title={`${categoryName(selectedCategory)} dropdown`}
          description="This promo panel appears inside the category's navigation mega menu."
          action={
            <label className="flex items-center gap-1.5 text-[10px] font-bold text-muted">
              <input
                type="checkbox"
                checked={menu.enabled}
                onChange={(event) => patchMenu((target) => { target.enabled = event.target.checked; })}
              />
              Show mega menu
            </label>
          }
        >
          <div className="grid gap-3 lg:grid-cols-[280px_1fr]">
            <div className="space-y-3">
              <UploadBox
                image={menu.image}
                label="Promo banner image"
                uploadKey={uploadKey}
                activeKey={`mega-${selectedCategory}`}
                uploadImage={uploadImage}
                onChange={(url) => patchMenu((target) => { target.image = url; })}
                onClear={() => patchMenu((target) => { target.image = ""; })}
              />
              <div className="relative min-h-[170px] overflow-hidden rounded-xl bg-navy text-white">
                {menu.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={menu.image} alt={menu.heading} className="absolute inset-0 h-full w-full object-cover" />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/60 to-navy/10" />
                <span className="relative z-10 mt-auto flex h-full flex-col justify-end gap-1 p-3">
                  <span className="text-[8px] font-bold uppercase tracking-[0.16em] text-teal-200">{menu.eyebrow}</span>
                  <span className="font-display text-sm font-extrabold leading-tight">{menu.heading}</span>
                  <span className="line-clamp-2 text-[9px] leading-relaxed text-white/75">{menu.description}</span>
                  <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-navy">
                    {menu.ctaText} <ArrowRight className="h-2.5 w-2.5" />
                  </span>
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Small label</span>
                <input value={menu.eyebrow} onChange={(event) => patchMenu((target) => { target.eyebrow = event.target.value; })} className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">CTA button text</span>
                <input value={menu.ctaText} onChange={(event) => patchMenu((target) => { target.ctaText = event.target.value; })} className={inputClass} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Promo heading</span>
                <input value={menu.heading} onChange={(event) => patchMenu((target) => { target.heading = event.target.value; })} className={inputClass} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Promo description</span>
                <textarea value={menu.description} rows={2} onChange={(event) => patchMenu((target) => { target.description = event.target.value; })} className={inputClass} />
              </label>
              <div className="sm:col-span-2">
                <CtaFields cta={menu.cta} onChange={(next) => patchMenu((target) => { target.cta = next; })} />
              </div>
              <p className="text-[9px] text-muted sm:col-span-2">
                Destination preview: <span className="font-mono text-navy">{resolveCta(menu.cta)}</span>
              </p>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-3 sm:grid-cols-2">
          {(["popular", "more"] as const).map((group) => (
            <SectionCard
              key={group}
              title={group === "popular" ? "Popular subcategories" : "More categories"}
              description="Tick the links customers should see in this dropdown."
            >
              <div className="space-y-1">
                {menu[group].map((link) => (
                  <label key={link.id} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-ink hover:bg-surface">
                    <input type="checkbox" checked={link.enabled} onChange={() => toggleLink(group, link.id)} />
                    <span className="min-w-0 flex-1 truncate">{link.label}</span>
                    <span className="shrink-0 font-mono text-[8.5px] text-muted">
                      {link.query ? `q=${link.query}` : "category"}
                    </span>
                  </label>
                ))}
                {menu[group].length === 0 && <p className="px-1.5 py-2 text-[10px] text-muted">No links configured.</p>}
              </div>
            </SectionCard>
          ))}
        </div>
      </div>
    </div>
  );
}

function NavManager({ draft, update }: { draft: SiteContent; update: UpdateFn }) {
  const dragId = useRef<string | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const usedCategories = new Set(draft.navigation.filter((item) => item.kind === "category").map((item) => item.categoryId));
  const available = categoryOptions().filter((category) => !usedCategories.has(category.id));

  const patchItem = (id: string, updater: (item: NavItemConfig) => void) => {
    update((current) => {
      const target = current.navigation.find((item) => item.id === id);
      if (target) updater(target);
      return current;
    });
  };

  const move = (id: string, delta: number) => {
    update((current) => {
      const index = current.navigation.findIndex((item) => item.id === id);
      const next = index + delta;
      if (index < 0 || next < 0 || next >= current.navigation.length) return current;
      const [item] = current.navigation.splice(index, 1);
      current.navigation.splice(next, 0, item);
      return current;
    });
  };

  return (
    <div className="space-y-3">
      <SectionCard
        title="Main navigation"
        description="Drag to reorder. Disabled items stay configured but disappear from the customer header. Removing a category never deletes its products or mega menu."
        action={
          <div className="flex items-center gap-1.5">
            <select value={newCategory} onChange={(event) => setNewCategory(event.target.value)} className={cn(inputClass, "w-40 py-1.5 text-[10px]")}>
              <option value="">Add category…</option>
              {available.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!newCategory}
              onClick={() => {
                if (!newCategory) return;
                update((current) => {
                  current.navigation.push({
                    id: newId("nav"),
                    kind: "category",
                    categoryId: newCategory as CategoryId,
                    label: categoryName(newCategory),
                    enabled: true,
                  });
                  return current;
                });
                setNewCategory("");
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-2 text-[10px] font-bold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
        }
      >
        <div className="space-y-1.5">
          {draft.navigation.map((item, index) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => { dragId.current = item.id; }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (!dragId.current || dragId.current === item.id) return;
                update((current) => {
                  const from = current.navigation.findIndex((entry) => entry.id === dragId.current);
                  const to = current.navigation.findIndex((entry) => entry.id === item.id);
                  if (from < 0 || to < 0) return current;
                  const [moved] = current.navigation.splice(from, 1);
                  current.navigation.splice(to, 0, moved);
                  return current;
                });
                dragId.current = null;
              }}
              className={cn(
                "flex flex-wrap items-center gap-2 rounded-xl border p-2.5",
                item.enabled ? "border-line bg-white" : "border-dashed border-line bg-surface/60"
              )}
            >
              <GripVertical className="h-4 w-4 cursor-grab text-muted" />
              <span className="w-5 text-center text-[9px] font-bold text-muted">{index + 1}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[8px] font-bold uppercase",
                  item.kind === "category" ? "bg-brand-soft text-brand-dark" : "bg-surface text-muted"
                )}
              >
                {item.kind === "category" ? categoryName(item.categoryId) : "Link"}
              </span>
              <input
                value={item.label}
                onChange={(event) => patchItem(item.id, (target) => { target.label = event.target.value; })}
                className={cn(inputClass, "h-8 w-40 py-1 text-[10.5px] font-semibold")}
                aria-label="Navigation label"
              />
              {item.kind === "link" && (
                <input
                  value={item.href || ""}
                  onChange={(event) => patchItem(item.id, (target) => { target.href = event.target.value; })}
                  className={cn(inputClass, "h-8 min-w-[140px] flex-1 py-1 font-mono text-[9.5px]")}
                  aria-label="Link destination"
                />
              )}
              <span className="ml-auto flex items-center gap-1">
                <label className="flex items-center gap-1 text-[9px] font-bold text-muted">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={(event) => patchItem(item.id, (target) => { target.enabled = event.target.checked; })}
                  />
                  Enabled
                </label>
                <button type="button" onClick={() => move(item.id, -1)} disabled={index === 0} className="rounded border border-line p-1 text-muted hover:text-navy disabled:opacity-40" aria-label="Move item up">
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button type="button" onClick={() => move(item.id, 1)} disabled={index === draft.navigation.length - 1} className="rounded border border-line p-1 text-muted hover:text-navy disabled:opacity-40" aria-label="Move item down">
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    update((current) => {
                      current.navigation = current.navigation.filter((entry) => entry.id !== item.id);
                      return current;
                    })
                  }
                  className="rounded border border-line p-1 text-muted hover:border-danger hover:text-danger"
                  aria-label="Remove from navigation"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[9.5px] text-muted">
          Live preview: {draft.navigation.filter((item) => item.enabled).map((item) => item.label).join(" · ") || "Navigation is empty"}
        </p>
      </SectionCard>
    </div>
  );
}

function StallsBannerManager({
  draft,
  update,
  uploadImage,
  uploadKey,
}: {
  draft: SiteContent;
  update: UpdateFn;
  uploadImage: UploadFn;
  uploadKey: string | null;
}) {
  const banner = draft.stallsBanner;
  const patch = (updater: (banner: SiteContent["stallsBanner"]) => void) => {
    update((current) => {
      updater(current.stallsBanner);
      return current;
    });
  };

  return (
    <div className="space-y-3">
      <SectionCard
        title="All Stalls promotional banner"
        description="Independent from the homepage carousel. When deactivated, the All Stalls page falls back to its standard heading."
        action={
          <label className="flex items-center gap-1.5 text-[10px] font-bold text-muted">
            <input type="checkbox" checked={banner.enabled} onChange={(event) => patch((target) => { target.enabled = event.target.checked; })} />
            Banner active
          </label>
        }
      >
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="space-y-3">
            <UploadBox
              image={banner.image}
              label="Banner image"
              uploadKey={uploadKey}
              activeKey="stalls-banner"
              uploadImage={uploadImage}
              onChange={(url) => patch((target) => { target.image = url; })}
              onClear={() => patch((target) => { target.image = ""; })}
            />
            <div className="relative overflow-hidden rounded-xl border border-line bg-[linear-gradient(120deg,#0F766E_0%,#0D9488_58%,#14B8A6_100%)] p-4 text-white">
              {banner.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={banner.image} alt={banner.heading} className="absolute inset-0 h-full w-full object-cover" />
              )}
              {banner.image && <span className="absolute inset-0 bg-navy/65" />}
              <div className="relative z-10">
                <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-teal-100">{banner.eyebrow}</span>
                <p className="mt-1 font-display text-base font-extrabold leading-tight">{banner.heading}</p>
                <p className="mt-1 line-clamp-2 text-[9px] leading-relaxed text-white/80">{banner.description}</p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-brand-dark">
                  {banner.ctaText} <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Small label</span>
              <input value={banner.eyebrow} onChange={(event) => patch((target) => { target.eyebrow = event.target.value; })} className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">CTA button text</span>
              <input value={banner.ctaText} onChange={(event) => patch((target) => { target.ctaText = event.target.value; })} className={inputClass} />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Heading</span>
              <input value={banner.heading} onChange={(event) => patch((target) => { target.heading = event.target.value; })} className={inputClass} />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-muted">Description</span>
              <textarea value={banner.description} rows={3} onChange={(event) => patch((target) => { target.description = event.target.value; })} className={inputClass} />
            </label>
            <div className="sm:col-span-2">
              <CtaFields cta={banner.cta} onChange={(next) => patch((target) => { target.cta = next; })} />
            </div>
            <p className="text-[9px] text-muted sm:col-span-2">
              Destination preview: <span className="font-mono text-navy">{resolveCta(banner.cta)}</span>
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Content inventory" description="Fallback content in this build. Editing it is optional.">
        <pre className="max-h-48 overflow-auto rounded-lg bg-surface p-3 text-[9px] leading-relaxed text-muted">
          {JSON.stringify({
            categories: CATEGORIES.filter((category) => category.id !== "all").map((category) => ({
              id: category.id,
              name: category.name,
              mega: Boolean(draft.megaMenus[category.id]),
            })),
          }, null, 2)}
        </pre>
      </SectionCard>
    </div>
  );
}
