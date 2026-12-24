import { z } from "zod";
import { profileFieldsSchema } from "./listings";

/** What a seller may change about themselves; the account type stays as chosen at sign-up. */
export const accountDetailsSchema = profileFieldsSchema.omit({ account_type: true, country: true });

export const emailChangeSchema = z.object({
  email: z.string().trim().toLowerCase().max(255, "Email address is too long").email({
    message: "Invalid email address",
  }),
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: z
      .string()
      .min(8, "The new password must contain at least 8 characters")
      .max(72, "The new password is too long"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, "The passwords do not match")
  .refine(
    (d) => d.password !== d.current,
    "The new password must differ from the current one",
  );
