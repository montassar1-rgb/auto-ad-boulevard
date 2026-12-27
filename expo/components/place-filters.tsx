import { FilterPill } from "@/components/filter-pill";
import { type Choices, cityOptions, delegationOptions } from "@/lib/use-choices";

type Props = {
  choices: Choices;
  city: string | null;
  delegation: string | null;
  onChange: (city: string | null, delegation: string | null) => void;
};

/** Ville then Délégation: a delegation is picked inside its city, and changing the city clears it. */
export function PlaceFilters({ choices, city, delegation, onChange }: Props) {
  return (
    <>
      <FilterPill label="Ville" icon="mappin" allLabel="Toutes les villes" options={cityOptions(choices)} value={city} onChange={(next) => onChange(next, null)} />
      <FilterPill
        label="Délégation"
        allLabel="Toutes les délégations"
        hint="Choisissez d’abord une ville"
        disabled={!city}
        options={delegationOptions(choices, city)}
        value={delegation}
        onChange={(next) => onChange(city, next)}
      />
    </>
  );
}
