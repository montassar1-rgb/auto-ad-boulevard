import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { formatPrice } from "@/lib/listings";
import { SITE_URL, slugParam } from "@/lib/seo";

type Client = SupabaseClient<Database>;

export type AlertEmailResult =
  { ok: true; sent: number; waiting: boolean } | { ok: false; error: string };

/** Alerts older than this were raised by an earlier validation and are never e-mailed again. */
const FRESH_MS = 60 * 60 * 1000;
const MAX_RECIPIENTS = 300;

type AlertRow = { userId: string; searchName: string };
export type AlertEmail = {
  searchName: string;
  title: string;
  price: string;
  city: string;
  url: string;
};
type Send = (to: string, data: AlertEmail, key: string) => Promise<unknown>;

/** One e-mail per member, even when several of their saved searches match the same listing. */
export function alertRecipients(rows: AlertRow[]): AlertRow[] {
  const seen = new Map<string, AlertRow>();
  for (const row of rows) if (!seen.has(row.userId)) seen.set(row.userId, row);
  return [...seen.values()].slice(0, MAX_RECIPIENTS);
}

function failure(error: unknown) {
  const e = error as { code?: unknown; status?: unknown } | null;
  return { code: typeof e?.code === "string" ? e.code : "", status: e?.status };
}

/**
 * E-mails the members whose saved search matched a listing the administrator has just put online.
 * The privileged client is created only once the caller is confirmed as an administrator, and the
 * recipients come from the alert rows the database wrote, never from the request.
 */
export async function sendSearchAlertEmails(input: {
  caller: Client;
  callerId: string;
  listingId: string;
  getAdmin: () => Promise<Client>;
  send: Send;
  now?: number;
}): Promise<AlertEmailResult> {
  const role = await input.caller.rpc("has_role", { _user_id: input.callerId, _role: "admin" });
  if (role.error || role.data !== true) {
    return { ok: false, error: "Action réservée à l’administrateur." };
  }
  const admin = await input.getAdmin();
  const listing = await admin
    .from("listings")
    .select("id,title,price,currency,city,status,seller_type")
    .eq("id", input.listingId)
    .maybeSingle();
  if (listing.error) throw new Error(listing.error.message);
  const ad = listing.data;
  if (!ad || ad.status !== "active" || ad.seller_type === "export") {
    return { ok: true, sent: 0, waiting: false };
  }
  const since = new Date((input.now ?? Date.now()) - FRESH_MS).toISOString();
  const alerts = await admin
    .from("search_alerts")
    .select("id,saved_searches!inner(user_id,name)")
    .eq("listing_id", ad.id)
    .gte("created_at", since)
    .order("id")
    .limit(1000);
  if (alerts.error) throw new Error(alerts.error.message);
  const recipients = alertRecipients(
    alerts.data.map((row) => ({
      userId: row.saved_searches.user_id,
      searchName: row.saved_searches.name,
    })),
  );
  const data = {
    title: ad.title,
    price: formatPrice(ad.price, ad.currency),
    city: ad.city,
    url: `${SITE_URL}/annonces/${slugParam(ad.title, ad.id)}`,
  };
  let sent = 0;
  for (const recipient of recipients) {
    const user = await admin.auth.admin.getUserById(recipient.userId);
    const email = user.data.user?.email;
    if (!email || !user.data.user?.email_confirmed_at) continue;
    try {
      await input.send(
        email,
        { ...data, searchName: recipient.searchName },
        `search-alert-${ad.id}-${recipient.userId}`,
      );
      sent += 1;
    } catch (error) {
      const { code, status } = failure(error);
      // The sender address is not verified yet, or e-mails are switched off: nothing can leave.
      if (code === "domain_not_verified" || code === "emails_disabled") {
        return { ok: true, sent, waiting: true };
      }
      console.error("search alert e-mail", code || "failed", status ?? "");
      // The hourly allowance is spent: the remaining members keep the alert in their account.
      if (status === 429) break;
    }
  }
  return { ok: true, sent, waiting: false };
}

export const sendAlertTemplate: Send = async (to, data, key) => {
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  return sendTemplateEmail("search-alert", to, { templateData: data, idempotencyKey: key });
};
