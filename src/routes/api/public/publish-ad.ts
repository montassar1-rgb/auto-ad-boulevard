import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { AdKindInput, FormValues } from "@/lib/api-schemas/mobile";
import { firstError, listingFormSchema, MAX_PHOTOS } from "@/lib/listings";
import { publishBlock } from "@/lib/mobile-publish";
import { dropPhotos, ownPhotoPaths, readPublisher } from "@/lib/mobile-publish.server";
import { partFormSchema } from "@/lib/parts";
import { serviceFormSchema } from "@/lib/services";

export const Route = createFileRoute("/api/public/publish-ad")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "publishAd",
        /** `values` are the fields of `getPublishForm`; `images` the links returned by `uploadListingPhoto`. */
        input: z.object({ kind: AdKindInput, values: FormValues, images: z.array(z.string().max(2000)).max(MAX_PHOTOS) }),
        /** `status` is `pending` until the administrator validates the ad. */
        output: z.object({ status: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const { kind, values, images } = input;
          // Only photos the caller stored themselves go on their ad; the database checks it again.
          const paths = ownPhotoPaths(userId, images);
          if (!paths) throw apiError(400, "Une photo n’a pas été envoyée correctement. Retirez-la et réessayez.");
          // A 422 names a field to correct and keeps the photos for the next try; every other refusal withdraws them.
          const fail = async (status: number, message: string) => {
            await dropPhotos(supabase, paths);
            return apiError(status, message);
          };

          const { profile, who } = await readPublisher(supabase, userId);
          if (!profile) throw await fail(403, "Complétez d’abord votre profil.");
          const block = publishBlock(kind, who);
          if (block) throw await fail(403, block.message);

          let saved: { data: { status: string } | null; error: unknown };
          if (kind === "voiture") {
            const parsed = listingFormSchema.safeParse(values);
            if (!parsed.success) throw apiError(422, firstError(parsed.error));
            saved = await supabase
              .from("listings")
              // The database replaces the seller type and name with those of the profile, and sets the status.
              .insert({ ...parsed.data, images, user_id: userId, seller_type: profile.account_type, seller_name: profile.display_name })
              .select("status")
              .maybeSingle();
          } else if (kind === "piece") {
            const parsed = partFormSchema.safeParse(values);
            if (!parsed.success) throw apiError(422, firstError(parsed.error));
            const sub = await supabase.from("part_categories").select("parent").eq("value", parsed.data.subcategory).maybeSingle();
            if (sub.error) throw sub.error;
            if (sub.data?.parent !== parsed.data.category) throw apiError(422, "Choisissez une sous-catégorie de la catégorie sélectionnée.");
            saved = await supabase.from("part_listings").insert({ ...parsed.data, images, user_id: userId }).select("status").maybeSingle();
          } else {
            const parsed = serviceFormSchema.safeParse(values);
            if (!parsed.success) throw apiError(422, firstError(parsed.error));
            const category = await supabase.from("service_categories").select("value").eq("value", parsed.data.category).maybeSingle();
            if (category.error) throw category.error;
            if (!category.data) throw apiError(422, "Cette catégorie n’existe plus. Choisissez-en une autre.");
            saved = await supabase.from("service_listings").insert({ ...parsed.data, images, user_id: userId }).select("status").maybeSingle();
          }
          if (saved.error || !saved.data) {
            if (saved.error) console.warn("[api] publishAd: insert refused", saved.error);
            // The photos belong to no ad: they are withdrawn straight away.
            throw await fail(400, "L’annonce n’a pas pu être enregistrée. Vérifiez les informations et réessayez.");
          }
          return { status: saved.data.status };
        },
      }),
    ),
  },
});
