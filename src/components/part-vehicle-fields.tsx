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
import { BRANDS, modelsForBrand } from "@/lib/vehicle-models";

const ANY = "tous";

/** Optional brand and model of the vehicle a part fits; the model list follows the brand. */
export function PartVehicleFields({
  idPrefix,
  brandName,
  modelName,
  defaultBrand = "",
  defaultModel = "",
  filter = false,
}: {
  idPrefix: string;
  brandName: string;
  modelName: string;
  defaultBrand?: string;
  defaultModel?: string;
  /** In a search, only listed models are offered; a form also takes a typed model. */
  filter?: boolean;
}) {
  const [brand, setBrand] = useState(defaultBrand);
  const [model, setModel] = useState(defaultModel);
  const models = modelsForBrand(brand);
  const typed = !filter && brand !== "" && (models.length === 0 || (model !== "" && !models.includes(model)));

  return (
    <>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}brand`}>Marque du véhicule</Label>
        <input type="hidden" name={brandName} value={brand} />
        <Select
          value={brand || ANY}
          onValueChange={(value) => {
            setBrand(value === ANY ? "" : value);
            setModel("");
          }}
        >
          <SelectTrigger id={`${idPrefix}brand`} className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>{filter ? "Toutes les marques" : "Toutes marques / non précisée"}</SelectItem>
            {BRANDS.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}model`}>Modèle</Label>
        {typed ? (
          <Input
            id={`${idPrefix}model`}
            name={modelName}
            maxLength={60}
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        ) : (
          <>
            <input type="hidden" name={modelName} value={model} />
            <Select
              key={brand}
              value={model || ANY}
              onValueChange={(value) => setModel(value === ANY ? "" : value)}
              disabled={models.length === 0}
            >
              <SelectTrigger id={`${idPrefix}model`} className="w-full min-w-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>
                  {brand === "" ? "Choisissez d’abord la marque" : filter ? "Tous les modèles" : "Non précisé"}
                </SelectItem>
                {models.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}
      </div>
    </>
  );
}
