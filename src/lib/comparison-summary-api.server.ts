import { z } from "zod";
import { allowedOrigins, authenticate } from "./account-deletion-api.server";
import { comparisonInputSchema, type ComparisonSummaryResult } from "./electric-comparison";

const inputSchema = comparisonInputSchema.extend({ kind: z.enum(["electric", "thermal"]) }).strict();
type Kind = z.infer<typeof inputSchema>["kind"];

async function summarize(kind: Kind, versionIds: string[]): Promise<ComparisonSummaryResult> {
  if (kind === "electric") {
    const { summarizeSelectedElectricVersions } = await import("./electric-comparison.server");
    return summarizeSelectedElectricVersions(versionIds);
  }
  const { summarizeSelectedThermalVersions } = await import("./thermal-comparison.server");
  return summarizeSelectedThermalVersions(versionIds);
}

/**
 * Cross-origin transport for the Sayara site hosted outside Cloud, which holds no AI credentials.
 * Sign-in is required as on the server function: each call spends paid AI credits.
 */
export async function handleComparisonSummaryRequest(
  request: Request,
  deps: {
    authenticate: (token: string) => Promise<unknown | null>;
    summarize: (kind: Kind, versionIds: string[]) => Promise<ComparisonSummaryResult>;
  } = { authenticate, summarize },
) {
  const origin = request.headers.get("Origin");
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  const refuse = (status: number, error: string) =>
    Response.json({ summary: null, error }, { status, headers });
  if (origin && !allowedOrigins.has(origin)) return refuse(403, "Origine non autorisée.");
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return new Response(null, { status: 405, headers });
  const token = /^Bearer (\S+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!token) return refuse(401, "Veuillez vous reconnecter.");
  try {
    if (!(await deps.authenticate(token))) return refuse(401, "Veuillez vous reconnecter.");
    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return refuse(400, "Demande invalide.");
    return Response.json(await deps.summarize(parsed.data.kind, parsed.data.versionIds), { headers });
  } catch {
    // No provider errors or credentials leave the Cloud service.
    return refuse(503, "Le résumé IA est momentanément indisponible. Le tableau reste consultable.");
  }
}
