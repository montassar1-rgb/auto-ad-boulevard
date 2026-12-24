import { createClient } from "@supabase/supabase-js";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import {
  buildElectricComparisonPrompt,
  type ComparisonSummaryResult,
  type ElectricVersion,
} from "@/lib/electric-comparison";
import { readSpecs } from "@/lib/catalog";

function createPublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Public read configuration is unavailable.");

  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

async function readSelectedVersions(versionIds: string[]): Promise<ElectricVersion[] | null> {
  const supabasePublic = createPublicClient();
  const { data, error } = await supabasePublic
    .from("new_car_versions")
    .select("id,car_id,slug,name,price,specs,new_cars!inner(slug,brand,model,fuel)")
    .in("id", versionIds)
    .eq("new_cars.fuel", "electrique")
    .limit(3);

  if (error) {
    console.error("[Comparateur électrique] Lecture des versions impossible", error.code);
    return null;
  }

  const byId = new Map(
    data.flatMap((row): [string, ElectricVersion][] => {
      const car = Array.isArray(row.new_cars) ? row.new_cars[0] : row.new_cars;
      if (!car) return [];
      return [
        [
          row.id,
          {
            id: row.id,
            carId: row.car_id,
            carSlug: car.slug,
            versionSlug: row.slug,
            brand: car.brand,
            model: car.model,
            name: row.name,
            price: row.price,
            specs: readSpecs(row.specs),
          },
        ],
      ];
    }),
  );

  const versions = versionIds.flatMap((id) => {
    const version = byId.get(id);
    return version ? [version] : [];
  });
  return versions.length === versionIds.length ? versions : null;
}

function gatewayFailure(error: GatewayError): ComparisonSummaryResult {
  console.error("[Comparateur électrique] AI Gateway", error.toJSON());
  const message =
    error.code === "rate_limited"
      ? "The comparison service is busy. Try again shortly."
      : "The AI summary is temporarily unavailable. You can still view the table; try again later.";
  return { summary: null, error: message };
}

export async function summarizeSelectedElectricVersions(
  versionIds: string[],
): Promise<ComparisonSummaryResult> {
  let versions: ElectricVersion[] | null;
  try {
    versions = await readSelectedVersions(versionIds);
  } catch {
    return {
      summary: null,
      error: "Specifications could not be read. Try again later.",
    };
  }

  if (!versions) {
    return {
      summary: null,
      error: "A selected trim is no longer available. Refresh the page and try again.",
    };
  }

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "You are a meticulous automotive adviser. Compare vehicle specifications without ever inventing data.",
      input: buildElectricComparisonPrompt(versions),
      reasoning: { effort: "low" },
      max_output_tokens: 1600,
      text: { verbosity: "low" },
    });

    let text = "";
    let refusal = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.refusal.delta") refusal += event.delta;
    }

    if (refusal.trim()) {
      return {
        summary: null,
        error: "AI could not summarize this selection. You can still view the table.",
      };
    }
    if (!text.trim()) {
      return {
        summary: null,
        error: "AI returned no summary. Try again later.",
      };
    }
    return { summary: text.trim(), error: null };
  } catch (error) {
    if (error instanceof GatewayError) return gatewayFailure(error);
    console.error("[Comparateur électrique] Échec inattendu du résumé");
    return {
      summary: null,
      error: "The AI summary is temporarily unavailable. You can still view the table.",
    };
  }
}
