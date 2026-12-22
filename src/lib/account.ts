import { z } from "zod";
import { profileFieldsSchema } from "./listings";

/** What a seller may change about themselves; the account type stays as chosen at sign-up. */
export const accountDetailsSchema = profileFieldsSchema.omit({ account_type: true, country: true });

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
