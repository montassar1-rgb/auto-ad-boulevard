import { describe, expect, it, vi } from "vitest";
import { deleteAccountAsAdmin, deleteOwnAccount } from "./account-deletion.server";

type Input = Parameters<typeof deleteAccountAsAdmin>[0];

function setup(options: { isAdmin: boolean; dataError?: { code: string; message: string } }) {
  const steps: string[] = [];
  const caller = {
    rpc: vi.fn(async () => ({ data: options.isAdmin, error: null })),
  } as unknown as Input["caller"];
  let listed = false;
  const admin = {
    rpc: vi.fn(async (name: string) => {
      steps.push(name);
      return { error: options.dataError ?? null };
    }),
    storage: {
      from: (bucket: string) => ({
        list: async () => {
          const data = listed ? [] : [{ name: "photo.webp" }];
          listed = !listed;
          return { data, error: null };
        },
        remove: async (paths: string[]) => {
          steps.push(`remove ${bucket} ${paths.join(",")}`);
          return { error: null };
        },
      }),
    },
    auth: {
      admin: {
        deleteUser: async (id: string) => {
          steps.push(`deleteUser ${id}`);
          return { error: null };
        },
      },
    },
  } as unknown as Input["caller"];
  const getAdmin = vi.fn(async () => admin);
  return { steps, caller, getAdmin };
}

describe("suppression d’un compte par l’administrateur", () => {
  it("refuse un membre qui n’est pas administrateur, sans rien supprimer", async () => {
    const { steps, caller, getAdmin } = setup({ isAdmin: false });
    const result = await deleteAccountAsAdmin({ caller, callerId: "a", targetId: "b", getAdmin });
    expect(result).toEqual({ ok: false, error: "Action réservée à l’administrateur." });
    expect(getAdmin).not.toHaveBeenCalled();
    expect(steps).toEqual([]);
  });

  it("refuse la suppression de son propre compte", async () => {
    const { steps, caller, getAdmin } = setup({ isAdmin: true });
    const result = await deleteAccountAsAdmin({ caller, callerId: "a", targetId: "a", getAdmin });
    expect(result.ok).toBe(false);
    expect(getAdmin).not.toHaveBeenCalled();
    expect(steps).toEqual([]);
  });

  it("refuse un compte administrateur et conserve ses fichiers et son accès", async () => {
    const { steps, caller, getAdmin } = setup({
      isAdmin: true,
      dataError: { code: "42501", message: "refusé" },
    });
    const result = await deleteAccountAsAdmin({ caller, callerId: "a", targetId: "b", getAdmin });
    expect(result).toEqual({
      ok: false,
      error: "Un compte administrateur ne peut pas être supprimé.",
    });
    expect(steps).toEqual(["admin_delete_account_data"]);
  });

  it("efface les données, les photos, le logo puis le compte", async () => {
    const { steps, caller, getAdmin } = setup({ isAdmin: true });
    const result = await deleteAccountAsAdmin({ caller, callerId: "a", targetId: "b", getAdmin });
    expect(result).toEqual({ ok: true });
    expect(steps).toEqual([
      "admin_delete_account_data",
      "remove listing-photos b/photo.webp",
      "remove professional-logos b/photo.webp",
      "deleteUser b",
    ]);
  });
});

describe("suppression de son propre compte depuis l’application", () => {
  it("supprime les données, les fichiers puis l’accès du membre connecté", async () => {
    const { steps, getAdmin } = setup({ isAdmin: false });
    const result = await deleteOwnAccount({ userId: "moi", getAdmin });
    expect(result).toEqual({ ok: true });
    expect(steps[0]).toBe("admin_delete_account_data");
    expect(steps.some((step) => step.startsWith("remove listing-photos moi/"))).toBe(true);
    expect(steps[steps.length - 1]).toBe("deleteUser moi");
  });

  it("refuse un compte administrateur et conserve ses fichiers et son accès", async () => {
    const { steps, getAdmin } = setup({ isAdmin: true, dataError: { code: "42501", message: "admin" } });
    const result = await deleteOwnAccount({ userId: "admin", getAdmin });
    expect(result.ok).toBe(false);
    expect(steps).toEqual(["admin_delete_account_data"]);
  });
});
