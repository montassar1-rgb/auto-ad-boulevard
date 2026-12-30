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

/** Optional brand, model and motorisation of the vehicle a part fits; each list follows the one before. */
export function PartVehicleFields({
  idPrefix,
  brandName,
  modelName,
  engineName,
  defaultBrand = "",
  defaultModel = "",
  defaultEngine = "",
  filter = false,
  onPick,
}: {
  idPrefix: string;
  brandName: string;
  modelName: string;
  engineName: string;
  defaultBrand?: string;
  defaultModel?: string;
  defaultEngine?: string;
  /** In a search, only listed models and the motorisations of online ads are offered; a form takes typed ones. */
  filter?: boolean;
  /** Called when the visitor picks or clears a brand or a model, so a search can start at once. */
  onPick?: (vehicle: { brand: string; model: string; engine: string }) => void;
}) {
  const [brand, setBrand] = useState(defaultBrand);
  const [model, setModel] = useState(defaultModel);
  const [engine, setEngine] = useState(defaultEngine);
  const engines = useQuery({ ...partEnginesQueryOptions(brand, model.trim()), enabled: model.trim() !== "" });
  // The chosen motorisation stays listed while the list loads.
  const engineChoices = [...new Set([...(engines.data ?? []), ...(engine ? [engine] : [])])];
  const models = modelsForBrand(brand);
  const typed = !filter && brand !== "" && (models.length === 0 || (model !== "" && !models.includes(model)));

  return (
    <>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}brand`}>{filter ? "Constructeur" : "Marque du véhicule"}</Label>
        <input type="hidden" name={brandName} value={brand} />
        <Select
          value={brand || ANY}
          onValueChange={(value) => {
            const next = value === ANY ? "" : value;
            setBrand(next);
            setModel("");
            setEngine("");
            onPick?.({ brand: next, model: "", engine: "" });
          }}
        >
          <SelectTrigger id={`${idPrefix}brand`} className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>{filter ? "Choisissez un constructeur" : "Toutes marques / non précisée"}</SelectItem>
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
                onPick?.({ brand, model: next, engine: "" });
              }}
              disabled={models.length === 0}
            >
              <SelectTrigger id={`${idPrefix}model`} className="w-full min-w-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>
                  {filter ? "Choisissez un modèle" : brand === "" ? "Choisissez d’abord la marque" : "Non précisé"}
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
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}engine`}>Motorisation</Label>
        {filter ? (
          <>
            <input type="hidden" name={engineName} value={engine} />
            <Select
              key={`${brand}|${model}`}
              value={engine || ANY}
              onValueChange={(value) => {
                const next = value === ANY ? "" : value;
                setEngine(next);
                onPick?.({ brand, model, engine: next });
              }}
              disabled={engineChoices.length === 0}
            >
              <SelectTrigger id={`${idPrefix}engine`} className="w-full min-w-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>
                  {model !== "" && engines.isSuccess && engineChoices.length === 0
                    ? "Aucune motorisation indiquée"
                    : "Choisissez une motorisation"}
                </SelectItem>
                {engineChoices.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        ) : (
          <>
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
          </>
        )}
      </div>
    </>
  );
}
