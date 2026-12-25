import { useId, useState } from "react";
import { CitySelect } from "@/components/city-select";
import { BodyTypeLabel } from "@/components/body-type-label";
import { DelegationSelect } from "@/components/delegation-select";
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
import { BATTERY_CAPACITIES, BODY_TYPES, CHARGING_TYPES, WLTP_MINIMUMS } from "@/lib/catalog";
import { modelsForBrand } from "@/lib/vehicle-models";

export function VehicleSearchForm({
  mode = "occasion",
  primaryFilter = "budget",
  electricNew = false,
  electricChoices = [],
  availableNewBrands,
  showDelegation = false,
  search = {},
  onSearch,
}: {
  mode?: "occasion" | "neuf";
  primaryFilter?: "budget" | "ville";
  electricNew?: boolean;
  electricChoices?: { brand: string; model: string }[];
  availableNewBrands?: string[];
  showDelegation?: boolean;
  search?: { [key: string]: string | number };
  onSearch: (values: Record<string, unknown>) => void;
}) {
  const id = useId();
  const initialBrand = String(search["marque"] ?? "tous");
  const [brand, setBrand] = useState(initialBrand);
  const [fuel, setFuel] = useState(String(search["carburant"] ?? "tous"));
  const initialCity = String(search["ville"] ?? "");
  const [city, setCity] = useState(initialCity);
  const currentModel = search["modele"] === undefined ? undefined : String(search["modele"]);
  // The model list follows the chosen brand; a model typed in the address stays selectable.
  const models = electricNew
    ? [...new Set(electricChoices.filter((car) => car.brand === brand).map((car) => car.model))].sort((a, b) => a.localeCompare(b, "fr"))
    : modelsForBrand(brand);
  const modelOptions =
    !electricNew && currentModel && brand === initialBrand && !models.includes(currentModel)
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
        {...(name === "carburant" ? { value: fuel } : { name })}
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
            <SelectItem key={o.value} value={o.value} textValue={o.label}>
              {name === "carrosserie" || name === "categorie" ? (
                <BodyTypeLabel value={o.value} label={o.label} />
              ) : o.label}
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
      <input type="hidden" name="carburant" value={electricNew ? "electrique" : fuel} />
      <div
        className={
          mode === "occasion"
            ? showDelegation
              ? "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"
              : "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
            : "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
        }
      >
        {select(
          "marque",
          "Marque",
          (mode === "neuf" && availableNewBrands !== undefined
            ? availableNewBrands
            : electricNew ? [...new Set(electricChoices.map((car) => car.brand))] : BRANDS).map((b) => ({ value: b, label: b })),
          { onValueChange: setBrand },
        )}
        {select(
              "modele",
              "Modèle",
              modelOptions.map((m) => ({ value: m, label: m })),
              modelOptions.length > 0
                ? {}
                : { disabled: true, empty: "Choisissez d'abord la marque" },
            )}
        {mode === "occasion"
          ? select("vendeur", "Vendeur", SELLER_TYPES)
          : select("categorie", "Type de carrosserie", BODY_TYPES)}
        {primaryFilter === "ville" ? (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={`${id}-ville`}>Ville</Label>
            <CitySelect
              id={`${id}-ville`}
              name="ville"
              defaultValue={String(search["ville"] ?? "")}
              onValueChange={setCity}
            />
          </div>
        ) : (
          electricNew
            ? select("autonomieMin", "Autonomie minimale (WLTP)", WLTP_MINIMUMS.map((km) => ({ value: String(km), label: `${km} km` })), { empty: "Toutes les autonomies" })
            : mode === "neuf"
              ? select("carburant", "Carburant", FUELS, { onValueChange: setFuel })
              : input("prixMax", "Budget max (DT)", "number", "Votre budget")
        )}
        {mode === "occasion" && showDelegation ? (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={`${id}-delegation`}>Délégation</Label>
            <DelegationSelect
              key={city}
              id={`${id}-delegation`}
              governorate={city}
              defaultValue={city === initialCity ? String(search["delegation"] ?? "") : ""}
              filter
            />
          </div>
        ) : null}
        <Button type="submit">
          <Search aria-hidden="true" /> Rechercher
        </Button>
      </div>
      <details
        open={mode === "occasion" && fuel === "electrique"}
        className="mt-4 border-t border-border pt-3"
      >
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Plus de filtres
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {electricNew || mode === "neuf"
            ? input("prixMax", "Budget max (DT)", "number", "Votre budget")
            : select("carburant", "Carburant", FUELS, { onValueChange: setFuel })}
          {electricNew
            ? select("typeRecharge", "Type de recharge", CHARGING_TYPES, { empty: "Tous les types" })
            : select("boite", "Boîte de vitesses", GEARBOXES)}
          {input("prixMin", "Prix min (DT)")}
          {electricNew
            ? select("capaciteBatterie", "Capacité de batterie", BATTERY_CAPACITIES, { empty: "Toutes les capacités" })
            : null}
          {mode === "occasion" && fuel === "electrique" ? (
            <fieldset className="grid min-w-0 gap-4 rounded-xl border border-border p-4 sm:col-span-2 lg:col-span-3 sm:grid-cols-3">
              <legend className="px-2 text-sm font-semibold">Batterie et recharge</legend>
              {[
                { name: "batterie", label: "Batterie", placeholder: "Ex. : 60 kWh" },
                {
                  name: "recharge_ac",
                  label: "Temps de recharge normale (AC)",
                  placeholder: "Ex. : 7 h",
                },
                {
                  name: "recharge_dc",
                  label: "Temps de recharge rapide (DC)",
                  placeholder: "Ex. : 30 min",
                },
              ].map((field) => (
                <div key={field.name} className="grid min-w-0 gap-1.5">
                  <Label htmlFor={`${id}-${field.name}`}>{field.label}</Label>
                  <Input
                    id={`${id}-${field.name}`}
                    name={field.name}
                    placeholder={field.placeholder}
                    defaultValue={search[field.name] ?? ""}
                  />
                </div>
              ))}
              <p className="text-sm text-muted-foreground sm:col-span-3">
                Recherche par texte dans les informations de l’annonce. Tous les critères doivent
                correspondre ; les champs non renseignés sont exclus des résultats filtrés.
              </p>
            </fieldset>
          ) : null}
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
              {primaryFilter !== "ville" ? (
                <div className="grid min-w-0 gap-1.5">
                  <Label htmlFor={`${id}-ville`}>Ville</Label>
                  <CitySelect
                    id={`${id}-ville`}
                    name="ville"
                    defaultValue={String(search["ville"] ?? "")}
                  />
                </div>
              ) : null}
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
              { value: "annee-recent", label: "Année la plus récente" },
              { value: "km-croissant", label: "Kilométrage le plus bas" },
            ],
            { empty: "Plus récentes" },
          )}
        </div>
      </details>
    </form>
  );
}
