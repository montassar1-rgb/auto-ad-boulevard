import { useEffect, useState } from "react";

import { getSearchChoices, type GetSearchChoicesOutput } from "@/lib/api.gen";
import { GOVERNORATES } from "@/lib/tabs";

export type Catalog = "occasion" | "neuf" | "electrique";
export type Choices = GetSearchChoicesOutput;
export type Option = { value: string; label: string };

// Until the lists arrive, the cities can already be picked.
const EMPTY: Choices = { brands: [], regions: GOVERNORATES.map((name) => ({ name, delegations: [] })) };
const loaded = new Map<Catalog, Promise<Choices>>();

/** The brands, models, cities and delegations offered by the search lists; read once per catalogue. */
export function useSearchChoices(catalog: Catalog = "occasion"): Choices {
  const [state, setState] = useState<{ catalog: Catalog; choices: Choices } | null>(null);
  useEffect(() => {
    let live = true;
    let request = loaded.get(catalog);
    if (!request) {
      request = getSearchChoices({ catalog });
      loaded.set(catalog, request);
    }
    request
      .then((choices) => {
        if (live) setState({ catalog, choices });
      })
      .catch(() => {
        // The next screen that needs the lists asks again.
        loaded.delete(catalog);
      });
    return () => {
      live = false;
    };
  }, [catalog]);
  return state && state.catalog === catalog ? state.choices : EMPTY;
}

const option = (name: string): Option => ({ value: name, label: name });

export const brandOptions = (choices: Choices) => choices.brands.map((b) => option(b.name));
export const modelOptions = (choices: Choices, brand: string | null) =>
  (choices.brands.find((b) => b.name === brand)?.models ?? []).map(option);
export const cityOptions = (choices: Choices) => choices.regions.map((r) => option(r.name));
export const delegationOptions = (choices: Choices, city: string | null) =>
  (choices.regions.find((r) => r.name === city)?.delegations ?? []).map(option);
