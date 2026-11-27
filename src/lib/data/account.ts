import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CustomerAddressRow,
  Database,
  NotificationRow,
  ProfileRow,
} from "@/types/database.types";

type Client = SupabaseClient<Database>;

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

// ---------------------------------------------------------------------------
// Profile / identity
// ---------------------------------------------------------------------------
export async function getProfile(client: Client, userId: string): Promise<ProfileRow | null> {
  const { data, error } = await client.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateProfile(client: Client, userId: string, input: Partial<ProfileRow>) {
  return unwrap(await client.from("profiles").update(input).eq("id", userId).select("*").single());
}

export async function updateCustomerProfile(
  client: Client,
  userId: string,
  input: Record<string, unknown>
) {
  const { data, error } = await client
    .from("customer_profiles")
    .upsert({ id: userId, ...input }, { onConflict: "id" })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// ---------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------
export async function listAddresses(client: Client, customerId: string): Promise<CustomerAddressRow[]> {
  return unwrap(
    await client
      .from("customer_addresses")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: true })
  );
}

export async function createAddress(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("customer_addresses").insert(input).select("*").single());
}

export async function deleteAddress(client: Client, id: string) {
  const { error } = await client.from("customer_addresses").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setDefaultAddress(client: Client, customerId: string, id: string) {
  const clear = await client
    .from("customer_addresses")
    .update({ is_default: false })
    .eq("customer_id", customerId);
  if (clear.error) throw new Error(clear.error.message);
  const result = await client.from("customer_addresses").update({ is_default: true }).eq("id", id);
  if (result.error) throw new Error(result.error.message);
}

// ---------------------------------------------------------------------------
// Watchlist / follows
// ---------------------------------------------------------------------------
export async function listWatchlist(client: Client, customerId: string): Promise<string[]> {
  const rows = unwrap(
    await client.from("watchlist_items").select("product_id").eq("customer_id", customerId)
  ) as { product_id: string }[];
  return rows.map((row) => row.product_id);
}

export async function toggleWatchlist(client: Client, customerId: string, productId: string) {
  const { data } = await client
    .from("watchlist_items")
    .select("id")
    .eq("customer_id", customerId)
    .eq("product_id", productId)
    .maybeSingle();

  if (data) {
    const { error } = await client.from("watchlist_items").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await client
    .from("watchlist_items")
    .insert({ customer_id: customerId, product_id: productId });
  if (error) throw new Error(error.message);
  return true;
}

export async function listFollows(client: Client, customerId: string): Promise<string[]> {
  const rows = unwrap(
    await client.from("vendor_follows").select("vendor_id").eq("customer_id", customerId)
  ) as { vendor_id: string }[];
  return rows.map((row) => row.vendor_id);
}

export async function toggleFollow(client: Client, customerId: string, vendorId: string) {
  const { data } = await client
    .from("vendor_follows")
    .select("id")
    .eq("customer_id", customerId)
    .eq("vendor_id", vendorId)
    .maybeSingle();

  if (data) {
    const { error } = await client.from("vendor_follows").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await client.from("vendor_follows").insert({ customer_id: customerId, vendor_id: vendorId });
  if (error) throw new Error(error.message);
  return true;
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export async function listNotifications(client: Client, userId: string): Promise<NotificationRow[]> {
  return unwrap(
    await client
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50)
  );
}

export async function markNotificationsRead(client: Client, userId: string) {
  const { error } = await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Offers
// ---------------------------------------------------------------------------
export async function listOffers(
  client: Client,
  options: { customerId?: string; vendorId?: string } = {}
) {
  let query = client.from("offers").select("*").order("created_at", { ascending: false });
  if (options.customerId) query = query.eq("customer_id", options.customerId);
  if (options.vendorId) query = query.eq("vendor_id", options.vendorId);
  return unwrap(await query);
}

export async function createOffer(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("offers").insert(input).select("*").single());
}

export async function updateOffer(client: Client, id: string, input: Record<string, unknown>) {
  return unwrap(await client.from("offers").update(input).eq("id", id).select("*").single());
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------
export async function listClaims(
  client: Client,
  options: { customerId?: string; vendorId?: string } = {}
) {
  let query = client.from("claims").select("*").order("created_at", { ascending: false });
  if (options.customerId) query = query.eq("customer_id", options.customerId);
  if (options.vendorId) query = query.eq("vendor_id", options.vendorId);
  return unwrap(await query);
}

export async function createClaim(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("claims").insert(input).select("*").single());
}

export async function updateClaim(client: Client, id: string, input: Record<string, unknown>) {
  return unwrap(await client.from("claims").update(input).eq("id", id).select("*").single());
}

// ---------------------------------------------------------------------------
// Vendor applications
// ---------------------------------------------------------------------------
export async function listApplications(client: Client) {
  return unwrap(
    await client.from("vendor_applications").select("*").order("submitted_at", { ascending: false })
  );
}

export async function submitApplication(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("vendor_applications").insert(input).select("*").single());
}

export async function updateApplication(client: Client, id: string, input: Record<string, unknown>) {
  return unwrap(await client.from("vendor_applications").update(input).eq("id", id).select("*").single());
}

// ---------------------------------------------------------------------------
// Platform settings
// ---------------------------------------------------------------------------
export async function getCommissionRate(client: Client): Promise<number> {
  const { data, error } = await client
    .from("platform_settings")
    .select("value")
    .eq("key", "commission_rate")
    .maybeSingle();
  if (error) throw new Error(error.message);
  const value = data?.value as { rate?: number } | undefined;
  return typeof value?.rate === "number" ? value.rate : 0.08;
}

export async function setCommissionRate(client: Client, rate: number) {
  const { error } = await client
    .from("platform_settings")
    .upsert({ key: "commission_rate", value: { rate }, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
