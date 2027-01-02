import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { nextOffset, PAGE_SIZE, PageInput, searchTerm, ServiceCard } from "@/lib/api-schemas/mobile";
import { absoluteImage } from "@/lib/mobile-api.server";
import { categoryLabels, signedLogo } from "@/lib/mobile-services.server";

export const Route = createFileRoute("/api/public/services")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listServices",
        public: true,
        input: PageInput.extend({ category: z.string().max(80).optional(), city: z.string().trim().max(60).optional(), delegation: z.string().trim().max(100).optional() }),
        output: z.object({
          services: z.array(ServiceCard),
          categories: z.array(z.object({ value: z.string(), label: z.string() })),
          nextOffset: z.number().nullable(),
        }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const term = searchTerm(input.q);
          const labels = await categoryLabels(supabase);
          let query = supabase
            .from("service_listings")
            .select("id,title,category,provider_name,provider_type,provider_logo_path,city,delegation,images")
            .eq("status", "active");
          if (input.category) query = query.eq("category", input.category);
          if (input.city) query = query.eq("city", input.city);
          if (input.delegation) query = query.eq("delegation", input.delegation);
          if (term) query = query.ilike("title", `%${term}%`);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          const services = await Promise.all(
            data.map(async (row) => ({
              id: row.id,
              title: row.title,
              categoryLabel: labels.get(row.category) ?? row.category,
              providerName: row.provider_name,
              professional: row.provider_type === "professionnel",
              logo: await signedLogo(supabase, row.provider_logo_path),
              city: row.city,
              delegation: row.delegation,
              image: absoluteImage(row.images[0]),
            })),
          );
          return {
            services,
            categories: [...labels].map(([value, label]) => ({ value, label })),
            nextOffset: nextOffset(offset, data.length),
          };
        },
      }),
    ),
  },
});
