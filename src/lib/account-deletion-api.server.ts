import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { deleteAccountAsAdmin } from "./account-deletion.server";

export const allowedOrigins = new Set(["https://sayara.tn", "https://www.sayara.tn"]);
const inputSchema = z.object({ userId: z.string().uuid() }).strict();
type Caller = Parameters<typeof deleteAccountAsAdmin>[0]["caller"];

export async function authenticate(token: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Cloud configuration unavailable");
  const caller = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data, error } = await caller.auth.getUser(token);
  return error || !data.user ? null : { caller, callerId: data.user.id };
}

/** Cross-origin transport only; the shared deletion helper enforces all administrator rules. */
export async function handleAccountDeletionRequest(
  request: Request,
  deps: {
    authenticate: (token: string) => Promise<{ caller: Caller; callerId: string } | null>;
    getAdmin: () => Promise<Caller>;
  } = {
    authenticate,
    getAdmin: async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin,
  },
) {
  const origin = request.headers.get("Origin");
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  if (origin && !allowedOrigins.has(origin)) {
    return Response.json({ ok: false, error: "Origine non autorisée." }, { status: 403, headers });
  }
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return new Response(null, { status: 405, headers });
  const token = /^Bearer (\S+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!token) {
    return Response.json({ ok: false, error: "Veuillez vous reconnecter." }, { status: 401, headers });
  }
  try {
    const identity = await deps.authenticate(token);
    if (!identity) {
      return Response.json({ ok: false, error: "Veuillez vous reconnecter." }, { status: 401, headers });
    }
    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json({ ok: false, error: "Demande invalide." }, { status: 400, headers });
    }
    const result = await deleteAccountAsAdmin({
      ...identity, targetId: parsed.data.userId, getAdmin: deps.getAdmin,
    });
    return Response.json(result, { status: result.ok ? 200 : 403, headers });
  } catch {
    // No provider errors or credentials leave the Cloud service.
    return Response.json(
      { ok: false, error: "Le service de suppression est indisponible. Réessayez." },
      { status: 503, headers },
    );
  }
}