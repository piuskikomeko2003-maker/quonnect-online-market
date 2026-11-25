import { CartLine, DeliveryMethod, Product, PromoCode } from "@/types/market";

export function formatUGX(value: number): string {
  return `UGX ${Math.round(value).toLocaleString("en-UG")}`;
}

export function groupCartByVendor(
  cart: CartLine[],
  getProduct: (id: string) => Product | undefined
) {
  const groups = new Map<string, CartLine[]>();
  for (const line of cart) {
    const product = getProduct(line.productId);
    if (!product) continue;
    const arr = groups.get(product.vendorId) ?? [];
    arr.push(line);
    groups.set(product.vendorId, arr);
  }
  return groups;
}

export function deliveryFeeFor(
  lines: CartLine[],
  products: (Product | undefined)[],
  method: DeliveryMethod
): number {
  if (method === "pickup") return 0;
  let maxFee = 0;
  for (const product of products) {
    if (!product) continue;
    const fee = method === "boda" ? product.delivery.boda : product.delivery.shipping;
    if (fee != null && fee > maxFee) maxFee = fee;
  }
  return maxFee;
}

export function methodAvailable(product: Product | undefined, method: DeliveryMethod): boolean {
  if (!product) return false;
  if (method === "pickup") return product.delivery.pickup;
  if (method === "boda") return typeof product.delivery.boda === "number" && product.delivery.boda > 0;
  return typeof product.delivery.shipping === "number" && product.delivery.shipping > 0;
}

export function deliveryLabel(method: DeliveryMethod): string {
  if (method === "pickup") return "Market Day pickup";
  if (method === "boda") return "Boda-boda dispatch";
  return "Nationwide shipping";
}

export function discountFor(
  subtotal: number,
  promo: PromoCode | undefined
): number {
  if (!promo) return 0;
  if (subtotal < promo.minSpend) return 0;
  return Math.min(Math.round((subtotal * promo.percent) / 100), promo.maxDiscount);
}

export interface GroupTotals {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  commission: number;
  payout: number;
}

export function groupTotals(
  lines: CartLine[],
  products: (Product | undefined)[],
  method: DeliveryMethod,
  promo: PromoCode | undefined,
  commissionRate: number
): GroupTotals {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const deliveryFee = deliveryFeeFor(lines, products, method);
  const discount = discountFor(subtotal, promo);
  const total = Math.max(0, subtotal - discount) + deliveryFee;
  const commission = Math.round((subtotal - discount) * commissionRate);
  const payout = Math.max(0, subtotal - discount - commission) + deliveryFee;
  return { subtotal, deliveryFee, discount, total, commission, payout };
}

export function cartCount(cart: CartLine[]): number {
  return cart.reduce((sum, line) => sum + line.qty, 0);
}
