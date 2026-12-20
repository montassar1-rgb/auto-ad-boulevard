import { useId, useState } from "react";
import { CitySelect } from "@/components/city-select";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BRANDS,
  FUELS,
  GEARBOXES,
  SELLER_TYPES,
  VEHICLE_COLORS,
  USED_BODY_TYPES,
} from "@/lib/listings";
import { BODY_TYPES } from "@/lib/catalog";
import { modelsForBrand } from "@/lib/vehicle-models";

export function VehicleSearchForm({
  mode = "occasion",
  search = {},
  onSearch,
}: {
  mode?: "occasion" | "neuf";
  search?: { [key: string]: string | number };
  onSearch: (values: Record<string, unknown>) => void;
}) {
  const id = useId();
  const initialBrand = String(search["marque"] ?? "tous");
  const [brand, setBrand] = useState(initialBrand);
  const currentModel = search["modele"] === undefined ? undefined : String(search["modele"]);
  // The model list follows the chosen brand; a model typed in the address stays selectable.
  const models = modelsForBrand(brand);
  const modelOptions =
    currentModel && brand === initialBrand && !models.includes(currentModel)
      ? [currentModel, ...models]
      : models;
  const select = (
    name: string,
    label: string,
    options: { value: string; label: string }[],
    extra: { onValueChange?: (value: string) => void; disabled?: boolean; empty?: string } = {},
  ) => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`${id}-${name}`}>{label}</Label>
      <Select
        key={name === "modele" ? brand : name}
        name={name}
        defaultValue={
          name === "modele" && brand !== initialBrand ? "tous" : String(search[name] ?? "tous")
        }
        {...(extra.onValueChange ? { onValueChange: extra.onValueChange } : {})}
        disabled={extra.disabled ?? false}
      >
        <SelectTrigger id={`${id}-${name}`} className="w-full">
          <SelectValue placeholder={extra.empty ?? "Tous"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tous">{extra.empty ?? "Tous"}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
  const input = (name: string, label: string, type = "number", placeholder = "") => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`${id}-${name}`}>{label}</Label>
      <Input
        id={`${id}-${name}`}
        name={name}
        type={type}
        min={type === "number" ? 0 : undefined}
        maxLength={type === "text" ? 60 : undefined}
        placeholder={placeholder}
        defaultValue={search[name] ?? ""}
      />
    </div>
  );
  return (
    <form
      key={JSON.stringify(search)}
      aria-label="Recherche de véhicules"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(Object.fromEntries(new FormData(e.currentTarget)));
      }}
      className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-card"
    >
      <div
        className={
          mode === "occasion"
            ? "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
            : "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
        }
      >
        {select(
          "marque",
          "Marque",
          BRANDS.map((b) => ({ value: b, label: b })),
          { onValueChange: setBrand },
        )}
        {mode === "occasion"
          ? select(
              "modele",
              "Modèle",
              modelOptions.map((m) => ({ value: m, label: m })),
              modelOptions.length > 0
                ? {}
                : { disabled: true, empty: "Choisissez d'abord la marque" },
            )
          : null}
        {mode === "occasion"
          ? select("vendeur", "Vendeur", SELLER_TYPES)
          : select("categorie", "Catégorie", BODY_TYPES)}
        {input("prixMax", "Budget max (DT)", "number", "Votre budget")}
        <Button type="submit">
          <Search aria-hidden="true" /> Rechercher
        </Button>
      </div>
      <details className="mt-4 border-t border-border pt-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Plus de filtres
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {select("carburant", "Carburant", FUELS)}
          {select("boite", "Boîte de vitesses", GEARBOXES)}
          {input("prixMin", "Prix min (DT)")}
          {mode === "occasion" ? (
            <>
              {input("q", "Mot-clé", "text")}
              {select("couleur", "Couleur du véhicule", VEHICLE_COLORS)}
              {select("carrosserie", "Type de carrosserie", USED_BODY_TYPES)}
              {input("cylindreeMin", "Cylindrée min (cm³)")}
              {input("cylindreeMax", "Cylindrée max (cm³)")}
              {input("puissanceMin", "Puissance fiscale min (CV)")}
              {input("puissanceMax", "Puissance fiscale max (CV)")}
              {input("anneeMax", "Année max")}
              {input("kmMin", "Kilométrage min (km)")}
              <div className="grid min-w-0 gap-1.5">
                <Label htmlFor={`${id}-ville`}>Ville</Label>
                <CitySelect
                  id={`${id}-ville`}
                  name="ville"
                  defaultValue={String(search["ville"] ?? "")}
                />
              </div>
              {input("anneeMin", "Année min")}
              {input("kmMax", "Kilométrage max (km)")}
            </>
          ) : null}
          {select(
            "tri",
            "Trier par",
            [
              { value: "prix-croissant", label: "Prix croissant" },
              { value: "prix-decroissant", label: "Prix décroissant" },
            ],
            { empty: "Plus récentes" },
          )}
        </div>
      </details>
    </form>
  );
}
