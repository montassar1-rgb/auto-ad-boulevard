import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/me")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: z.object({
          /** False until the member has filled in their profile on Sayara. */
          profileComplete: z.boolean(),
          displayName: z.string(),
          accountType: z.string(),
          city: z.string(),
        }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select("display_name,account_type,city")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          return {
            profileComplete: Boolean(data),
            displayName: data?.display_name ?? "",
            accountType: data?.account_type ?? "",
            city: data?.city ?? "",
          };
        },
      }),
    ),
  },
});
