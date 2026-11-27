/**
 * Shared database contract for the Quonnect Online Market.
 *
 * This mirrors the Phase 1 migrations:
 *   supabase/migrations/20261127_*.sql
 *
 * Replace with `supabase gen types typescript --linked` once the migrations
 * are applied and the project is linked locally.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row> & Record<string, unknown>;
  Update: Partial<Row> & Record<string, unknown>;
  Relationships: [];
};

export type VendorRow = {
  id: string;
  user_id: string;
  owner_id: string | null;
  owner_name: string | null;
  business_name: string;
  stall_name: string | null;
  slug: string | null;
  category: string | null;
  region: string | null;
  location: string | null;
  phone: string | null;
  phone2: string | null;
  whatsapp: string | null;
  email: string | null;
  logo_url: string | null;
  banner_url: string | null;
  description: string | null;
  motto: string | null;
  address: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  currency: string;
  is_market_active: boolean;
  is_verified: boolean;
  market_meta: Json;
  rating_average: number;
  review_count: number;
  followers_count: number;
  features_enabled: Json;
  month_start_day: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export type ProductRow = {
  id: string;
  vendor_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  cost: number;
  currency: string;
  photo_url: string | null;
  photo_urls: string[];
  stock: number;
  low_stock_threshold: number;
  min_stock_alert: number;
  is_active: boolean;
  is_featured: boolean;
  discount_pct: number;
  condition: string;
  sizes: string[];
  colors: Json;
  market_meta: Json;
  rating_average: number;
  review_count: number;
  is_low_stock: boolean;
  category: string | null;
  sku: string | null;
  barcode: string | null;
  quantity_unit: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  blurb: string | null;
  icon: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type CustomerProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  default_address: string | null;
  city: string | null;
  region: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export type CustomerAddressRow = {
  id: string;
  customer_id: string;
  label: string;
  recipient: string | null;
  phone: string | null;
  line1: string;
  city: string | null;
  region: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export type CartItemRow = {
  id: string;
  customer_id: string;
  product_id: string;
  vendor_id: string;
  qty: number;
  size: string | null;
  color: string | null;
  unit_price: number;
  offer_id: string | null;
  created_at: string;
  updated_at: string;
}

export type OrderRow = {
  id: string;
  checkout_id: string;
  checkout_ref: string | null;
  order_no: string;
  customer_id: string;
  vendor_id: string;
  status: string;
  payment_status: string;
  payment_method: string | null;
  delivery_method: string;
  currency: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  commission: number;
  total: number;
  payout: number;
  delivery_address: Json;
  buyer_name: string | null;
  buyer_phone: string | null;
  notes: string | null;
  tracking_code: string | null;
  pickup_code: string | null;
  escrow_held: boolean;
  stock_committed: boolean;
  paid_at: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export type OrderItemRow = {
  id: string;
  order_id: string;
  vendor_id: string;
  product_id: string | null;
  product_name: string;
  image_url: string | null;
  qty: number;
  unit_price: number;
  total: number;
  size: string | null;
  color: string | null;
  offer_id: string | null;
  created_at: string;
}

export type BookingRow = {
  id: string;
  booking_no: string;
  vendor_id: string;
  customer_id: string;
  product_id: string | null;
  title: string;
  booking_date: string;
  time_slot: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  status: string;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ConversationRow = {
  id: string;
  customer_id: string;
  vendor_id: string;
  order_id: string | null;
  subject: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_role: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export type ReviewRow = {
  id: string;
  product_id: string;
  vendor_id: string;
  customer_id: string;
  order_id: string | null;
  author_name: string | null;
  rating: number;
  comment: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export type OfferRow = {
  id: string;
  product_id: string;
  vendor_id: string;
  customer_id: string;
  buyer_name: string | null;
  amount: number;
  list_price: number;
  message: string | null;
  status: string;
  counter_amount: number | null;
  created_at: string;
  updated_at: string;
}

export type BidRow = {
  id: string;
  product_id: string;
  customer_id: string;
  buyer_name: string | null;
  amount: number;
  created_at: string;
}

export type ClaimRow = {
  id: string;
  order_id: string | null;
  order_ref: string | null;
  vendor_id: string;
  customer_id: string;
  buyer_name: string | null;
  reason: string;
  detail: string | null;
  amount: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export type VendorApplicationRow = {
  id: string;
  applicant_user_id: string | null;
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
}

export type PromoCodeRow = {
  id: string;
  vendor_id: string;
  code: string;
  percent: number;
  max_discount: number;
  min_spend: number;
  label: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type WatchlistItemRow = {
  id: string;
  customer_id: string;
  product_id: string;
  created_at: string;
}

export type VendorFollowRow = {
  id: string;
  customer_id: string;
  vendor_id: string;
  created_at: string;
}

export type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  kind: string;
  read_at: string | null;
  created_at: string;
}

export type ProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export type PlatformSettingRow = {
  key: string;
  value: Json;
  updated_at: string;
}

export type FinanceEntryRow = {
  id: string;
  vendor_id: string;
  type: string;
  category: string;
  amount: number;
  source: string;
  entry_date: string;
  notes: string | null;
  source_order_id: string | null;
  account_id: string | null;
  receipt_url: string | null;
  is_sample: boolean;
  deleted_at: string | null;
  created_at: string;
}

export type StallRow = {
  id: string;
  vendor_id: string;
  name: string;
  tagline: string;
  accent_color: string;
  created_at: string;
  updated_at: string;
}

export type MarketSiteContentRow = {
  id: number;
  draft_json: Json;
  published_json: Json;
  updated_at: string;
  published_at: string;
  updated_by: string | null;
}

export type MarketMediaRow = {
  id: string;
  storage_path: string;
  url: string;
  filename: string;
  mime: string;
  size: number;
  uploaded_by: string | null;
  created_at: string;
}

export type Database = {
  public: {
    Tables: {
      vendors: Table<VendorRow>;
      products: Table<ProductRow>;
      categories: Table<CategoryRow>;
      customer_profiles: Table<CustomerProfileRow>;
      customer_addresses: Table<CustomerAddressRow>;
      cart_items: Table<CartItemRow>;
      orders: Table<OrderRow>;
      order_items: Table<OrderItemRow>;
      bookings: Table<BookingRow>;
      conversations: Table<ConversationRow>;
      messages: Table<MessageRow>;
      reviews: Table<ReviewRow>;
      offers: Table<OfferRow>;
      bids: Table<BidRow>;
      claims: Table<ClaimRow>;
      vendor_applications: Table<VendorApplicationRow>;
      promo_codes: Table<PromoCodeRow>;
      watchlist_items: Table<WatchlistItemRow>;
      vendor_follows: Table<VendorFollowRow>;
      notifications: Table<NotificationRow>;
      profiles: Table<ProfileRow>;
      platform_settings: Table<PlatformSettingRow>;
      finance_entries: Table<FinanceEntryRow>;
      stalls: Table<StallRow>;
      market_site_content: Table<MarketSiteContentRow>;
      market_media: Table<MarketMediaRow>;
    };
    Views: Record<string, never>;
    Functions: {
      become_vendor: {
        Args: {
          p_business_name: string;
          p_category?: string | null;
          p_location?: string | null;
          p_phone?: string | null;
          p_description?: string | null;
          p_logo_url?: string | null;
          p_banner_url?: string | null;
        };
        Returns: string;
      };
      checkout_order: {
        Args: {
          p_vendor_id: string;
          p_items: Json;
          p_delivery_method?: string;
          p_promo_code?: string | null;
          p_delivery_address?: Json;
          p_payment_method?: string;
          p_buyer_name?: string | null;
          p_buyer_phone?: string | null;
          p_notes?: string | null;
          p_checkout_id?: string | null;
          p_checkout_ref?: string | null;
        };
        Returns: Json;
      };
      advance_order_status: {
        Args: { p_order_id: string; p_status: string };
        Returns: OrderRow;
      };
      confirm_order_delivery: {
        Args: { p_order_id: string };
        Returns: OrderRow;
      };
      cancel_order: {
        Args: { p_order_id: string };
        Returns: OrderRow;
      };
      open_order_claim: {
        Args: { p_order_id: string; p_reason: string; p_detail?: string | null };
        Returns: string;
      };
      admin_set_vendor_status: {
        Args: { p_vendor_id: string; p_verified: boolean; p_active: boolean };
        Returns: undefined;
      };
      mark_conversation_read: {
        Args: { p_conversation_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
