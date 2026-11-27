import type {
  CategoryRow,
  Json,
  OrderItemRow,
  OrderRow,
  ProductRow,
  ReviewRow,
  VendorRow,
} from "@/types/database.types";
import { MARKET_CATEGORY_IDS } from "@/lib/market-categories";
import type {
  Address,
  CartLine,
  CategoryId,
  Claim,
  Message,
  Offer,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  Vendor,
  VendorApplication,
  VendorOrderGroup,
} from "@/types/market";

export function asRecord(value: Json | null | undefined): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function mapCategory(row: CategoryRow) {
  return {
    id: row.slug as CategoryId,
    name: row.name,
    blurb: row.blurb ?? undefined,
    dbId: row.id,
    slug: row.slug,
  };
}

export function mapVendor(row: VendorRow, accentColor?: string): Vendor {
  const meta = asRecord(row.market_meta);
  const name = row.stall_name || row.business_name;
  const categories = asStringArray(meta.categories) as CategoryId[];
  const initials =
    asString(meta.initials) ||
    name
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return {
    id: row.id,
    slug: row.slug ?? row.id,
    name,
    tagline: row.motto ?? asString(meta.tagline),
    loc: row.location ?? row.address ?? row.region ?? "",
    city: asString(meta.city),
    initials,
    phone: row.phone ?? "",
    whatsapp: row.whatsapp ?? undefined,
    desc: row.description ?? "",
    avatarBg: asString(meta.avatarBg) || accentColor || "#0F5C50",
    banner: row.banner_url || asString(meta.banner) || "linear-gradient(120deg,#06352d,#0f5c50 55%,#2f8f6f)",
    rating: asNumber(row.rating_average),
    reviewCount: asNumber(row.review_count),
    followers: asNumber(row.followers_count) || asNumber(meta.followers),
    trustScore: asNumber(meta.trustScore, Math.round(asNumber(row.rating_average) * 20)),
    joined: asString(meta.joined, new Date(row.created_at).toLocaleDateString("en-UG", { month: "short", year: "numeric" })),
    verified: row.is_verified,
    responseRate: asNumber(meta.responseRate, 95),
    shipsNationwide: meta.shipsNationwide !== false,
    badges: asStringArray(meta.badges),
    categories: categories.length ? categories : ((row.category ? [row.category] : []) as CategoryId[]),
    pickup: meta.pickup !== false,
    boda: meta.boda !== false,
  };
}

export function mapProduct(row: ProductRow): Product {
  const meta = asRecord(row.market_meta);
  const delivery = asRecord(meta.delivery as Json);
  const rawColors = Array.isArray(row.colors) ? row.colors : [];
  const colors = rawColors.map((color) =>
    typeof color === "string"
      ? { n: color, h: "#D8D2C4" }
      : {
          n: asString((color as { n?: unknown }).n),
          h: asString((color as { h?: unknown }).h, "#D8D2C4"),
        }
  );

  return {
    id: row.id,
    vendorId: row.vendor_id,
    name: row.name,
    priceNum: asNumber(row.price),
    image: row.photo_url ?? row.photo_urls?.[0] ?? undefined,
    images: row.photo_urls?.length
      ? row.photo_urls
      : row.photo_url
      ? [row.photo_url]
      : undefined,
    desc: row.description ?? "",
    category: (row.category && MARKET_CATEGORY_IDS.has(row.category as CategoryId)
      ? row.category
      : "fresh-produce") as CategoryId,
    condition: (row.condition || "New") as Product["condition"],
    stock: asNumber(row.stock),
    sold: asNumber(meta.sold),
    rating: asNumber(row.rating_average),
    reviewCount: asNumber(row.review_count),
    trending: meta.trending === true,
    featured: row.is_featured,
    dealPercent: row.discount_pct || undefined,
    acceptsOffers: meta.acceptsOffers === true,
    auction:
      meta.auction && typeof meta.auction === "object"
        ? (meta.auction as Product["auction"])
        : undefined,
    sizes: row.sizes?.length ? row.sizes : undefined,
    colors: colors.length ? colors : undefined,
    bg: asString(meta.bg, "#EDE9DD"),
    accent: asString(meta.accent) || undefined,
    delivery: {
      pickup: delivery.pickup !== false,
      boda: asNumber(delivery.boda),
      shipping: delivery.shipping === null ? null : asNumber(delivery.shipping, 0),
      shipsFrom: asString(delivery.shipsFrom, "Kampala"),
      eta: asString(delivery.eta, "1–3 days nationwide"),
    },
    specs: Array.isArray(meta.specs)
      ? (meta.specs as { label?: unknown; value?: unknown }[]).map((spec) => ({
          label: asString(spec.label),
          value: asString(spec.value),
        }))
      : undefined,
  };
}

