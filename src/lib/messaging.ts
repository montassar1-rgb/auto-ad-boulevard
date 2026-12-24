import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const messageSchema = z.string().trim().min(1, "Écrivez un message.").max(3000, "Votre message doit contenir au maximum 3 000 caractères.");
export function canContactSeller(userId: string | null, sellerId: string, status: string) {
  return status === "active" && userId !== sellerId;
}
export const conversationsQueryOptions = (userId: string, page: number) => queryOptions({
  queryKey: ["conversations", userId, page],
  queryFn: async () => {
    const { data, error, count } = await supabase.from("conversations").select("*", { count: "exact" })
      .order("updated_at", { ascending: false }).order("id").range((page - 1) * 20, page * 20 - 1);
    if (error) throw new Error("Vos conversations n’ont pas pu être chargées.");
    return { items: data, count: count ?? 0 };
  },
});
export const conversationQueryOptions = (userId: string, id: string) => queryOptions({
  queryKey: ["conversation", userId, id],
  queryFn: async () => {
    const { data, error } = await supabase.from("conversations").select("*").eq("id", id).maybeSingle();
    if (error || !data) throw new Error("Cette conversation est inaccessible.");
    return data;
  },
});
export const messagesQueryOptions = (userId: string, id: string, page: number) => queryOptions({
  queryKey: ["messages", userId, id, page],
  queryFn: async () => {
    const { data, error, count } = await supabase.from("messages").select("*", { count: "exact" }).eq("conversation_id", id)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 30, page * 30 - 1);
    if (error) throw new Error("Les messages n’ont pas pu être chargés.");
    return { items: data.reverse(), count: count ?? 0 };
  },
});