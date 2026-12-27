import { z } from "zod";

// Immutable Cloud deployment address: the Hostinger host holds no sending credentials.
const endpoint =
  "https://project--df6324a8-a1dd-4d7a-ac42-06fcd7cd6812.lovable.app/api/public/admin-search-alert-emails";
const resultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), sent: z.number(), waiting: z.boolean() }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);

export async function requestCloudSearchAlerts(listingId: string, token: string, fetcher = fetch) {
  const response = await fetcher(endpoint, {
    method: "POST",
    credentials: "omit",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ listingId }),
  });
  return resultSchema.parse(await response.json());
}

/** What the administrator is told once a validated listing's alert e-mails were attempted. */
export function alertEmailNotice(sent: number): string | null {
  if (sent <= 0) return null;
  return sent === 1 ? "1 membre prévenu par e-mail." : `${sent} membres prévenus par e-mail.`;
}
