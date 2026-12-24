import { BrandModelFields } from "@/components/brand-model-fields";
import { BodyTypeLabel } from "@/components/body-type-label";
import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { DelegationSelect } from "@/components/delegation-select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  BRANDS,
  CONDITIONS,
  CURRENCIES,
  FUELS,
  GEARBOXES,
  LISTING_DEFAULTS,
  MAX_LISTING_YEAR,
  USED_BODY_TYPES,
  VEHICLE_COLORS,
  type Listing,
} from "@/lib/listings";

/** The vehicle part of a listing form; `defaults` prefills it when an existing listing is edited. */
export function VehicleFields({
  defaults: d,
  exportSeller,
}: {
  defaults?: Listing;
  exportSeller?: boolean;
}) {
  const [fuel, setFuel] = useState(d?.fuel ?? LISTING_DEFAULTS.fuel);
  // Only export professionals choose between a new and a used car.
  const isExport = exportSeller ?? d?.seller_type === "export";
  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-bold">Le véhicule</h2>
      <div className="grid gap-1.5">
        <Label htmlFor="title">Titre de l'annonce</Label>
        <Input
          id="title"
          name="title"
          required
          minLength={5}
          maxLength={100}
          placeholder="Peugeot 208 Active, première main"
          defaultValue={d?.title ?? ""}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <BrandModelFields
          idPrefix=""
          brands={BRANDS}
          {...(d ? { defaultBrand: d.brand, defaultModel: d.model } : {})}
        />
        {isExport ? (
          <div className="grid gap-1.5">
            <Label htmlFor="condition">État du véhicule</Label>
            <Select name="condition" defaultValue={d?.condition ?? "occasion"}>
              <SelectTrigger id="condition" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONDITIONS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <div className="grid gap-1.5">
          <Label htmlFor="year">Année</Label>
          <Input
            id="year"
            name="year"
            type="number"
            required
            min={1950}
            max={MAX_LISTING_YEAR}
            inputMode="numeric"
            placeholder="2019"
            defaultValue={d?.year ?? ""}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="mileage">Kilométrage (km)</Label>
          <Input
            id="mileage"
            name="mileage"
            type="number"
            required
            min={0}
            inputMode="numeric"
            placeholder="68000"
            defaultValue={d?.mileage ?? ""}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="fuel">Carburant</Label>
          <Select
            name="fuel"
            defaultValue={d?.fuel ?? LISTING_DEFAULTS.fuel}
            onValueChange={setFuel}
          >
            <SelectTrigger id="fuel" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FUELS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="gearbox">Boîte de vitesses</Label>
          <Select name="gearbox" defaultValue={d?.gearbox ?? LISTING_DEFAULTS.gearbox}>
            <SelectTrigger id="gearbox" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GEARBOXES.map((g) => (
                <SelectItem key={g.value} value={g.value}>
                  {g.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {[
          { name: "color", label: "Couleur du véhicule", options: VEHICLE_COLORS, value: d?.color },
          {
            name: "body_type",
            label: "Type de carrosserie",
            options: USED_BODY_TYPES,
            value: d?.body_type,
          },
        ].map(({ name, label, options, value }) => (
          <div key={name} className="grid gap-1.5">
            <Label htmlFor={name}>{label}</Label>
            <Select name={name} {...(value ? { defaultValue: value } : {})}>
              <SelectTrigger id={name} className="w-full">
                <SelectValue placeholder="Non renseigné" />
              </SelectTrigger>
              <SelectContent>
                {options.map((o) => (
                  <SelectItem key={o.value} value={o.value} textValue={o.label}>
                    {name === "body_type" ? <BodyTypeLabel value={o.value} label={o.label} /> : o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
        {[
          { name: "engine_cc", label: "Cylindrée (cm³)", max: 20000, value: d?.engine_cc },
          { name: "fiscal_hp", label: "Puissance fiscale (CV)", max: 200, value: d?.fiscal_hp },
        ].map(({ name, label, max, value }) => (
          <div key={name} className="grid gap-1.5">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type="number"
              min={1}
              max={max}
              step={1}
              placeholder="Non renseigné"
              defaultValue={value ?? ""}
            />
          </div>
        ))}
      </div>
      {fuel === "electrique" ? (
        <fieldset className="grid min-w-0 gap-4 rounded-xl border border-border p-4 sm:grid-cols-3">
          <legend className="px-2 font-semibold">Batterie et recharge</legend>
          {[
            { name: "battery", label: "Batterie", value: d?.battery, placeholder: "Ex. : 60 kWh" },
            {
              name: "recharge_ac",
              label: "Temps de recharge normale (AC)",
              value: d?.recharge_ac,
              placeholder: "Ex. : 7 h 30 (0 à 100 %)",
            },
            {
              name: "recharge_dc",
              label: "Temps de recharge rapide (DC)",
              value: d?.recharge_dc,
              placeholder: "Ex. : 30 min (10 à 80 %)",
            },
          ].map((field) => (
            <div key={field.name} className="grid min-w-0 gap-1.5">
              <Label htmlFor={field.name}>{field.label}</Label>
              <Input
                id={field.name}
                name={field.name}
                defaultValue={field.value ?? ""}
                placeholder={field.placeholder}
              />
            </div>
          ))}
          <p className="text-sm text-muted-foreground sm:col-span-3">
            Champs facultatifs. Précisez les conditions de recharge si elles sont connues.
          </p>
        </fieldset>
      ) : null}
      <p className="text-sm text-muted-foreground">
        La couleur, la carrosserie, la cylindrée et la puissance fiscale sont facultatives.
        Renseignez-les pour faciliter la recherche.
      </p>
      <div className={isExport ? "grid gap-4 sm:grid-cols-2" : "grid"}>
        <div className="grid gap-1.5">
          <Label htmlFor="price">{isExport ? "Prix" : "Prix (DT)"}</Label>
          <Input
            id="price"
            name="price"
            type="number"
            required
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="42500"
            defaultValue={d?.price ?? ""}
          />
        </div>
        {isExport ? (
          <div className="grid gap-1.5">
            <Label htmlFor="currency">Monnaie du prix</Label>
            <Select name="currency" defaultValue={d?.currency ?? "TND"}>
              <SelectTrigger id="currency" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          rows={6}
          maxLength={3000}
          placeholder="État général, entretien, options, raison de la vente…"
          defaultValue={d?.description ?? ""}
        />
      </div>
    </section>
  );
}

export function ContactFields({
  city,
  delegation = "",
  phone,
  phoneVisible = true,
  freeCity = false,
}: {
  city: string;
  delegation?: string | null;
  phone: string;
  phoneVisible?: boolean;
  /** Export sellers are abroad: their city is typed, not picked among Tunisian governorates. */
  freeCity?: boolean;
}) {
  const [selectedCity, setSelectedCity] = useState(city);
  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-bold">Contact</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="city">Ville</Label>
          {freeCity ? (
            <Input
              id="city"
              name="city"
              required
              minLength={2}
              maxLength={60}
              defaultValue={city}
            />
          ) : (
            <CitySelect id="city" required defaultValue={city} onValueChange={setSelectedCity} />
          )}
        </div>
        {!freeCity ? (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="delegation">Délégation (facultatif)</Label>
            <DelegationSelect
              key={selectedCity}
              id="delegation"
              governorate={selectedCity}
              defaultValue={selectedCity === city ? (delegation ?? "") : ""}
            />
          </div>
        ) : null}
        <div className="grid gap-1.5">
          <Label htmlFor="phone">
            {freeCity ? "Téléphone (visible sur l'annonce)" : "Téléphone"}
          </Label>
          <Input id="phone" name="phone" type="tel" required maxLength={20} defaultValue={phone} />
        </div>
      </div>
      {!freeCity ? (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4">
          <input type="hidden" name="phone_visible" value="false" />
          <Checkbox
            id="phone_visible"
            name="phone_visible"
            value="true"
            defaultChecked={phoneVisible}
            className="mt-0.5"
          />
          <div className="grid gap-1">
            <Label htmlFor="phone_visible" className="cursor-pointer font-semibold">
              Afficher le numéro de téléphone sur l’annonce
            </Label>
            <p className="text-sm text-muted-foreground">
              Décochez cette case pour masquer votre numéro aux visiteurs : il n’est alors pas conservé
              sur l’annonce et les acheteurs vous écrivent par la messagerie.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
