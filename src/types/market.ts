export type CategoryId =
  | "fresh-produce"
  | "fashion"
  | "beauty-care"
  | "home-craft"
  | "foods-snacks"
  | "accessories"
  | "textiles"
  | "electronics";

export interface Category {
  id: CategoryId | "all";
  name: string;
  blurb?: string;
  dbId?: string;
  slug?: string;
}

export interface Vendor {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  loc: string;
  city: string;
  initials: string;
  phone: string;
  whatsapp?: string;
  desc: string;
  avatarBg: string;
  banner: string;
  rating: number;
  reviewCount: number;
  followers: number;
  trustScore: number;
  joined: string;
  verified: boolean;
  responseRate: number;
  shipsNationwide: boolean;
  badges: string[];
  categories: CategoryId[];
  pickup: boolean;
  boda: boolean;
}

export interface ProductColor {
  n: string;
  h: string;
}

export interface Auction {
  endsAt: number;
  startBid: number;
  currentBid: number;
  bids: number;
  minIncrement: number;
}

export interface Product {
  id: string;
  vendorId: string;
  name: string;
  priceNum: number;
  image?: string;
  /** Gallery photos when a vendor uploads more than one image. */
  images?: string[];
  desc: string;
  category: CategoryId;
  condition: "New" | "Used" | "Refurbished" | "Handmade";
  stock: number;
  sold: number;
  rating: number;
  reviewCount: number;
  trending?: boolean;
  featured?: boolean;
  dealPercent?: number;
  acceptsOffers?: boolean;
  auction?: Auction;
  sizes?: string[];
  colors?: ProductColor[];
  bg: string;
  accent?: string;
  delivery: {
    pickup: boolean;
    boda: number;
    shipping: number | null;
    shipsFrom: string;
    eta: string;
  };
  specs?: { label: string; value: string }[];
}

export interface CartLine {
  key: string;
  productId: string;
  qty: number;
  size?: string;
  color?: string;
  unitPrice: number;
  addedAt: number;
  offerId?: string;
}

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  city: string;
  region: string;
  isDefault?: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  vendorId: string;
  percent: number;
  maxDiscount: number;
  minSpend: number;
  label: string;
}

export type DeliveryMethod = "boda" | "shipping" | "pickup";

export interface OrderItem {
  productId: string;
  name: string;
  image?: string;
  bg: string;
  qty: number;
  unitPrice: number;
  size?: string;
  color?: string;
}

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "dispatched"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export interface VendorOrderGroup {
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  commission: number;
  payout: number;
  deliveryMethod: DeliveryMethod;
  status: OrderStatus;
  trackingCode?: string;
  pickupCode?: string;
  courier?: string;
  escrowHeld: boolean;
  releasedAt?: number;
  /** Database row id for this vendor's order. */
  dbId?: string;
  /** Shared checkout id for multi-vendor orders. */
  checkoutId?: string;
}

export interface TimelineEvent {
  status: OrderStatus | "escrow_held" | "escrow_released";
  at: number;
  note: string;
}

export interface Order {
  id: string;
  createdAt: number;
  buyerName: string;
  buyerPhone: string;
  address: Address | null;
  paymentMethod: string;
  groups: VendorOrderGroup[];
  timeline: TimelineEvent[];
  protectionUntil: number;
  total: number;
}

export type OfferStatus = "pending" | "accepted" | "countered" | "declined";

export interface Offer {
  id: string;
  productId: string;
  vendorId: string;
  buyerName: string;
  amount: number;
  listPrice: number;
  message?: string;
  status: OfferStatus;
  counterAmount?: number;
  createdAt: number;
}

export interface Bid {
  id: string;
  productId: string;
  amount: number;
  buyerName: string;
  createdAt: number;
}

export interface Review {
  id: string;
  vendorId: string;
  productId?: string;
  author: string;
  rating: number;
  text: string;
  date: string;
  verified: boolean;
}

export interface Claim {
  id: string;
  orderId: string;
  vendorId: string;
  buyerName: string;
  reason: string;
  detail: string;
  amount: number;
  status: "open" | "reviewing" | "resolved" | "refunded";
  createdAt: number;
}

export interface VendorApplication {
  id: string;
  applicantUserId?: string | null;
  businessName: string;
  owner: string;
  phone: string;
  city: string;
  category: string;
  ninStatus: "verified" | "pending" | "failed";
  payoutMethod: string;
  submittedAt: number;
  status: "pending" | "approved" | "rejected";
  note?: string;
}

export interface Message {
  id: string;
  vendorId: string;
  from: "buyer" | "vendor";
  author: string;
  text: string;
  at: number;
  read: boolean;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  at: number;
  read: boolean;
  kind: "order" | "offer" | "auction" | "vendor" | "system";
}


export interface Booking {
  id: string;
  vendorId: string;
  customerId: string;
  title: string;
  bookingDate: string;
  timeSlot: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  total: number;
  contactName: string;
  contactPhone: string;
  notes?: string;
  createdAt: number;
}

export interface UserSession {
  name: string;
  phone: string;
  role: "buyer" | "vendor" | "admin" | "guest";
  vendorId?: string;
}

export interface VendorStats {
  revenue: number;
  orders: number;
  views: number;
  conversion: number;
}

export interface OrderDraft {
  vendorIds: string[];
  fulfillment: Record<string, DeliveryMethod>;
  promos: Record<string, string>;
}
