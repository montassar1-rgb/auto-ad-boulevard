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
  if (!url || !key) throw new Error("Configuration de lecture publique indisponible.");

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
      ? "Le service de comparaison est très sollicité. Réessayez dans quelques instants."
      : "Le résumé IA est momentanément indisponible. Le tableau reste consultable ; réessayez plus tard.";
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
      error: "Les fiches techniques n’ont pas pu être lues. Réessayez plus tard.",
    };
  }

  if (!versions) {
    return {
      summary: null,
      error: "Une version sélectionnée n’est plus disponible. Actualisez la page et recommencez.",
    };
  }

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "Tu es un conseiller automobile rigoureux. Tu compares des fiches techniques sans jamais inventer de donnée.",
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
        error: "L’IA n’a pas pu résumer cette sélection. Le tableau reste consultable.",
      };
    }
    if (!text.trim()) {
      return {
        summary: null,
        error: "L’IA n’a renvoyé aucun résumé. Réessayez plus tard.",
      };
    }
    return { summary: text.trim(), error: null };
  } catch (error) {
    if (error instanceof GatewayError) return gatewayFailure(error);
    console.error("[Comparateur électrique] Échec inattendu du résumé");
    return {
      summary: null,
      error: "Le résumé IA est momentanément indisponible. Le tableau reste consultable.",
    };
  }
}
