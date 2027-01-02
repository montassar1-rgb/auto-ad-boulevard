import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ServiceDetail } from "@/lib/api-schemas/mobile";
import { absoluteImage, absoluteImages } from "@/lib/mobile-api.server";
import { categoryLabels, signedLogo } from "@/lib/mobile-services.server";
import { groupOpeningHours, parseOpeningHours } from "@/lib/opening-hours";

export const Route = createFileRoute("/api/public/services/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getService",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: ServiceDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("service_listings")
            .select(
              "id,title,category,provider_name,provider_type,provider_logo_path,provider_hours,city,delegation,images,description,address,phone",
            )
            .eq("id", input.id)
            .eq("status", "active")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Service introuvable");
          const labels = await categoryLabels(supabase);
          return {
            id: data.id,
            title: data.title,
            categoryLabel: labels.get(data.category) ?? data.category,
            providerName: data.provider_name,
            professional: data.provider_type === "professionnel",
            logo: await signedLogo(supabase, data.provider_logo_path),
            city: data.city,
            delegation: data.delegation,
            image: absoluteImage(data.images[0]),
            images: absoluteImages(data.images),
            description: data.description,
            address: data.address,
            phone: data.phone,
            hours: groupOpeningHours(parseOpeningHours(data.provider_hours)).map((g) => ({
              label: g.label,
              time: g.time,
            })),
          };
        },
      }),
    ),
  },
});
