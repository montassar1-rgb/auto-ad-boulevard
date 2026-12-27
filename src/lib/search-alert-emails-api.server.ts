import { z } from "zod";
import { allowedOrigins, authenticate } from "./account-deletion-api.server";
import { sendAlertTemplate, sendSearchAlertEmails } from "./search-alert-emails.server";

const inputSchema = z.object({ listingId: z.string().uuid() }).strict();
type Input = Parameters<typeof sendSearchAlertEmails>[0];

/** Cross-origin transport for the Sayara site hosted outside Cloud; the shared helper enforces the administrator rule. */
export async function handleSearchAlertRequest(
  request: Request,
  deps: {
    authenticate: (token: string) => Promise<{ caller: Input["caller"]; callerId: string } | null>;
    getAdmin: Input["getAdmin"];
    send: Input["send"];
  } = {
    authenticate,
    getAdmin: async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin,
    send: sendAlertTemplate,
  },
) {
  const origin = request.headers.get("Origin");
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  const refuse = (status: number, error: string) =>
    Response.json({ ok: false, error }, { status, headers });
  if (origin && !allowedOrigins.has(origin)) return refuse(403, "Origine non autorisée.");
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return new Response(null, { status: 405, headers });
  const token = /^Bearer (\S+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!token) return refuse(401, "Veuillez vous reconnecter.");
  try {
    const identity = await deps.authenticate(token);
    if (!identity) return refuse(401, "Veuillez vous reconnecter.");
    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return refuse(400, "Demande invalide.");
    const result = await sendSearchAlertEmails({
      ...identity,
      listingId: parsed.data.listingId,
      getAdmin: deps.getAdmin,
      send: deps.send,
    });
    return Response.json(result, { status: result.ok ? 200 : 403, headers });
  } catch {
    // No provider errors or credentials leave the Cloud service.
    return refuse(503, "L’envoi des e-mails est indisponible.");
  }
}
