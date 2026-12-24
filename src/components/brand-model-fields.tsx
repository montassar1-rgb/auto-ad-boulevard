import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OTHER, modelsForBrand } from "@/lib/vehicle-models";

/** Brand and model fields of a form: the model list follows the chosen brand. */
export function BrandModelFields({
  idPrefix,
  brands,
  defaultBrand = "",
  defaultModel = "",
}: {
  idPrefix: string;
  brands: string[];
  defaultBrand?: string;
  defaultModel?: string;
}) {
  const [brand, setBrand] = useState(defaultBrand);
  const [model, setModel] = useState(() => {
    const known = modelsForBrand(defaultBrand);
    if (!defaultModel || known.length === 0) return "";
    return known.includes(defaultModel) ? defaultModel : OTHER;
  });
  const models = modelsForBrand(brand);
  const freeText = brand !== "" && (models.length === 0 || model === OTHER);

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}brand`}>Brand</Label>
        <Select
          name="brand"
          required
          value={brand}
          onValueChange={(value) => {
            setBrand(value);
            setModel("");
          }}
        >
          <SelectTrigger id={`${idPrefix}brand`} className="w-full">
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            {brands.map((b) => (
              <SelectItem key={b} value={b}>
                {b === OTHER ? "Other" : b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}model`}>Model</Label>
        {models.length > 0 || brand === "" ? (
          <Select
            key={brand}
            {...(freeText ? {} : { name: "model" })}
            required
            disabled={brand === ""}
            value={model}
            onValueChange={setModel}
          >
            <SelectTrigger id={`${idPrefix}model`} className="w-full">
              <SelectValue placeholder={brand ? "Choose" : "Choose a brand first"} />
            </SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
              <SelectItem value={OTHER}>Other model</SelectItem>
            </SelectContent>
          </Select>
        ) : null}
        {freeText ? (
          <Input
            id={models.length > 0 ? `${idPrefix}model-other` : `${idPrefix}model`}
            name="model"
            required
            maxLength={60}
            aria-label={models.length > 0 ? "Specify the model" : undefined}
            placeholder="Specify the model"
            defaultValue={brand === defaultBrand && model !== defaultModel ? defaultModel : ""}
          />
        ) : null}
      </div>
    </>
  );
}
