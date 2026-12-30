import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Client = SupabaseClient<Database>;

export type AccountDeletionResult = { ok: true } | { ok: false; error: string };

/** Buckets where a member's files sit under a folder named after their account. */
const ACCOUNT_BUCKETS = ["listing-photos", "professional-logos"];

async function removeAccountFiles(admin: Client, userId: string) {
  for (const bucket of ACCOUNT_BUCKETS) {
    for (;;) {
      const { data, error } = await admin.storage.from(bucket).list(userId, { limit: 1000 });
      if (error) throw new Error(error.message);
      if (data.length === 0) break;
      const removed = await admin.storage
        .from(bucket)
        .remove(data.map((file) => `${userId}/${file.name}`));
      if (removed.error) throw new Error(removed.error.message);
    }
  }
}

/**
 * Permanently removes a member account: only an administrator may ask, never for themselves,
 * and never for another administrator. The privileged client is created only once the caller
 * is confirmed as an administrator. Every step can be repeated after a failure.
 */
export async function deleteAccountAsAdmin(input: {
  caller: Client;
  callerId: string;
  targetId: string;
  getAdmin: () => Promise<Client>;
}): Promise<AccountDeletionResult> {
  const role = await input.caller.rpc("has_role", { _user_id: input.callerId, _role: "admin" });
  if (role.error || role.data !== true) {
    return { ok: false, error: "Action réservée à l’administrateur." };
  }
  if (input.targetId === input.callerId) {
    return { ok: false, error: "Vous ne pouvez pas supprimer votre propre compte." };
  }
  const admin = await input.getAdmin();
  const cleared = await admin.rpc("admin_delete_account_data", { _user_id: input.targetId });
  if (cleared.error) {
    if (cleared.error.code === "42501") {
      return { ok: false, error: "Un compte administrateur ne peut pas être supprimé." };
    }
    console.error("account deletion: data", cleared.error.message);
    return { ok: false, error: "La suppression a échoué. Réessayez." };
  }
  try {
    await removeAccountFiles(admin, input.targetId);
  } catch (error) {
    console.error("account deletion: files", error);
    return { ok: false, error: "La suppression a échoué. Réessayez." };
  }
  const removed = await admin.auth.admin.deleteUser(input.targetId);
  if (removed.error && removed.error.status !== 404) {
    console.error("account deletion: user", removed.error.message);
    return { ok: false, error: "La suppression a échoué. Réessayez." };
  }
  return { ok: true };
}

/**
 * Permanently removes the caller's own account, asked from the phone app's account page. `userId` must come
 * from the verified session, never from the request. Administrator accounts are refused by the database.
 */
export async function deleteOwnAccount(input: {
  userId: string;
  getAdmin: () => Promise<Client>;
}): Promise<AccountDeletionResult> {
  const admin = await input.getAdmin();
  const cleared = await admin.rpc("admin_delete_account_data", { _user_id: input.userId });
  if (cleared.error) {
    if (cleared.error.code === "42501") {
      return { ok: false, error: "Un compte administrateur ne peut pas être supprimé." };
    }
    console.error("own account deletion: data", cleared.error.message);
    return { ok: false, error: "La suppression a échoué. Réessayez." };
  }
  try {
    await removeAccountFiles(admin, input.userId);
  } catch (error) {
    console.error("own account deletion: files", error);
    return { ok: false, error: "La suppression a échoué. Réessayez." };
  }
  const removed = await admin.auth.admin.deleteUser(input.userId);
  if (removed.error && removed.error.status !== 404) {
    console.error("own account deletion: user", removed.error.message);
    return { ok: false, error: "La suppression a échoué. Réessayez." };
  }
  return { ok: true };
}
