import { describe, expect, it, vi } from "vitest";
import { alertRecipients, sendSearchAlertEmails } from "./search-alert-emails.server";
import { alertEmailNotice } from "./search-alert-emails-client";

type Input = Parameters<typeof sendSearchAlertEmails>[0];
const listingId = "00000000-0000-4000-8000-0000000000aa";

function chain(result: unknown) {
  const q: Record<string, unknown> = {};
  for (const m of ["select", "eq", "gte", "order"]) q[m] = () => q;
  q["maybeSingle"] = async () => result;
  q["limit"] = async () => result;
  return q;
}

function setup(
  options: { isAdmin?: boolean; listing?: Record<string, unknown>; send?: Input["send"] } = {},
) {
  const listing = {
    id: listingId,
    ref: 1042,
    title: "Peugeot 208",
    price: 54500,
    currency: "TND",
    city: "Tunis",
    status: "active",
    seller_type: "particulier",
    ...options.listing,
  };
  const alerts = [
    { id: "a1", saved_searches: { user_id: "u1", name: "208 à Tunis" } },
    { id: "a2", saved_searches: { user_id: "u1", name: "Citadines" } },
    { id: "a3", saved_searches: { user_id: "u2", name: "Peugeot" } },
  ];
  const admin = {
    from: (table: string) =>
      chain(table === "listings" ? { data: listing, error: null } : { data: alerts, error: null }),
    auth: {
      admin: {
        getUserById: async (id: string) => ({
          data: { user: { email: `${id}@example.com`, email_confirmed_at: "2026-01-01" } },
        }),
      },
    },
  } as unknown as Awaited<ReturnType<Input["getAdmin"]>>;
  const getAdmin = vi.fn(async () => admin);
  const send = vi.fn(options.send ?? (async () => ({ sent: true })));
  const caller = {
    rpc: async () => ({ data: options.isAdmin ?? true, error: null }),
  } as unknown as Input["caller"];
  return {
    getAdmin,
    send,
    run: () => sendSearchAlertEmails({ caller, callerId: "admin", listingId, getAdmin, send }),
  };
}

describe("e-mails d’alerte de recherche", () => {
  it("n’envoie qu’un e-mail par membre", () => {
    expect(
      alertRecipients([
        { userId: "u1", searchName: "A" },
        { userId: "u1", searchName: "B" },
        { userId: "u2", searchName: "C" },
      ]),
    ).toEqual([
      { userId: "u1", searchName: "A" },
      { userId: "u2", searchName: "C" },
    ]);
  });

  it("prévient chaque membre concerné une seule fois avec le lien de l’annonce", async () => {
    const t = setup();
    expect(await t.run()).toEqual({ ok: true, sent: 2, waiting: false });
    expect(t.send).toHaveBeenCalledTimes(2);
    expect(t.send).toHaveBeenCalledWith(
      "u1@example.com",
      {
        searchName: "208 à Tunis",
        title: "Peugeot 208",
        price: expect.stringMatching(/^54\s500\sDT$/),
        city: "Tunis",
        url: "https://sayara.tn/annonces/peugeot-208-1042",
      },
      `search-alert-${listingId}-u1`,
    );
  });

  it("refuse un membre non administrateur sans rien lire ni envoyer", async () => {
    const t = setup({ isAdmin: false });
    expect(await t.run()).toEqual({ ok: false, error: "Action réservée à l’administrateur." });
    expect(t.getAdmin).not.toHaveBeenCalled();
    expect(t.send).not.toHaveBeenCalled();
  });

  it.each([{ status: "pending" }, { seller_type: "export" }])(
    "n’envoie rien pour une annonce %o",
    async (listing) => {
      const t = setup({ listing });
      expect(await t.run()).toEqual({ ok: true, sent: 0, waiting: false });
      expect(t.send).not.toHaveBeenCalled();
    },
  );

  it("s’arrête tant que le domaine d’envoi n’est pas vérifié", async () => {
    const t = setup({
      send: async () => {
        throw Object.assign(new Error("x"), { code: "domain_not_verified" });
      },
    });
    expect(await t.run()).toEqual({ ok: true, sent: 0, waiting: true });
    expect(t.send).toHaveBeenCalledTimes(1);
  });

  it("n’annonce rien à l’administrateur quand aucun e-mail n’est parti", () => {
    expect(alertEmailNotice(0)).toBeNull();
    expect(alertEmailNotice(1)).toBe("1 membre prévenu par e-mail.");
    expect(alertEmailNotice(3)).toBe("3 membres prévenus par e-mail.");
  });
});
