import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { NewCarDetail } from "@/lib/api-schemas/mobile";
import { absoluteImage, absoluteImages } from "@/lib/mobile-api.server";

export const Route = createFileRoute("/api/public/new-cars/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getNewCar",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: NewCarDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("new_cars")
            .select(
              "id,brand,model,price_from,fuel,body_type,image_url,gallery_images,description,engine,gearbox,power_hp,dealer_name",
            )
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Voiture introuvable");
          const versions = await supabase
            .from("new_car_versions")
            .select("id,name,price")
            .eq("car_id", input.id)
            .order("price")
            .order("id")
            .limit(50);
          if (versions.error) throw versions.error;
          return {
            id: data.id,
            brand: data.brand,
            model: data.model,
            priceFrom: data.price_from,
            fuel: data.fuel,
            bodyType: data.body_type,
            image: absoluteImage(data.image_url),
            images: absoluteImages([data.image_url, ...data.gallery_images]),
            description: data.description,
            engine: data.engine,
            gearbox: data.gearbox,
            powerHp: data.power_hp,
            dealerName: data.dealer_name,
            versions: versions.data,
          };
        },
      }),
    ),
  },
});
