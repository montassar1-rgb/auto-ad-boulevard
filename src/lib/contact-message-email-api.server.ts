import { z } from "zod";
import { allowedOrigins } from "./account-deletion-api.server";
import { notifySavedContactMessage } from "./contact-message-email.server";

const inputSchema = z.object({ id: z.string().uuid() }).strict();

/**
 * Cross-origin transport for the Sayara site hosted outside Cloud, which holds no sending credentials.
 * No sign-in: the contact form is public. The answer never says whether a message exists.
 */
export async function handleContactEmailRequest(
  request: Request,
  notify: (id: string) => Promise<void> = notifySavedContactMessage,
) {
  const origin = request.headers.get("Origin");
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  if (origin && !allowedOrigins.has(origin)) {
    return Response.json({ ok: false }, { status: 403, headers });
  }
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return new Response(null, { status: 405, headers });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false }, { status: 400, headers });
  await notify(parsed.data.id);
  return Response.json({ ok: true }, { headers });
}
