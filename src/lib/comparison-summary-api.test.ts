import { describe, expect, it, vi } from "vitest";
import { handleComparisonSummaryRequest } from "./comparison-summary-api.server";
import { requestCloudComparisonSummary } from "./comparison-summary-client";

const ids = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];
const deps = (signedIn = true) => ({
  authenticate: vi.fn(async () => (signedIn ? { callerId: "u" } : null)),
  summarize: vi.fn(async () => ({ summary: "Résumé", error: null }) as const),
});
function request(o: { origin?: string; token?: string | undefined; body?: unknown } = {}) {
  const headers = new Headers({ Origin: o.origin ?? "https://sayara.tn" });
  if (o.token) headers.set("Authorization", `Bearer ${o.token}`);
  return new Request("https://cloud.example/api/public/comparison-summary", {
    method: "POST", headers, body: JSON.stringify(o.body ?? { kind: "electric", versionIds: ids }),
  });
}

describe("résumé IA demandé depuis sayara.tn", () => {
  it("renvoie le résumé à un membre connecté", async () => {
    const d = deps();
    const response = await handleComparisonSummaryRequest(request({ token: "t" }), d);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ summary: "Résumé", error: null });
    expect(d.summarize).toHaveBeenCalledWith("electric", ids);
  });
  it("refuse un visiteur non connecté sans appeler l'IA", async () => {
    for (const [d, token] of [[deps(), undefined], [deps(false), "t"]] as const) {
      const response = await handleComparisonSummaryRequest(request({ token }), d);
      expect(response.status).toBe(401);
      expect(d.summarize).not.toHaveBeenCalled();
    }
  });
  it("refuse une autre origine et une sélection invalide", async () => {
    const d = deps();
    expect((await handleComparisonSummaryRequest(request({ origin: "https://autre.tn", token: "t" }), d)).status).toBe(403);
    expect((await handleComparisonSummaryRequest(request({ token: "t", body: { kind: "electric", versionIds: [ids[0]] } }), d)).status).toBe(400);
    expect((await handleComparisonSummaryRequest(request({ token: "t", body: { kind: "autre", versionIds: ids } }), d)).status).toBe(400);
    expect(d.summarize).not.toHaveBeenCalled();
  });
  it("le site envoie le jeton du membre et lit la réponse", async () => {
    const fetcher = vi.fn(async () => Response.json({ summary: null, error: "Veuillez vous reconnecter." }, { status: 401 }));
    const result = await requestCloudComparisonSummary("thermal", ids, "jeton", fetcher as unknown as typeof fetch);
    expect(result.error).toBe("Veuillez vous reconnecter.");
    const init = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer jeton");
  });
});
