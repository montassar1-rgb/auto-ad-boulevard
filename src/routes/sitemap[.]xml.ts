import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";

import { SITE_URL, slugParam } from "@/lib/seo";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const BASE_URL = SITE_URL;
const PAGE_SIZE = 1000;

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        // Public content only: a session-free client with the publishable key reads what any visitor can read.
        const { createClient } = await import("@supabase/supabase-js");
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const supabase = createClient(process.env["SUPABASE_URL"]!, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const headers = new Headers(init?.headers);
              // Opaque sb_ keys are not JWTs; send apikey without the default bearer.
              if (key.startsWith("sb_") && headers.get("Authorization") === "Bearer " + key)
                headers.delete("Authorization");
              headers.set("apikey", key);
              return fetch(input, { ...init, headers });
            },
          },
        });
        const add = (
          routeId: string,
          location: Parameters<typeof sitemapPathForLocation>[1],
          lastmod?: string,
        ) => {
          const path = sitemapPathForLocation(router, location, routeId);
          if (path) entries.push(lastmod ? { path, lastmod } : { path });
        };

        if (isSitemapRouteIncluded(router.routesById["/annonces/$id"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("listings")
              .select("id,title")
              .eq("status", "active")
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data)
              add(
                "/annonces/$id",
                router.buildLocation({
                  to: "/annonces/$id",
                  params: { id: slugParam(row.title as string, row.id as string) },
                  search: () => ({}),
                  hash: "",
                }),
              );
            offset += data.length;
          }
        }

        if (isSitemapRouteIncluded(router.routesById["/services/$id"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("service_listings")
              .select("id,title")
              .eq("status", "active")
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data)
              add(
                "/services/$id",
                router.buildLocation({
                  to: "/services/$id",
                  params: { id: slugParam(row.title as string, row.id as string) },
                  search: () => ({}),
                  hash: "",
                }),
              );
            offset += data.length;
          }
        }

        if (isSitemapRouteIncluded(router.routesById["/pieces-detachees/$id"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("part_listings")
              .select("id,title")
              .eq("status", "active")
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data)
              add(
                "/pieces-detachees/$id",
                router.buildLocation({
                  to: "/pieces-detachees/$id",
                  params: { id: slugParam(row.title as string, row.id as string) },
                  search: () => ({}),
                  hash: "",
                }),
              );
            offset += data.length;
          }
        }

        const carSlugs = new Map<string, string>();
        if (isSitemapRouteIncluded(router.routesById["/neuf/$slug"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("new_cars")
              .select("id,slug")
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) {
              carSlugs.set(row.id as string, row.slug as string);
              add(
                "/neuf/$slug",
                router.buildLocation({
                  to: "/neuf/$slug",
                  params: { slug: row.slug as string },
                  search: () => ({}),
                  hash: "",
                }),
              );
            }
            offset += data.length;
          }
        }

        if (isSitemapRouteIncluded(router.routesById["/neuf/$slug_/$version"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("new_car_versions")
              .select("id,car_id,slug")
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) {
              const slug = carSlugs.get(row.car_id as string);
              if (!slug) continue;
              add(
                "/neuf/$slug_/$version",
                router.buildLocation({
                  to: "/neuf/$slug/$version",
                  params: { slug, version: row.slug as string },
                  search: () => ({}),
                  hash: "",
                }),
              );
            }
            offset += data.length;
          }
        }

        if (isSitemapRouteIncluded(router.routesById["/blog/$slug"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("blog_posts")
              .select("id,slug,published_at,updated_at")
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data)
              add(
                "/blog/$slug",
                router.buildLocation({
                  to: "/blog/$slug",
                  params: { slug: row.slug as string },
                  search: () => ({}),
                  hash: "",
                }),
                String(row.updated_at ?? row.published_at).slice(0, 10),
              );
            offset += data.length;
          }
        }

        if (isSitemapRouteIncluded(router.routesById["/professionnels/$id"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await supabase.rpc("public_professionals", {
              _search: "",
              _city: "",
              _offset: offset,
            });
            if (error) throw error;
            const rows = (data ?? []) as { id: string; display_name: string }[];
            if (rows.length === 0) break;
            for (const row of rows)
              add(
                "/professionnels/$id",
                router.buildLocation({
                  to: "/professionnels/$id",
                  params: { id: slugParam(row.display_name, row.id) },
                  search: () => ({}),
                  hash: "",
                }),
              );
            offset += rows.length;
          }
        }

        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
