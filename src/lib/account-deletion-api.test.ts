import { describe, expect, it, vi } from "vitest";
import { handleAccountDeletionRequest } from "./account-deletion-api.server";
import { requestCloudAccountDeletion, usesExternalAccountDeletion } from "./account-deletion-client";

const targetId = "00000000-0000-4000-8000-000000000002";
const callerId = "00000000-0000-4000-8000-000000000001";
type Deps = NonNullable<Parameters<typeof handleAccountDeletionRequest>[1]>;

function dependencies(isAdmin = true, targetAdmin = false): Deps {
  const caller = {
    rpc: vi.fn(async () => ({ data: isAdmin, error: null })),
  } as unknown as Awaited<ReturnType<Deps["authenticate"]>> & {};
  const admin = {
    rpc: vi.fn(async () => ({ error: targetAdmin ? { code: "42501" } : null })),
    storage: { from: vi.fn(() => ({ list: vi.fn(async () => ({ data: [], error: null })) })) },
    auth: { admin: { deleteUser: vi.fn(async () => ({ error: null })) } },
  } as unknown as Awaited<ReturnType<Deps["getAdmin"]>>;
  return {
    authenticate: vi.fn(async () => ({ caller: caller as unknown as typeof admin, callerId })),
    getAdmin: vi.fn(async () => admin),
  };
}

function request(options: { origin?: string; token?: string; body?: unknown; method?: string } = {}) {
  const headers = new Headers({ Origin: options.origin ?? "https://sayara.tn" });
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  const method = options.method ?? "POST";
  return new Request("https://cloud.example/api/public/admin-delete-account", {
    method, headers,
    ...(method === "POST" ? { body: JSON.stringify(options.body ?? { userId: targetId }) } : {}),
  });
}

describe("suppression depuis Sayara hébergé à l’extérieur", () => {
  it.each(["https://sayara.tn", "https://www.sayara.tn"])("autorise le contrôle préalable de %s", async (origin) => {
    const deps = dependencies();
    const response = await handleAccountDeletionRequest(request({ origin, method: "OPTIONS" }), deps);
    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
    expect(deps.authenticate).not.toHaveBeenCalled();
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("refuse une origine étrangère sans utiliser le compte privilégié", async () => {
    const deps = dependencies();
    const response = await handleAccountDeletionRequest(request({ origin: "https://sayara.tn.evil.example", token: "test" }), deps);
    expect(response.status).toBe(403);
    expect(response.headers.has("Access-Control-Allow-Origin")).toBe(false);
    expect(deps.authenticate).not.toHaveBeenCalled();
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("refuse un appel sans connexion", async () => {
    const deps = dependencies();
    const response = await handleAccountDeletionRequest(request(), deps);
    expect(response.status).toBe(401);
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("refuse une connexion invalide", async () => {
    const deps = dependencies();
    deps.authenticate = vi.fn(async () => null);
    const response = await handleAccountDeletionRequest(request({ token: "invalid" }), deps);
    expect(response.status).toBe(401);
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("refuse un membre non administrateur", async () => {
    const deps = dependencies(false);
    const response = await handleAccountDeletionRequest(request({ token: "test" }), deps);
    expect(response.status).toBe(403);
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("refuse son propre compte", async () => {
    const deps = dependencies();
    const response = await handleAccountDeletionRequest(request({ token: "test", body: { userId: callerId } }), deps);
    expect(response.status).toBe(403);
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("refuse un compte administrateur même suspendu", async () => {
    const deps = dependencies(true, true);
    const response = await handleAccountDeletionRequest(request({ token: "test" }), deps);
    expect(response.status).toBe(403);
    const admin = await deps.getAdmin();
    expect(admin.storage.from).not.toHaveBeenCalled();
    expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
  });

  it("refuse un identifiant invalide ou un appel qui invente le demandeur", async () => {
    const deps = dependencies();
    for (const body of [{ userId: "invalid" }, { userId: targetId, callerId }]) {
      const response = await handleAccountDeletionRequest(request({ token: "test", body }), deps);
      expect(response.status).toBe(400);
    }
    expect(deps.getAdmin).not.toHaveBeenCalled();
  });

  it("transmet la session au service Cloud et supprime après vérification", async () => {
    const deps = dependencies();
    const fetcher = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      expect(String(url)).toBe("https://project--df6324a8-a1dd-4d7a-ac42-06fcd7cd6812.lovable.app/api/public/admin-delete-account");
      expect(init?.credentials).toBe("omit");
      const headers = new Headers(init?.headers);
      expect(headers.get("Authorization")).toBe("Bearer test-session");
      headers.set("Origin", "https://sayara.tn");
      return handleAccountDeletionRequest(new Request(url, { ...init, headers }), deps);
    });
    expect(await requestCloudAccountDeletion(targetId, "test-session", fetcher)).toEqual({ ok: true });
    expect(deps.authenticate).toHaveBeenCalledWith("test-session");
    const admin = await deps.getAdmin();
    expect(admin.auth.admin.deleteUser).toHaveBeenCalledWith(targetId);
  });

  it("ne confond pas un service non publié avec une suppression réussie", async () => {
    const fetcher = vi.fn(async () => new Response("<html>Page indisponible</html>", { status: 404 }));
    await expect(requestCloudAccountDeletion(targetId, "test", fetcher)).rejects.toThrow("Lovable Cloud");
  });

  it("n’utilise le chemin externe que sur les deux adresses Sayara", () => {
    expect(usesExternalAccountDeletion("https://sayara.tn")).toBe(true);
    expect(usesExternalAccountDeletion("https://www.sayara.tn")).toBe(true);
    expect(usesExternalAccountDeletion("http://localhost:8080")).toBe(false);
    expect(usesExternalAccountDeletion("https://auto-ad-boulevard.lovable.app")).toBe(false);
  });
});