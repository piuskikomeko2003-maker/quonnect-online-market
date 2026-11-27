import Image from "next/image";
import { PackageOpen } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Renders a product's photo with consistent sizing. Products without a photo
 * get a neutral "photo coming soon" mark — never initials or fake artwork.
 */
export function ProductArt({
  name,
  image,
  className,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw",
  priority = false,
}: {
  name?: string;
  image?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (image) {
    return (
      <Image
        src={image}
        alt={name ?? "Product"}
        width={768}
        height={768}
        loading={priority ? "eager" : "lazy"}
        priority={priority}
        sizes={sizes}
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-label={name ?? "Product photo unavailable"}
      className={cn(
        "flex h-full w-full items-center justify-center bg-[#F3F0E9] text-navy/30",
        className
      )}
    >
      <PackageOpen className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}
