import {
  Coffee,
  Droplets,
  Hammer,
  LayoutGrid,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const GLYPHS: Record<string, LucideIcon> = {
  all: LayoutGrid,
  "fresh-produce": Sprout,
  fashion: Shirt,
  "beauty-care": Droplets,
  "home-craft": Hammer,
  "foods-snacks": Coffee,
  accessories: ShoppingBag,
  textiles: Scissors,
  electronics: Smartphone,
};

export function CategoryGlyph({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  const Icon = GLYPHS[id] ?? LayoutGrid;
  return <Icon className={cn("h-5 w-5", className)} aria-hidden="true" />;
}
