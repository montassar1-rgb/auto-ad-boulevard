import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { AdKindInput, FormValues } from "@/lib/api-schemas/mobile";
import { firstError, profileFormSchema } from "@/lib/listings";
import { profileTypes } from "@/lib/mobile-publish";

export const Route = createFileRoute("/api/public/seller-profile")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createSellerProfile",
        /** `kind` is the ad the member wants to write: it decides which account types are offered. */
        input: z.object({ kind: AdKindInput, values: FormValues }),
        output: z.object({ saved: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const parsed = profileFormSchema.safeParse(input.values);
          if (!parsed.success) throw apiError(400, firstError(parsed.error));
          if (!profileTypes(input.kind).some((type) => type.value === parsed.data.account_type)) throw apiError(400, "Choisissez le type de compte");
          // The profile is the caller's own; a second one for the same member is refused by the database.
          const { error } = await supabase.from("profiles").insert({
            id: userId,
            account_type: parsed.data.account_type,
            display_name: parsed.data.display_name,
            phone: parsed.data.phone,
            city: parsed.data.city,
            country: null,
          });
          if (error?.code === "23505") throw apiError(409, "Votre profil existe déjà.");
          if (error) throw error;
          return { saved: true };
        },
      }),
    ),
  },
});
