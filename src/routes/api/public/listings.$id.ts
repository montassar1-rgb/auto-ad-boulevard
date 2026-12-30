import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ListingDetail } from "@/lib/api-schemas/mobile";
import { absoluteImage, absoluteImages, isActive } from "@/lib/mobile-api.server";

export const Route = createFileRoute("/api/public/listings/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getListing",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: ListingDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("listings")
            .select(
              "id,user_id,images,seller_type,title,price,currency,year,mileage,fuel,city,seller_name,featured_until,urgent_until,brand,model,condition,gearbox,color,body_type,delegation,fiscal_hp,origin_country,description,phone,created_at",
            )
            .eq("id", input.id)
            .eq("status", "active")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Annonce introuvable");
          return {
            id: data.id,
            title: data.title,
            price: data.price,
            currency: data.currency,
            year: data.year,
            mileage: data.mileage,
            fuel: data.fuel,
            city: data.city,
            sellerType: data.seller_type,
            sellerName: data.seller_name,
            image: absoluteImage(data.images[0]),
            urgent: isActive(data.urgent_until),
            featured: isActive(data.featured_until),
            images: absoluteImages(data.images),
            brand: data.brand,
            model: data.model,
            condition: data.condition,
            gearbox: data.gearbox,
            color: data.color,
            bodyType: data.body_type,
            delegation: data.delegation,
            fiscalHp: data.fiscal_hp,
            originCountry: data.origin_country,
            description: data.description,
            phone: data.phone,
            sellerId: data.user_id,
            createdAt: new Date(data.created_at).toISOString(),
          };
        },
      }),
    ),
  },
});
