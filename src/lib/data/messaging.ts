import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConversationRow, Database, MessageRow } from "@/types/database.types";

type Client = SupabaseClient<Database>;

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export async function listConversations(
  client: Client,
  options: { customerId?: string; vendorId?: string }
): Promise<ConversationRow[]> {
  let query = client.from("conversations").select("*").order("last_message_at", { ascending: false });
  if (options.customerId) query = query.eq("customer_id", options.customerId);
  if (options.vendorId) query = query.eq("vendor_id", options.vendorId);
  return unwrap(await query);
}

export async function listMessages(client: Client, conversationIds: string[]): Promise<MessageRow[]> {
  if (!conversationIds.length) return [];
  return unwrap(
    await client
      .from("messages")
      .select("*")
      .in("conversation_id", conversationIds)
      .order("created_at", { ascending: true })
  );
}

export async function getOrCreateConversation(
  client: Client,
  customerId: string,
  vendorId: string,
  subject = "Marketplace chat"
): Promise<ConversationRow> {
  const { data, error } = await client
    .from("conversations")
    .select("*")
    .eq("customer_id", customerId)
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return data;

  return unwrap(
    await client
      .from("conversations")
      .insert({ customer_id: customerId, vendor_id: vendorId, subject })
      .select("*")
      .single()
  );
}

export async function sendMessage(
  client: Client,
  input: {
    conversationId: string;
    senderId: string;
    senderRole: "customer" | "vendor" | "admin";
    body: string;
  }
): Promise<MessageRow> {
  return unwrap(
    await client
      .from("messages")
      .insert({
        conversation_id: input.conversationId,
        sender_id: input.senderId,
        sender_role: input.senderRole,
        body: input.body,
      })
      .select("*")
      .single()
  );
}

export async function markConversationRead(client: Client, conversationId: string) {
  const { error } = await client.rpc("mark_conversation_read", {
    p_conversation_id: conversationId,
  });
  if (error) throw new Error(error.message);
}
