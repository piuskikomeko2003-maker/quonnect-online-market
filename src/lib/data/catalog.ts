import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CategoryRow,
  Database,
  ProductRow,
  VendorRow,
} from "@/types/database.types";

type Client = SupabaseClient<Database>;

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export interface ProductFilters {
  search?: string;
  categoryId?: string;
  vendorId?: string;
  featured?: boolean;
  page?: number;
  pageSize?: number;
}

export async function listCategories(client: Client): Promise<CategoryRow[]> {
  return unwrap(
    await client.from("categories").select("*").eq("is_active", true).order("sort_order")
  );
}

export async function listAllCategories(client: Client): Promise<CategoryRow[]> {
  return unwrap(await client.from("categories").select("*").order("sort_order"));
}

export async function createCategory(client: Client, input: Partial<CategoryRow>) {
  return unwrap(await client.from("categories").insert(input).select("*").single());
}

export async function updateCategory(client: Client, id: string, input: Partial<CategoryRow>) {
  return unwrap(await client.from("categories").update(input).eq("id", id).select("*").single());
}

export async function deleteCategory(client: Client, id: string) {
  const result = await client.from("categories").delete().eq("id", id);
  if (result.error) throw new Error(result.error.message);
}

export async function listVendors(client: Client): Promise<VendorRow[]> {
  return unwrap(
    await client
      .from("vendors")
      .select("*")
      .is("deleted_at", null)
      .order("is_verified", { ascending: false })
      .order("business_name")
  );
}

export async function listMarketVendors(client: Client): Promise<VendorRow[]> {
  return unwrap(
    await client
      .from("vendors")
      .select("*")
      .eq("is_market_active", true)
      .eq("is_verified", true)
      .is("deleted_at", null)
      .order("business_name")
  );
}

export async function getVendorBySlug(client: Client, slug: string): Promise<VendorRow | null> {
  const { data, error } = await client.from("vendors").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getVendor(client: Client, id: string): Promise<VendorRow | null> {
  const { data, error } = await client.from("vendors").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getMyVendor(client: Client, userId: string): Promise<VendorRow | null> {
  const { data, error } = await client
    .from("vendors")
    .select("*")
    .or(`owner_id.eq.${userId},user_id.eq.${userId}`)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function becomeVendor(
  client: Client,
  input: {
    businessName: string;
    category?: string;
    location?: string;
    phone?: string;
    description?: string;
    logoUrl?: string;
    bannerUrl?: string;
  }
): Promise<string> {
  const { data, error } = await client.rpc("become_vendor", {
    p_business_name: input.businessName,
    p_category: input.category ?? null,
    p_location: input.location ?? null,
    p_phone: input.phone ?? null,
    p_description: input.description ?? null,
    p_logo_url: input.logoUrl ?? null,
    p_banner_url: input.bannerUrl ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function updateVendor(client: Client, id: string, input: Partial<VendorRow>) {
  return unwrap(await client.from("vendors").update(input).eq("id", id).select("*").single());
}

export async function listStalls(client: Client) {
  return unwrap(await client.from("stalls").select("*"));
}

export async function listProducts(client: Client, filters: ProductFilters = {}): Promise<ProductRow[]> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 48));
  let query = client
    .from("products")
    .select("*")
    .eq("is_active", true)
    .is("deleted_at", null);

  if (filters.search) query = query.ilike("name", `%${filters.search}%`);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.vendorId) query = query.eq("vendor_id", filters.vendorId);
  if (filters.featured) query = query.eq("is_featured", true);

  return unwrap(
    await query
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1)
  );
}

export async function listVendorProducts(client: Client, vendorId: string): Promise<ProductRow[]> {
  return unwrap(
    await client
      .from("products")
      .select("*")
      .eq("vendor_id", vendorId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
  );
}

export async function getProduct(client: Client, id: string): Promise<ProductRow | null> {
  const { data, error } = await client.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createProduct(client: Client, input: Partial<ProductRow>) {
  return unwrap(await client.from("products").insert(input).select("*").single());
}

export async function updateProduct(client: Client, id: string, input: Partial<ProductRow>) {
  return unwrap(await client.from("products").update(input).eq("id", id).select("*").single());
}

/**
 * Merges keys into a product's `market_meta` JSON. The vendor listing editor
 * uses this so toggling "Make an offer" never drops delivery, specs or auction
 * data that was stored on the row earlier.
 */
export async function updateProductMarketMeta(
  client: Client,
  id: string,
  patch: Record<string, unknown>
) {
  const { data, error } = await client
    .from("products")
    .select("market_meta")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const current =
    data?.market_meta &&
    typeof data.market_meta === "object" &&
    !Array.isArray(data.market_meta)
      ? (data.market_meta as Record<string, unknown>)
      : {};

  return updateProduct(client, id, {
    market_meta: { ...current, ...patch } as ProductRow["market_meta"],
  });
}

export async function deleteProduct(client: Client, id: string) {
  const { error } = await client
    .from("products")
    .update({ deleted_at: new Date().toISOString(), is_active: false })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateStock(client: Client, id: string, stock: number) {
  return updateProduct(client, id, { stock: Math.max(0, Math.floor(stock)) });
}

export async function uploadProductImage(
  client: Client,
  vendorId: string,
  file: File
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${vendorId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await client.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return client.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

export async function uploadVendorAsset(
  client: Client,
  userId: string,
  bucket: "vendor-logos" | "vendor-banners",
  file: File
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/${bucket === "vendor-logos" ? "logo" : "banner"}.${ext}`;
  const { error } = await client.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw new Error(error.message);
  return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function listPromos(client: Client, vendorId?: string) {
  let query = client.from("promo_codes").select("*").eq("is_active", true).order("created_at", { ascending: false });
  if (vendorId) query = query.eq("vendor_id", vendorId);
  return unwrap(await query);
}

export async function createPromo(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("promo_codes").insert(input).select("*").single());
}

export async function deletePromo(client: Client, id: string) {
  const { error } = await client.from("promo_codes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listReviews(client: Client, productId?: string) {
  let query = client.from("reviews").select("*").order("created_at", { ascending: false });
  if (productId) query = query.eq("product_id", productId);
  return unwrap(await query.limit(200));
}

export async function createReview(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("reviews").insert(input).select("*").single());
}

export async function updateReview(client: Client, id: string, input: Record<string, unknown>) {
  return unwrap(await client.from("reviews").update(input).eq("id", id).select("*").single());
}

export async function deleteReview(client: Client, id: string) {
  const { error } = await client.from("reviews").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listBids(client: Client, productId?: string) {
  let query = client.from("bids").select("*").order("created_at", { ascending: false });
  if (productId) query = query.eq("product_id", productId);
  return unwrap(await query);
}

export async function placeBid(client: Client, input: Record<string, unknown>) {
  return unwrap(await client.from("bids").insert(input).select("*").single());
}
