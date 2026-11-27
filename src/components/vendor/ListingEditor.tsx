"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { Badge, Button, Field, Modal, inputClass } from "@/components/ui/primitives";
import { CATEGORY_OPTIONS } from "@/lib/market-categories";
import { formatUGX } from "@/lib/cart";
import { cn } from "@/lib/utils";
import type { Category, CategoryId, Product } from "@/types/market";

export const MAX_LISTING_PHOTOS = 8;

export type ListingSavePatch = Pick<
  Partial<Product>,
  | "name"
  | "category"
  | "priceNum"
  | "stock"
  | "condition"
  | "desc"
  | "acceptsOffers"
  | "dealPercent"
  | "images"
  | "image"
>;

function usableImageUrl(url: string) {
  return /^(https?:\/\/|\/)/i.test(url.trim());
}

function uniqueImages(images: string[]) {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const image of images) {
    const url = image.trim();
    if (!url || seen.has(url) || !usableImageUrl(url)) continue;
    seen.add(url);
    next.push(url);
    if (next.length >= MAX_LISTING_PHOTOS) break;
  }
  return next;
}

export function ListingEditor({
  product,
  categories,
  onClose,
  onSave,
  onUploadPhoto,
}: {
  product: Product;
  categories: Category[];
  onClose: () => void;
  onSave: (patch: ListingSavePatch) => Promise<void>;
  onUploadPhoto: (file: File) => Promise<string>;
}) {
  const categoryOptions = useMemo(() => {
    const byId = new Map<CategoryId, string>();
    for (const option of CATEGORY_OPTIONS) {
      byId.set(option.id as CategoryId, option.name);
    }
    for (const category of categories) {
      if (category.id !== "all") byId.set(category.id, category.name);
    }
    byId.set(product.category, byId.get(product.category) ?? product.category);
    return Array.from(byId, ([id, name]) => ({ id, name }));
  }, [categories, product.category]);

  const [name, setName] = useState(product.name);
  const [category, setCategory] = useState<CategoryId>(product.category);
  const [price, setPrice] = useState(String(product.priceNum));
  const [stock, setStock] = useState(String(product.stock));
  const [condition, setCondition] = useState<Product["condition"]>(product.condition);
  const [desc, setDesc] = useState(product.desc);
  const [acceptsOffers, setAcceptsOffers] = useState(Boolean(product.acceptsOffers));
  const [dealPercent, setDealPercent] = useState(String(product.dealPercent ?? 0));
  const [images, setImages] = useState<string[]>(() =>
    uniqueImages(product.images?.length ? product.images : product.image ? [product.image] : [])
  );
  const [urlDraft, setUrlDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dealNumber = Number(dealPercent);
  const dealPreview =
    Number.isFinite(dealNumber) && dealNumber > 0
      ? `${formatUGX(Math.round(Number(price) || 0))} shown as the sale price, −${Math.min(90, Math.round(dealNumber))}% badge`
      : "No flash-sale badge";

  function addImages(incoming: string[]) {
    setImages((current) => uniqueImages([...current, ...incoming]));
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, position) => position !== index));
  }

  function makeCover(index: number) {
    setImages((current) => {
      if (index <= 0 || index >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.unshift(moved);
      return next;
    });
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function addUrl() {
    const url = urlDraft.trim();
    if (!usableImageUrl(url)) {
      setError("Enter an image URL starting with https:// or /");
      return;
    }
    if (images.includes(url)) {
      setUrlDraft("");
      return;
    }
    if (images.length >= MAX_LISTING_PHOTOS) {
      setError(`You can add up to ${MAX_LISTING_PHOTOS} photos`);
      return;
    }
    addImages([url]);
    setUrlDraft("");
    setError("");
  }

  async function addFiles(files: File[]) {
    if (!files.length || uploading) return;
    const room = MAX_LISTING_PHOTOS - images.length;
    if (room <= 0) {
      setError(`You can add up to ${MAX_LISTING_PHOTOS} photos`);
      return;
    }

    setUploading(true);
    setError("");
    const uploaded: string[] = [];
    try {
      for (const file of files.slice(0, room)) {
        if (!file.type.startsWith("image/")) {
          setError("Only image files can be uploaded");
          continue;
        }
        try {
          uploaded.push(await onUploadPhoto(file));
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "Could not upload that photo");
        }
      }
      if (uploaded.length) addImages(uploaded);
    } finally {
      setUploading(false);
    }
  }

  async function submit() {
    const cleanName = name.trim();
    const priceNumber = Math.round(Number(price));
    const stockNumber = Math.floor(Number(stock));
    const discountNumber = Math.round(Number(dealPercent) || 0);

    if (!cleanName) {
      setError("Enter an item name");
      return;
    }
    if (!Number.isFinite(priceNumber) || priceNumber <= 0) {
      setError("Enter a selling price greater than zero");
      return;
    }
    if (!Number.isFinite(stockNumber) || stockNumber < 0) {
      setError("Enter a whole quantity");
      return;
    }
    if (discountNumber < 0 || discountNumber > 90) {
      setError("Flash-sale discount must be between 0 and 90");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({
        name: cleanName,
        category,
        priceNum: priceNumber,
        stock: stockNumber,
        condition,
        desc: desc.trim(),
        acceptsOffers,
        dealPercent: discountNumber,
        images,
        image: images[0],
      });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this listing");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit listing"
      subtitle="Update the category, price, offers, flash sale and photos customers see on your stall."
      wide
    >
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Product name">
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Category">
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as CategoryId)}
              className={inputClass}
            >
              {categoryOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Field label="Selling price (UGX)">
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Stock">
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Condition">
            <select
              value={condition}
              onChange={(event) => setCondition(event.target.value as Product["condition"])}
              className={inputClass}
            >
              {["New", "Used", "Refurbished", "Handmade"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description">
          <textarea
            value={desc}
            onChange={(event) => setDesc(event.target.value)}
            rows={2}
            className={inputClass}
            placeholder="Material, size, origin and what is included."
          />
        </Field>

        <div className="rounded-2xl border border-line bg-sand/50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime/40 text-teal-900">
              <Zap className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-teal-950">Flash sale</p>
              <p className="text-[9.5px] text-muted">
                Shows a discount badge and lists the item in Flash sales on the homepage.
              </p>
            </div>
            <input
              type="number"
              min={0}
              max={90}
              inputMode="numeric"
              value={dealPercent}
              onChange={(event) => setDealPercent(event.target.value)}
              className={cn(inputClass, "w-20 py-1.5 text-center text-[12px]")}
              aria-label="Flash-sale discount percent"
            />
            <span className="text-[11px] font-bold text-muted">%</span>
          </div>
          <p className="mt-2 text-[9.5px] text-muted">
            {dealPreview}. Set 0 to end the sale.
          </p>
        </div>

        <label className="flex items-center gap-2 text-[11px] font-semibold text-muted">
          <input
            type="checkbox"
            checked={acceptsOffers}
            onChange={(event) => setAcceptsOffers(event.target.checked)}
            className="h-4 w-4 accent-teal-900"
          />
          Accept Make an Offer on this listing
        </label>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Product photos
            </span>
            <span className="text-[10px] text-muted">
              {images.length}/{MAX_LISTING_PHOTOS} · first photo is the cover
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {images.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="group relative overflow-hidden rounded-xl border border-line bg-sand"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Product photo ${index + 1}`} className="h-24 w-full object-cover" />
                {index === 0 ? (
                  <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full bg-teal-900 px-1.5 py-0.5 text-[8px] font-bold text-white">
                    <Star className="h-2 w-2" /> Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(index)}
                    className="absolute left-1 top-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[8px] font-bold text-teal-900 shadow-sm"
                  >
                    Set cover
                  </button>
                )}
                <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                  <div className="flex gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveImage(index, -1)}
                      disabled={index === 0}
                      className="flex h-5 w-5 items-center justify-center rounded-md bg-white/90 text-teal-900 shadow-sm disabled:opacity-40"
                      aria-label={`Move photo ${index + 1} earlier`}
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(index, 1)}
                      disabled={index === images.length - 1}
                      className="flex h-5 w-5 items-center justify-center rounded-md bg-white/90 text-teal-900 shadow-sm disabled:opacity-40"
                      aria-label={`Move photo ${index + 1} later`}
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="flex h-5 w-5 items-center justify-center rounded-md bg-white/90 text-danger shadow-sm"
                    aria-label={`Delete photo ${index + 1}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}

            {images.length < MAX_LISTING_PHOTOS ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex h-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-teal-700/40 bg-teal-100/30 text-teal-900 transition hover:border-teal-700 disabled:opacity-60"
              >
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                <span className="text-[9.5px] font-bold">{uploading ? "Uploading…" : "Add photos"}</span>
              </button>
            ) : null}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            disabled={uploading}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              void addFiles(files);
            }}
          />

          <div className="mt-2 flex gap-2">
            <input
              value={urlDraft}
              onChange={(event) => setUrlDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addUrl();
                }
              }}
              className={cn(inputClass, "py-2 text-[12px]")}
              placeholder="Paste an image URL (optional)"
              aria-label="Image URL"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addUrl}
              disabled={!urlDraft.trim() || images.length >= MAX_LISTING_PHOTOS}
            >
              <Upload className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </div>

        {error ? (
          <p className="rounded-lg bg-sale-soft px-3 py-2 text-[11px] font-semibold text-sale">{error}</p>
        ) : null}

        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <Badge tone={dealNumber > 0 ? "amber" : "neutral"}>
            {dealNumber > 0 ? `Flash sale −${Math.round(dealNumber)}%` : "Regular price"}
          </Badge>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" className="border border-line bg-white" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" variant="primary" onClick={() => void submit()} disabled={saving || uploading}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
