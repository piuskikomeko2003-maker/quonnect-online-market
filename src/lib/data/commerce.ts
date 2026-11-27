import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BookingRow,
  CartItemRow,
  Database,
  OrderItemRow,
  OrderRow,
} from "@/types/database.types";
import type { Json } from "@/types/database.types";

type Client = SupabaseClient<Database>;

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------
export async function listCart(client: Client, customerId: string): Promise<CartItemRow[]> {
  return unwrap(
    await client
      .from("cart_items")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: true })
  );
}

export async function addCartItem(
  client: Client,
  input: {
    customerId: string;
    productId: string;
    vendorId: string;
    qty: number;
    unitPrice: number;
    size?: string;
    color?: string;
    offerId?: string;
  }
): Promise<CartItemRow> {
  let query = client
    .from("cart_items")
    .select("*")
    .eq("customer_id", input.customerId)
    .eq("product_id", input.productId);

  query = input.size ? query.eq("size", input.size) : query.is("size", null);
  query = input.color ? query.eq("color", input.color) : query.is("color", null);
  query = input.offerId ? query.eq("offer_id", input.offerId) : query.is("offer_id", null);

  const { data: existing, error: selectError } = await query.maybeSingle();
  if (selectError) throw new Error(selectError.message);

  if (existing) {
    return unwrap(
      await client
        .from("cart_items")
        .update({ qty: existing.qty + input.qty, unit_price: input.unitPrice })
        .eq("id", existing.id)
        .select("*")
        .single()
    );
  }

  return unwrap(
    await client
      .from("cart_items")
      .insert({
        customer_id: input.customerId,
        product_id: input.productId,
        vendor_id: input.vendorId,
        qty: input.qty,
        unit_price: input.unitPrice,
        size: input.size ?? null,
        color: input.color ?? null,
        offer_id: input.offerId ?? null,
      })
      .select("*")
      .single()
  );
}

export async function updateCartQty(client: Client, id: string, qty: number) {
  if (qty <= 0) return removeCartItem(client, id);
  const { error } = await client.from("cart_items").update({ qty }).eq("id", id);
  if (error) throw new Error(error.message);
  return null;
}

export async function removeCartItem(client: Client, id: string) {
  const { error } = await client.from("cart_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return null;
}

export async function clearCart(client: Client, customerId: string, vendorIds?: string[]) {
  let query = client.from("cart_items").delete().eq("customer_id", customerId);
  if (vendorIds?.length) query = query.in("vendor_id", vendorIds);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export async function listOrders(
  client: Client,
  options: { customerId?: string; vendorId?: string; limit?: number } = {}
): Promise<OrderRow[]> {
  let query = client.from("orders").select("*").order("created_at", { ascending: false });
  if (options.customerId) query = query.eq("customer_id", options.customerId);
  if (options.vendorId) query = query.eq("vendor_id", options.vendorId);
  return unwrap(await query.limit(options.limit ?? 100));
}

export async function listOrderItems(client: Client, orderIds: string[]): Promise<OrderItemRow[]> {
  if (!orderIds.length) return [];
  return unwrap(await client.from("order_items").select("*").in("order_id", orderIds));
}

export async function getOrder(client: Client, id: string): Promise<OrderRow | null> {
  const { data, error } = await client.from("orders").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function checkoutOrder(
  client: Client,
  input: {
    vendorId: string;
    items: { product_id: string; qty: number; size?: string; color?: string; offer_id?: string }[];
    deliveryMethod: string;
    promoCode?: string;
    deliveryAddress?: Json;
    paymentMethod: string;
    buyerName: string;
    buyerPhone: string;
    notes?: string;
    checkoutId?: string;
    checkoutRef?: string;
  }
) {
  const { data, error } = await client.rpc("checkout_order", {
    p_vendor_id: input.vendorId,
    p_items: input.items as Json,
    p_delivery_method: input.deliveryMethod,
    p_promo_code: input.promoCode ?? null,
    p_delivery_address: input.deliveryAddress ?? null,
    p_payment_method: input.paymentMethod,
    p_buyer_name: input.buyerName,
    p_buyer_phone: input.buyerPhone,
    p_notes: input.notes ?? null,
    p_checkout_id: input.checkoutId ?? null,
    p_checkout_ref: input.checkoutRef ?? null,
  });
  if (error) throw new Error(error.message);
  return data as {
    order_id: string;
    order_no: string;
    checkout_id: string;
    total: number;
    subtotal: number;
    discount: number;
    delivery_fee: number;
  };
}

export async function advanceOrderStatus(client: Client, orderId: string, status: string) {
  const { data, error } = await client.rpc("advance_order_status", {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function confirmOrderDelivery(client: Client, orderId: string) {
  const { data, error } = await client.rpc("confirm_order_delivery", { p_order_id: orderId });
  if (error) throw new Error(error.message);
  return data;
}

export async function cancelOrder(client: Client, orderId: string) {
  const { data, error } = await client.rpc("cancel_order", { p_order_id: orderId });
  if (error) throw new Error(error.message);
  return data;
}

export async function openOrderClaim(
  client: Client,
  orderId: string,
  reason: string,
  detail?: string
) {
  const { data, error } = await client.rpc("open_order_claim", {
    p_order_id: orderId,
    p_reason: reason,
    p_detail: detail ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function findVendorOrder(
  client: Client,
  checkoutRef: string,
  vendorId: string
): Promise<OrderRow | null> {
  const { data, error } = await client
    .from("orders")
    .select("*")
    .eq("checkout_ref", checkoutRef)
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------
export async function listBookings(
  client: Client,
  options: { customerId?: string; vendorId?: string } = {}
): Promise<BookingRow[]> {
  let query = client.from("bookings").select("*").order("booking_date", { ascending: false });
  if (options.customerId) query = query.eq("customer_id", options.customerId);
  if (options.vendorId) query = query.eq("vendor_id", options.vendorId);
  return unwrap(await query);
}

export async function createBooking(client: Client, input: Partial<BookingRow>) {
  return unwrap(await client.from("bookings").insert(input).select("*").single());
}

export async function updateBooking(client: Client, id: string, input: Partial<BookingRow>) {
  return unwrap(await client.from("bookings").update(input).eq("id", id).select("*").single());
}

export async function deleteBooking(client: Client, id: string) {
  const { error } = await client.from("bookings").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
