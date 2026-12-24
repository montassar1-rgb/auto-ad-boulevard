import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

function storeUrl(host: string, validPath: (url: URL) => boolean) {
  return z
    .string()
    .trim()
    .max(2000)
    .refine((value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return (
          url.protocol === "https:" &&
          url.hostname === host &&
          !url.username &&
          !url.password &&
          !url.port &&
          validPath(url)
        );
      } catch {
        return false;
      }
    }, "Enter a valid HTTPS URL for the app in the corresponding store.");
}

export const mobileAppLinksSchema = z.object({
  android_url: storeUrl(
    "play.google.com",
    (url) => url.pathname === "/store/apps/details" && Boolean(url.searchParams.get("id")),
  ),
  ios_url: storeUrl("apps.apple.com", (url) => /\/id\d+$/.test(url.pathname)),
});

export const mobileAppLinksQueryOptions = queryOptions({
  queryKey: ["mobile-app-links"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("mobile_app_links")
      .select("android_url,ios_url")
      .eq("id", true)
      .single();
    if (error) throw new Error("App links could not be loaded.");
    return data;
  },
});
