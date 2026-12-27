import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/** A short-lived address for a provider's logo; the storage rules show it only while one of its ads is active. */
export async function signedLogo(supabase: SupabaseClient<Database>, path: string): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("professional-logos").createSignedUrl(path, 3600);
  return error ? null : data.signedUrl;
}

export async function categoryLabels(supabase: SupabaseClient<Database>): Promise<Map<string, string>> {
  const { data, error } = await supabase.from("service_categories").select("value,label").order("position");
  if (error) throw error;
  return new Map(data.map((c) => [c.value, c.label]));
}
