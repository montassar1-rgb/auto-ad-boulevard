import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { partEnginesQueryOptions } from "@/lib/parts";
import { BRANDS, modelsForBrand } from "@/lib/vehicle-models";

const ANY = "tous";

/** Optional brand and model of the vehicle a part fits, from the used-car lists; a deposit form adds the motorisation. */
export function PartVehicleFields({
  idPrefix,
  brandName,
  modelName,
  engineName = "",
  defaultBrand = "",
  defaultModel = "",
  defaultEngine = "",
  filter = false,
}: {
  idPrefix: string;
  brandName: string;
  modelName: string;
  /** Deposit form only: a search offers no motorisation. */
  engineName?: string;
  defaultBrand?: string;
  defaultModel?: string;
  defaultEngine?: string;
  /** A search offers the listed brands and models only; a form also takes a typed model and a motorisation. */
  filter?: boolean;
}) {
  const [brand, setBrand] = useState(defaultBrand);
  const [model, setModel] = useState(defaultModel);
  const [engine, setEngine] = useState(defaultEngine);
  const engines = useQuery({ ...partEnginesQueryOptions(brand, model.trim()), enabled: !filter && model.trim() !== "" });
  const models = modelsForBrand(brand);
  const typed = !filter && brand !== "" && (models.length === 0 || (model !== "" && !models.includes(model)));

  return (
    <>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}brand`}>{filter ? "Marque" : "Marque du véhicule"}</Label>
        <input type="hidden" name={brandName} value={brand} />
        <Select
          value={brand || ANY}
          onValueChange={(value) => {
            const next = value === ANY ? "" : value;
            setBrand(next);
            setModel("");
            setEngine("");
          }}
        >
          <SelectTrigger id={`${idPrefix}brand`} className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>{filter ? "Tous" : "Toutes marques / non précisée"}</SelectItem>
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
            onChange={(e) => {
              setModel(e.target.value);
              if (e.target.value.trim() === "") setEngine("");
            }}
          />
        ) : (
          <>
            <input type="hidden" name={modelName} value={model} />
            <Select
              key={brand}
              value={model || ANY}
              onValueChange={(value) => {
                const next = value === ANY ? "" : value;
                setModel(next);
                setEngine("");
              }}
              disabled={models.length === 0}
            >
              <SelectTrigger id={`${idPrefix}model`} className="w-full min-w-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>
                  {models.length === 0 ? "Choisissez d’abord la marque" : filter ? "Tous" : "Non précisé"}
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
      {filter ? null : (
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={`${idPrefix}engine`}>Motorisation</Label>
          <Input
            id={`${idPrefix}engine`}
            name={engineName}
            maxLength={60}
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            disabled={model.trim() === ""}
            list={`${idPrefix}engine-list`}
            autoComplete="off"
            placeholder={model.trim() === "" ? "Choisissez d’abord le modèle" : "Ex. : 1.2 PureTech 82 ch"}
          />
          {/* Suggestions only: a seller may still type a motorisation that is not listed. */}
          <datalist id={`${idPrefix}engine-list`}>
            {(engines.data ?? []).map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
        </div>
      )}
    </>
  );
}
