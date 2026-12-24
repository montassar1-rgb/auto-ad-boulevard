import { useId, useState } from "react";
import { CitySelect } from "@/components/city-select";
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
import { BODY_TYPES } from "@/lib/catalog";
import { modelsForBrand } from "@/lib/vehicle-models";

export function VehicleSearchForm({
  mode = "occasion",
  primaryFilter = "budget",
  showDelegation = false,
  search = {},
  onSearch,
}: {
  mode?: "occasion" | "neuf";
  primaryFilter?: "budget" | "ville";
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
        {...(name === "carburant" ? { value: fuel } : { name })}
        defaultValue={
          name === "modele" && brand !== initialBrand ? "tous" : String(search[name] ?? "tous")
        }
        {...(extra.onValueChange ? { onValueChange: extra.onValueChange } : {})}
        disabled={extra.disabled ?? false}
      >
        <SelectTrigger id={`${id}-${name}`} className="w-full">
          <SelectValue placeholder={extra.empty ?? "All"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tous">{extra.empty ?? "All"}</SelectItem>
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
      aria-label="Vehicle search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(Object.fromEntries(new FormData(e.currentTarget)));
      }}
      className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-card"
    >
      <input type="hidden" name="carburant" value={fuel} />
      <div
        className={
          mode === "occasion"
            ? showDelegation
              ? "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"
              : "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
            : "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
        }
      >
        {select(
          "marque",
          "Brand",
          BRANDS.map((b) => ({ value: b, label: b })),
          { onValueChange: setBrand },
        )}
        {mode === "occasion"
          ? select(
              "modele",
              "Model",
              modelOptions.map((m) => ({ value: m, label: m })),
              modelOptions.length > 0
                ? {}
                : { disabled: true, empty: "Choose a brand first" },
            )
          : null}
        {mode === "occasion"
          ? select("vendeur", "Seller", SELLER_TYPES)
          : select("categorie", "Category", BODY_TYPES)}
        {primaryFilter === "ville" ? (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={`${id}-ville`}>City</Label>
            <CitySelect
              id={`${id}-ville`}
              name="ville"
              defaultValue={String(search["ville"] ?? "")}
              onValueChange={setCity}
            />
          </div>
        ) : (
          input("prixMax", "Max budget (TND)", "number", "Your budget")
        )}
        {mode === "occasion" && showDelegation ? (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={`${id}-delegation`}>District</Label>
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
          <Search aria-hidden="true" /> Search
        </Button>
      </div>
      <details
        open={mode === "occasion" && fuel === "electrique"}
        className="mt-4 border-t border-border pt-3"
      >
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> More filters
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {select("carburant", "Fuel", FUELS, { onValueChange: setFuel })}
          {select("boite", "Transmission", GEARBOXES)}
          {input("prixMin", "Min price (TND)")}
          {mode === "occasion" && fuel === "electrique" ? (
            <fieldset className="grid min-w-0 gap-4 rounded-xl border border-border p-4 sm:col-span-2 lg:col-span-3 sm:grid-cols-3">
              <legend className="px-2 text-sm font-semibold">Battery and charging</legend>
              {[
                { name: "batterie", label: "Battery", placeholder: "E.g. 60 kWh" },
                {
                  name: "recharge_ac",
                  label: "Standard charging time (AC)",
                  placeholder: "E.g. 7 h",
                },
                {
                  name: "recharge_dc",
                  label: "Fast charging time (DC)",
                  placeholder: "E.g. 30 min",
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
                Search within listing details. All criteria must match; missing fields are excluded from filtered results.
              </p>
            </fieldset>
          ) : null}
          {mode === "occasion" ? (
            <>
              {input("q", "Keyword", "text")}
              {select("couleur", "Vehicle colour", VEHICLE_COLORS)}
              {select("carrosserie", "Body type", USED_BODY_TYPES)}
              {input("cylindreeMin", "Min engine capacity (cm³)")}
              {input("cylindreeMax", "Max engine capacity (cm³)")}
              {input("puissanceMin", "Min tax horsepower (CV)")}
              {input("puissanceMax", "Max tax horsepower (CV)")}
              {input("anneeMax", "Max year")}
              {input("kmMin", "Min mileage (km)")}
              {primaryFilter !== "ville" ? (
                <div className="grid min-w-0 gap-1.5">
                  <Label htmlFor={`${id}-ville`}>City</Label>
                  <CitySelect
                    id={`${id}-ville`}
                    name="ville"
                    defaultValue={String(search["ville"] ?? "")}
                  />
                </div>
              ) : null}
              {input("anneeMin", "Min year")}
              {input("kmMax", "Max mileage (km)")}
            </>
          ) : null}
          {select(
            "tri",
            "Sort by",
            [
              { value: "prix-croissant", label: "Price: low to high" },
              { value: "prix-decroissant", label: "Price: high to low" },
            ],
            { empty: "Newest first" },
          )}
        </div>
      </details>
    </form>
  );
}
