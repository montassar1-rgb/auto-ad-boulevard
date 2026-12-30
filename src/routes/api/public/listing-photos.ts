import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { decodePhoto, MAX_UPLOAD_BYTES, photoExtension } from "@/lib/mobile-publish";
import { readPublisher, storePhoto } from "@/lib/mobile-publish.server";

export const Route = createFileRoute("/api/public/listing-photos")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "uploadListingPhoto",
        /** `data` is the photo in base64 (JPEG, PNG or WebP, under the 1 Mo of a request), already reduced by the phone. */
        input: z.object({ data: z.string().min(1).max(1_000_000) }),
        output: z.object({ url: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const bytes = decodePhoto(input.data);
          const ext = bytes ? photoExtension(bytes) : null;
          if (!bytes || !ext) throw apiError(400, "Format de photo non accepté (JPG, PNG ou WebP)");
          if (bytes.length > MAX_UPLOAD_BYTES) throw apiError(400, "Photo trop lourde (5 Mo au plus)");
          const { profile, who } = await readPublisher(supabase, userId);
          // Photos are for ads: only a member who can write one stores any.
          if (!profile || who.suspended) throw apiError(403, "Votre compte ne peut pas publier d’annonce.");
          return { url: await storePhoto(supabase, userId, bytes, ext) };
        },
      }),
    ),
  },
});
