/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

function monogram(name?: string) {
  if (!name) return "QM";
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

/**
 * Renders a product's artwork. Products with a generated photo show the image,
 * everything else falls back to a clean typographic monogram — no emoji.
 */
export function ProductArt({
  name,
  image,
  className,
}: {
  name?: string;
  image?: string;
  className?: string;
}) {
  if (image) {
    return (
      <img
        src={image}
        alt={name ?? "Product"}
        loading="lazy"
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "select-none font-display font-extrabold uppercase leading-none tracking-tight text-navy/30",
        className
      )}
    >
      {monogram(name)}
    </span>
  );
}