export function mapReview(row: ReviewRow): Review {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    productId: row.product_id,
    author: row.author_name ?? "Verified buyer",
    rating: row.rating,
    text: row.comment ?? "",
    date: new Date(row.created_at).toLocaleDateString("en-UG", { day: "numeric", month: "short" }),
    verified: row.is_verified,
  };
}

export function mapCartLine(row: {
  id: string;
  product_id: string;
  qty: number;
  size: string | null;
  color: string | null;
  unit_price: number;
  offer_id: string | null;
  created_at: string;
}): CartLine {
  return {
    key: row.id,
    productId: row.product_id,
    qty: row.qty,
    size: row.size ?? undefined,
    color: row.color ?? undefined,
    unitPrice: Number(row.unit_price),
    addedAt: new Date(row.created_at).getTime(),
    offerId: row.offer_id ?? undefined,
  };
}

export function mapAddress(row: {
  id: string;
  label: string;
  recipient: string | null;
  phone: string | null;
  line1: string;
  city: string | null;
  region: string | null;
  is_default: boolean;
}): Address {
  return {
    id: row.id,
    label: row.label,
    recipient: row.recipient ?? "",
    phone: row.phone ?? "",
    line1: row.line1,
    city: row.city ?? "",
    region: row.region ?? "",
    isDefault: row.is_default,
  };
}

function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    productId: row.product_id ?? "",
    name: row.product_name,
    image: row.image_url ?? undefined,
    bg: "#EDE9DD",
    qty: row.qty,
    unitPrice: Number(row.unit_price),
    size: row.size ?? undefined,
    color: row.color ?? undefined,
  };
}

export function mapOrderGroup(
  order: OrderRow,
  items: OrderItemRow[],
  vendor?: Vendor
): VendorOrderGroup {
  return {
    vendorId: order.vendor_id,
    vendorName: vendor?.name ?? "Quonnect stall",
    vendorSlug: vendor?.slug ?? "",
    items: items.map(mapOrderItem),
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.delivery_fee),
    discount: Number(order.discount),
    commission: Number(order.commission),
    payout: Number(order.payout),
    deliveryMethod: order.delivery_method as VendorOrderGroup["deliveryMethod"],
    status: order.status as OrderStatus,
    trackingCode: order.tracking_code ?? undefined,
    pickupCode: order.pickup_code ?? undefined,
    escrowHeld: order.escrow_held,
    releasedAt: order.confirmed_at ? new Date(order.confirmed_at).getTime() : undefined,
    dbId: order.id,
    checkoutId: order.checkout_id,
  };
}

