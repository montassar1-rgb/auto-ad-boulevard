import { z } from "zod";

// Immutable Cloud deployment address: never use the Hostinger host for privileged deletion.
const endpoint = "https://project--df6324a8-a1dd-4d7a-ac42-06fcd7cd6812.lovable.app/api/public/admin-delete-account";
const resultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);

export function usesExternalAccountDeletion(origin: string) {
  return origin === "https://sayara.tn" || origin === "https://www.sayara.tn";
}

export async function requestCloudAccountDeletion(userId: string, token: string, fetcher = fetch) {
  const failure = "La suppression a échoué. Vérifiez que le service Lovable Cloud est publié, puis réessayez.";
  let response: Response;
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      credentials: "omit",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
  } catch {
    throw new Error(failure);
  }
  const parsed = resultSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success || (!response.ok && parsed.data.ok)) throw new Error(failure);
  return parsed.data;
}