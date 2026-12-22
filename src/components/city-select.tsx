import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CITIES = [
  "Ariana",
  "Béja",
  "Ben Arous",
  "Bizerte",
  "Gabès",
  "Gafsa",
  "Jendouba",
  "Kairouan",
  "Kasserine",
  "Kébili",
  "Le Kef",
  "Mahdia",
  "La Manouba",
  "Médenine",
  "Monastir",
  "Nabeul",
  "Sfax",
  "Sidi Bouzid",
  "Siliana",
  "Sousse",
  "Tataouine",
  "Tozeur",
  "Tunis",
  "Zaghouan",
];

/** Keep an existing locality selectable without silently changing saved data. */
export function CitySelect({
  id,
  name = "city",
  defaultValue = "",
  required = false,
  onValueChange,
}: {
  id: string;
  name?: string;
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (value: string) => void;
}) {
  const legacy = defaultValue && !CITIES.includes(defaultValue) ? defaultValue : "";
  const [value, setValue] = useState(defaultValue || (required ? "" : "tous"));
  return (
    <>
      {!required ? <input type="hidden" name={name} value={value === "tous" ? "" : value} /> : null}
      <Select
        {...(required ? { name } : {})}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          onValueChange?.(next === "tous" ? "" : next);
        }}
        required={required}
      >
        <SelectTrigger id={id} className="w-full min-w-0">
          <SelectValue placeholder="Choisir une ville" />
        </SelectTrigger>
        <SelectContent>
          {!required ? <SelectItem value="tous">Toutes les villes</SelectItem> : null}
          {legacy && legacy !== "tous" ? (
            <SelectItem value={legacy}>{legacy} (valeur actuelle)</SelectItem>
          ) : null}
          {CITIES.map((city) => (
            <SelectItem key={city} value={city}>
              {city}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
