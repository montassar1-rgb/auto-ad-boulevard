import { z } from "zod";
import { profileFieldsSchema } from "./listings";

/** What a seller may change about themselves; the account type stays as chosen at sign-up. */
export const accountDetailsSchema = profileFieldsSchema.omit({ account_type: true, country: true });

/**
 * Arguments of the administrator's account edit. An export account keeps its type and country:
 * without an account type, neither is sent and the database leaves both untouched.
 */
export function adminAccountUpdateArgs(
  id: string,
  values: {
    display_name: string;
    phone: string;
    city: string;
    account_type?: string;
    country?: string | null;
  },
) {
  return {
    _user_id: id,
    _display_name: values.display_name,
    _phone: values.phone,
    _city: values.city,
    ...(values.account_type
      ? { _account_type: values.account_type, ...(values.country ? { _country: values.country } : {}) }
      : {}),
  };
}

export const emailChangeSchema = z.object({
  email: z.string().trim().toLowerCase().max(255, "Adresse e-mail trop longue").email({
    message: "Adresse e-mail invalide",
  }),
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Indiquez votre mot de passe actuel"),
    password: z
      .string()
      .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères")
      .max(72, "Le nouveau mot de passe est trop long"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, "Les deux mots de passe ne correspondent pas")
  .refine(
    (d) => d.password !== d.current,
    "Le nouveau mot de passe doit être différent de l'actuel",
  );