export function mapOrders(
  orders: OrderRow[],
  items: OrderItemRow[],
  vendors: Record<string, Vendor>
): Order[] {
  const byCheckout = new Map<string, { orders: OrderRow[]; items: OrderItemRow[] }>();
  for (const order of orders) {
    const key = order.checkout_id || order.id;
    const entry = byCheckout.get(key) ?? { orders: [], items: [] };
    entry.orders.push(order);
    entry.items.push(...items.filter((item) => item.order_id === order.id));
    byCheckout.set(key, entry);
  }

  return Array.from(byCheckout.entries())
    .map(([checkoutId, entry]) => {
      const first = entry.orders[0];
      const groups = entry.orders.map((order) => {
        const orderItems = entry.items.filter((item) => item.order_id === order.id);
        return mapOrderGroup(order, orderItems, vendors[order.vendor_id]);
      });
      const total = entry.orders.reduce((sum, order) => sum + Number(order.total), 0);
      const createdAt = new Date(first.created_at).getTime();
      const paidAt = first.paid_at ? new Date(first.paid_at).getTime() : createdAt;
      const timeline = [
        { status: "pending_payment" as const, at: createdAt, note: "Order placed" },
        { status: "paid" as const, at: paidAt, note: `Payment confirmed via ${first.payment_method ?? "Quonnect"}` },
        ...entry.orders
          .filter((order) => ["processing", "dispatched", "delivered", "completed", "cancelled", "disputed"].includes(order.status))
          .map((order) => ({
            status: order.status as OrderStatus,
            at: new Date(order.updated_at).getTime(),
            note: `Fulfilment updated to ${order.status.replace("_", " ")}`,
          })),
      ];

      return {
        id: first.checkout_ref ?? first.order_no,
        createdAt,
        buyerName: first.buyer_name ?? "",
        buyerPhone: first.buyer_phone ?? "",
        address: (first.delivery_address as Address | null) ?? null,
        paymentMethod: first.payment_method ?? "Quonnect",
        groups,
        timeline,
        protectionUntil: createdAt + 1000 * 60 * 60 * 24 * 14,
        total,
        checkoutId,
      } satisfies Order & { checkoutId: string };
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function mapOffer(row: {
  id: string;
  product_id: string;
  vendor_id: string;
  buyer_name: string | null;
  amount: number;
  list_price: number;
  message: string | null;
  status: string;
  counter_amount: number | null;
  created_at: string;
}): Offer {
  return {
    id: row.id,
    productId: row.product_id,
    vendorId: row.vendor_id,
    buyerName: row.buyer_name ?? "Buyer",
    amount: Number(row.amount),
    listPrice: Number(row.list_price),
    message: row.message ?? undefined,
    status: row.status as Offer["status"],
    counterAmount: row.counter_amount ? Number(row.counter_amount) : undefined,
    createdAt: new Date(row.created_at).getTime(),
  };
}

export function mapClaim(row: {
  id: string;
  order_ref: string | null;
  vendor_id: string;
  buyer_name: string | null;
  reason: string;
  detail: string | null;
  amount: number;
  status: string;
  created_at: string;
}): Claim {
  return {
    id: row.id,
    orderId: row.order_ref ?? "",
    vendorId: row.vendor_id,
    buyerName: row.buyer_name ?? "",
    reason: row.reason,
    detail: row.detail ?? "",
    amount: Number(row.amount),
    status: row.status as Claim["status"],
    createdAt: new Date(row.created_at).getTime(),
  };
}

export function mapApplication(row: {
  id: string;
  applicant_user_id?: string | null;
  business_name: string;
  owner: string | null;
  phone: string | null;
  city: string | null;
  category: string | null;
  nin_status: string;
  payout_method: string | null;
  submitted_at: string;
  status: string;
  note: string | null;
}): VendorApplication {
  return {
    id: row.id,
    applicantUserId: row.applicant_user_id ?? null,
    businessName: row.business_name,
    owner: row.owner ?? "",
    phone: row.phone ?? "",
    city: row.city ?? "",
    category: row.category ?? "",
    ninStatus: row.nin_status as VendorApplication["ninStatus"],
    payoutMethod: row.payout_method ?? "",
    submittedAt: new Date(row.submitted_at).getTime(),
    status: row.status as VendorApplication["status"],
    note: row.note ?? undefined,
  };
}

export function mapMessage(row: {
  id: string;
  vendor_id: string;
  sender_role: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  author_name?: string | null;
}): Message {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    from: row.sender_role === "vendor" ? "vendor" : "buyer",
    author: row.author_name ?? (row.sender_role === "vendor" ? "Seller" : "Buyer"),
    text: row.body,
    at: new Date(row.created_at).getTime(),
    read: Boolean(row.read_at),
  };
}

export function mapNotification(row: {
  id: string;
  title: string;
  body: string | null;
  kind: string;
  read_at: string | null;
  created_at: string;
}) {
  return {
    id: row.id,
    title: row.title,
    body: row.body ?? "",
    at: new Date(row.created_at).getTime(),
    read: Boolean(row.read_at),
    kind: row.kind as "order" | "offer" | "auction" | "vendor" | "system",
  };
}
