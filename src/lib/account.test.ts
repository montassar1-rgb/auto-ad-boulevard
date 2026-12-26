import { describe, expect, it } from "vitest";
import {
  accountDetailsSchema,
  adminAccountUpdateArgs,
  emailChangeSchema,
  passwordChangeSchema,
} from "./account";

describe("modification du compte", () => {
  it("accepte le nom, le téléphone et la ville, sans changer le type de compte", () => {
    const parsed = accountDetailsSchema.parse({
      display_name: " Sami Ben Ali ",
      phone: "+216 20 000 000",
      city: "Tunis",
      account_type: "garage",
    });
    expect(parsed).toEqual({
      display_name: "Sami Ben Ali",
      phone: "+216 20 000 000",
      city: "Tunis",
    });
  });

  it("refuse un téléphone invalide", () => {
    expect(
      accountDetailsSchema.safeParse({ display_name: "Sami", phone: "abc", city: "Tunis" }).success,
    ).toBe(false);
  });

  it("refuse une adresse e-mail invalide", () => {
    expect(emailChangeSchema.safeParse({ email: "sami@" }).success).toBe(false);
    expect(emailChangeSchema.parse({ email: " Sami@Exemple.tn " }).email).toBe("sami@exemple.tn");
  });

  it("exige 8 caractères, la confirmation et un mot de passe différent de l'actuel", () => {
    const ok = { current: "ancien-secret", password: "nouveau-secret", confirm: "nouveau-secret" };
    expect(passwordChangeSchema.safeParse(ok).success).toBe(true);
    expect(
      passwordChangeSchema.safeParse({ ...ok, password: "court", confirm: "court" }).success,
    ).toBe(false);
    expect(passwordChangeSchema.safeParse({ ...ok, confirm: "autre-secret" }).success).toBe(false);
    expect(
      passwordChangeSchema.safeParse({ ...ok, password: "ancien-secret", confirm: "ancien-secret" })
        .success,
    ).toBe(false);
    expect(passwordChangeSchema.safeParse({ ...ok, current: "" }).success).toBe(false);
  });
});

describe("modification d'un compte par l'administrateur", () => {
  const details = { display_name: "Garage Atlas", phone: "+216 20 000 000", city: "Sfax" };

  it("ne transmet ni type ni pays pour un compte export, qui les conserve", () => {
    expect(adminAccountUpdateArgs("id-1", details)).toEqual({
      _user_id: "id-1",
      _display_name: "Garage Atlas",
      _phone: "+216 20 000 000",
      _city: "Sfax",
    });
  });

  it("transmet le type choisi, sans pays pour un compte local", () => {
    expect(adminAccountUpdateArgs("id-1", { ...details, account_type: "garage", country: null })).toEqual({
      _user_id: "id-1",
      _display_name: "Garage Atlas",
      _phone: "+216 20 000 000",
      _city: "Sfax",
      _account_type: "garage",
    });
  });
});
