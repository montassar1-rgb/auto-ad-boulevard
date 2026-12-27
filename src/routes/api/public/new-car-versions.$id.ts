import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { NewCarVersionSheet } from "@/lib/api-schemas/mobile";
import { filledEquipmentGroups, filledSpecSections } from "@/lib/catalog";
import { absoluteImages } from "@/lib/mobile-api.server";

export const Route = createFileRoute("/api/public/new-car-versions/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getNewCarVersion",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: NewCarVersionSheet,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("new_car_versions")
            .select("id,car_id,name,price,image_url,gallery_images,specs,equipment")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Version introuvable");
          const car = await supabase
            .from("new_cars")
            .select("brand,model,fuel,dealer_name,image_url")
            .eq("id", data.car_id)
            .maybeSingle();
          if (car.error) throw car.error;
          if (!car.data) throw apiError(404, "Version introuvable");
          const own = [data.image_url, ...data.gallery_images].filter(Boolean);
          return {
            id: data.id,
            carId: data.car_id,
            brand: car.data.brand,
            model: car.data.model,
            name: data.name,
            price: data.price,
            dealerName: car.data.dealer_name,
            // A version without photos of its own shows its model's cover.
            images: absoluteImages(own.length > 0 ? own : [car.data.image_url]),
            sections: filledSpecSections(data.specs, car.data.fuel).map((section) => ({
              title: section.title,
              rows: section.rows.map((row) => ({ label: row.label, value: row.value })),
            })),
            equipment: filledEquipmentGroups(data.equipment).map((group) => ({ label: group.label, items: group.items })),
          };
        },
      }),
    ),
  },
});
