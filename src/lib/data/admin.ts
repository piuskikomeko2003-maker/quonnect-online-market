import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

type Client = SupabaseClient<Database>;

export async function setVendorStatus(
  client: Client,
  vendorId: string,
  verified: boolean,
  active: boolean
) {
  const { error } = await client.rpc("admin_set_vendor_status", {
    p_vendor_id: vendorId,
    p_verified: verified,
    p_active: active,
  });
  if (error) throw new Error(error.message);
}

export async function listAllOrders(client: Client) {
  const { data, error } = await client
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return data ?? [];
}
