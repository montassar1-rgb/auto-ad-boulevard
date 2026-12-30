import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { Publisher } from "@/lib/mobile-publish";

type Client = SupabaseClient<Database>;

/** The caller's profile and standing, read as the caller: what decides whether they may publish. */
export async function readPublisher(supabase: Client, userId: string) {
  const [profile, suspended, approved, admin] = await Promise.all([
    supabase.from("profiles").select("account_type,display_name,city,phone").eq("id", userId).maybeSingle(),
    supabase.from("suspended_accounts").select("user_id").eq("user_id", userId).maybeSingle(),
    supabase.from("approved_professionals").select("user_id").eq("user_id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
  ]);
  for (const answer of [profile, suspended, approved, admin]) if (answer.error) throw answer.error;
  const who: Publisher = {
    accountType: profile.data?.account_type ?? "",
    suspended: suspended.data !== null,
    approved: approved.data !== null,
    admin: admin.data !== null,
  };
  return { profile: profile.data, who };
}

const BUCKET = "listing-photos";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/** Stores a photo in the caller's folder and returns the long-lived link an ad keeps. */
export async function storePhoto(supabase: Client, userId: string, bytes: Uint8Array, ext: "jpg" | "png" | "webp"): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const type = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const upload = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: type });
  if (upload.error) throw upload.error;
  const signed = await supabase.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
  if (signed.error) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw signed.error;
  }
  return signed.data.signedUrl;
}

const STORED = /\/object\/sign\/listing-photos\/([^?#]+)/;

/** The caller's own stored photos among these links; anything else is refused by returning null. */
export function ownPhotoPaths(userId: string, urls: readonly string[]): string[] | null {
  const paths: string[] = [];
  for (const url of urls) {
    const path = decodeURIComponent(STORED.exec(url)?.[1] ?? "");
    if (!path.startsWith(`${userId}/`) || path.includes("..")) return null;
    paths.push(path);
  }
  return paths;
}

/** Withdraws photos that ended up on no ad. */
export async function dropPhotos(supabase: Client, paths: string[]): Promise<void> {
  if (paths.length > 0) await supabase.storage.from(BUCKET).remove(paths).catch(() => undefined);
}
